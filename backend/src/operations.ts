import { Router } from "express";
import { Method, Status } from "@prisma/client";
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";
import { z } from "zod";
import { db, quote, tx } from "./core.js";
import { booking, short, assert, next, D, amount } from "./domain.js";
export const ops = Router();
const pay = z.object({
  amount,
  method: z.nativeEnum(Method),
  key: z.string().uuid(),
});
const trackingNumber = z
  .string()
  .trim()
  .transform((v) => v.toUpperCase())
  .pipe(
    z
      .string()
      .min(3, "Tracking number must be at least 3 characters.")
      .max(40, "Tracking number must be at most 40 characters.")
      .regex(
        /^[A-Z0-9][A-Z0-9-]*[A-Z0-9]$/,
        "Use only letters, numbers, and hyphens.",
      ),
  );
export async function createBooking(raw: unknown, source: string) {
  const p = booking.extend({ key: z.string().uuid() }).parse(raw);
  const { key, ...details } = p;
  return db.shipment.upsert({
    where: { requestKey: key },
    update: {},
    create: { requestKey: key, details, source, serviceId: p.serviceId },
    select: { id: true, review: true },
  });
}
ops.post("/bookings", async (req, res) =>
  res.status(201).json(await createBooking(req.body, "WALK_IN")),
);
ops.get("/bookings", async (_req, res) =>
  res.json(
    await db.shipment.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        service: true,
        partner: true,
        payments: { select: { id: true, amount: true, method: true } },
        events: { orderBy: { createdAt: "asc" } },
      },
    }),
  ),
);
ops.put("/bookings/:id", async (req, res) => {
  const details = booking.parse(req.body);
  const r = await db.shipment.updateMany({
    where: { id: req.params.id, review: "PENDING" },
    data: { details, serviceId: details.serviceId },
  });
  assert(r.count, 409, "Only pending requests can be edited.");
  res.json(r);
});
ops.post("/bookings/:id/reject", async (req, res) => {
  const r = await db.shipment.updateMany({
    where: { id: req.params.id, review: "PENDING" },
    data: { review: "REJECTED" },
  });
  assert(r.count, 409, "Request already reviewed.");
  res.json(r);
});
ops.post("/bookings/:id/confirm", async (req, res) => {
  const input = z
    .object({
      total: amount,
      payment: pay.optional(),
      customerId: short.optional(),
      tracking: trackingNumber.optional(),
    })
    .parse(req.body);
  res.json(
    await tx(async (t) => {
      const s = await t.shipment.findUniqueOrThrow({
        where: { id: req.params.id },
      });
      assert(s.review === "PENDING", 409, "Request already reviewed.");
      if (input.tracking) {
        const dup = await t.shipment.findUnique({
          where: { tracking: input.tracking },
          select: { id: true },
        });
        assert(
          !dup,
          409,
          "That tracking number is already used by another shipment.",
        );
      }
      const p = booking.parse(s.details),
        price = await quote(p, t);
      assert(
        new D(price.total).eq(input.total),
        409,
        "Rate changed. Refresh the estimate.",
      );
      const customer = input.customerId
        ? await t.customer.findUniqueOrThrow({
            where: { id: input.customerId },
          })
        : await t.customer.create({
            data: {
              name: p.sender,
              phone: p.senderPhone,
              address: p.senderAddress,
            },
          });
      const shipment = await t.shipment.update({
        where: { id: s.id },
        data: {
          tracking:
            input.tracking || "FG" + randomBytes(16).toString("hex").toUpperCase(),
          status: "BOOKED",
          review: "APPROVED",
          confirmedAt: new Date(),
          price: price.total,
          snapshot: price,
          customerId: customer.id,
          events: {
            create: {
              status: "BOOKED",
              location: p.origin,
              actorId: res.locals.user.id,
            },
          },
        },
      });
      if (input.payment)
        await record(t, shipment, input.payment, res.locals.user.id);
      return shipment;
    }),
  );
});
import type { Prisma, Shipment } from "@prisma/client";
async function record(
  t: Prisma.TransactionClient,
  s: Shipment,
  p: z.infer<typeof pay>,
  actorId: string,
) {
  const existing = await t.payment.findUnique({ where: { key: p.key } });
  if (existing) {
    assert(
      existing.shipmentId === s.id &&
        existing.amount.eq(p.amount) &&
        existing.method === p.method,
      409,
      "Payment key already used.",
    );
    return existing;
  }
  assert(s.price && s.review === "APPROVED", 409, "Confirm the price first.");
  const paid =
    (
      await t.payment.aggregate({
        where: { shipmentId: s.id },
        _sum: { amount: true },
      })
    )._sum.amount || new D(0);
  assert(
    new D(p.amount).gt(0) && paid.add(p.amount).lte(s.price!),
    422,
    "Amount exceeds balance or is zero.",
  );
  const settings = await t.businessSettings.findUniqueOrThrow({
    where: { id: 1 },
  });
  return t.payment.create({
    data: {
      ...p,
      actorId,
      shipmentId: s.id,
      receipt: {
        business: settings.name,
        address: settings.address,
        customer: booking.parse(s.details).sender,
        tracking: s.tracking!,
        total: s.price!.toString(),
        balance: s.price!.sub(paid).sub(p.amount).toFixed(2),
      },
    },
  });
}
ops.post("/bookings/:id/payments", async (req, res) =>
  res.json(
    await tx(async (t) =>
      record(
        t,
        await t.shipment.findUniqueOrThrow({ where: { id: req.params.id } }),
        pay.parse(req.body),
        res.locals.user.id,
      ),
    ),
  ),
);
ops.put("/bookings/:id/tracking", async (req, res) => {
  const { tracking } = z.object({ tracking: trackingNumber }).parse(req.body);
  res.json(
    await tx(async (t) => {
      const s = await t.shipment.findUniqueOrThrow({
        where: { id: req.params.id },
      });
      assert(
        s.review === "APPROVED",
        409,
        "Confirm the booking before updating its tracking number.",
      );
      const dup = await t.shipment.findFirst({
        where: { tracking, id: { not: s.id } },
        select: { id: true },
      });
      assert(
        !dup,
        409,
        "That tracking number is already used by another shipment.",
      );
      return t.shipment.update({
        where: { id: s.id },
        data: { tracking },
      });
    }),
  );
});
ops.put("/bookings/:id/assignment", async (req, res) => {
  const p = z
    .object({
      partnerId: short,
      awb: short,
      cost: amount,
      eta: z.string().date().optional(),
    })
    .parse(req.body);
  res.json(
    await tx(async (t) => {
      const s = await t.shipment.findUniqueOrThrow({
        where: { id: req.params.id },
      });
      assert(s.status === "BOOKED", 409, "Assign the partner before dispatch.");
      const partner = await t.courierPartner.findFirst({
        where: {
          id: p.partnerId,
          active: true,
          services: { some: { id: s.serviceId } },
        },
      });
      assert(partner, 422, "Select an active partner supporting this service.");
      return t.shipment.update({
        where: { id: s.id },
        data: { ...p, eta: p.eta ? new Date(p.eta) : null },
      });
    }),
  );
});
ops.post("/bookings/:id/events", async (req, res) => {
  const p = z
    .object({
      status: z.nativeEnum(Status),
      location: z.string().trim().max(100),
      description: z.string().trim().max(240).default(""),
    })
    .parse(req.body);
  res.json(
    await tx(async (t) => {
      const s = await t.shipment.findUniqueOrThrow({
        where: { id: req.params.id },
      });
      assert(
        s.status &&
          (next[s.status].includes(p.status) ||
            (s.status === p.status && next[s.status].length > 0)),
        409,
        "Invalid shipment status transition.",
      );
      assert(
        s.status !== p.status || Boolean(p.location || p.description),
        422,
        "Enter a public location or update for this checkpoint.",
      );
      assert(
        p.status !== "DISPATCHED" || (s.partnerId && s.awb),
        422,
        "Assign a partner and AWB before dispatch.",
      );
      return t.shipment.update({
        where: { id: s.id },
        data: {
          status: p.status,
          events: { create: { ...p, actorId: res.locals.user.id } },
        },
      });
    }),
  );
});
ops.get("/receipts/:id", async (req, res) => {
  const p = await db.payment.findUniqueOrThrow({
    where: { id: req.params.id },
  });
  const r = p.receipt as Record<string, string>;
  res.type("pdf").attachment("receipt-" + p.id + ".pdf");
  const doc = new PDFDocument({ margin: 55 });
  doc.pipe(res);
  const dir = path.dirname(fileURLToPath(import.meta.url));
  const logoPath = [
    path.resolve(dir, "../assets/logo.png"),
    path.resolve(process.cwd(), "assets/logo.png"),
  ].find((f) => existsSync(f));
  if (logoPath) {
    doc.image(logoPath, { width: 150 }).moveDown(0.75);
  }
  doc
    .fontSize(23)
    .text(r.business)
    .fontSize(11)
    .text(r.address)
    .moveDown(2)
    .fontSize(18)
    .text("Payment receipt")
    .moveDown()
    .fontSize(12);
  for (const line of [
    "Receipt " + p.id,
    "Issued " + p.createdAt.toISOString(),
    "Customer: " + r.customer,
    "Tracking: " + r.tracking,
    "Method: " + p.method,
    "Shipment price: INR " + r.total,
    "Received: INR " + p.amount.toFixed(2),
    "Remaining: INR " + r.balance,
  ])
    doc.text(line).moveDown(0.5);
  doc.end();
});
