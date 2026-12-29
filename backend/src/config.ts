import { Router } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "./core.js";
import { amount, short, assert } from "./domain.js";
export const config = Router();
const https = z.string().url().startsWith("https://");
const partner = z.object({
  name: short,
  contact: z.string().max(250),
  trackingUrl: https,
  active: z.boolean(),
  serviceIds: z.array(short).min(1),
});
const rate = z.object({
  serviceId: short,
  country: z.string().regex(/^[A-Z]{2}$/),
  originPrefix: z.string().regex(/^[A-Z0-9-]{0,16}$/),
  prefix: z.string().regex(/^[A-Z0-9-]{0,16}$/),
  divisor: z.coerce.number().min(0.001).max(1000000),
  step: z.coerce.number().min(0.001).max(10000),
  base: amount,
  extra: amount,
  fee: amount,
  active: z.boolean(),
});
config.get("/rates", async (_q, r) =>
  r.json(await db.rateCard.findMany({ include: { service: true } })),
);
config.post("/rates", async (q, r) =>
  r.json(await db.rateCard.create({ data: rate.parse(q.body) })),
);
config.put("/rates/:id", async (q, r) =>
  r.json(
    await db.rateCard.update({
      where: { id: q.params.id },
      data: rate.parse(q.body),
    }),
  ),
);
config.post("/partners", async (q, r) => {
  const { serviceIds, ...p } = partner.parse(q.body);
  r.json(
    await db.courierPartner.create({
      data: { ...p, services: { connect: serviceIds.map((id) => ({ id })) } },
    }),
  );
});
config.put("/partners/:id", async (q, r) => {
  const { serviceIds, ...p } = partner.parse(q.body);
  r.json(
    await db.courierPartner.update({
      where: { id: q.params.id },
      data: { ...p, services: { set: serviceIds.map((id) => ({ id })) } },
    }),
  );
});
const localPath = z
  .string()
  .regex(/^\/(?!\/)[A-Za-z0-9/_.-]+$/)
  .refine((v) => !v.includes(".."), "Invalid logo path.");
config.put("/settings", async (q, r) =>
  r.json(
    await db.businessSettings.update({
      where: { id: 1 },
      data: z
        .object({
          name: short,
          phone: z.string().max(30),
          email: z.union([z.string().email(), z.literal("")]),
          address: z.string().max(500),
          logo: z.union([https, localPath, z.literal("")]),
          whatsapp: z.string().regex(/^(\d{8,15})?$/),
          hours: z.string().trim().max(120).default(""),
        })
        .parse(q.body),
    }),
  ),
);
const safe = { id: true, name: true, email: true, role: true, active: true };
config.get("/users", async (_q, r) =>
  r.json(await db.user.findMany({ select: safe })),
);
config.post("/users", async (q, r) => {
  const p = z
    .object({
      email: z.string().email().toLowerCase(),
      name: short,
      password: z.string().min(8).max(72),
    })
    .parse(q.body);
  r.json(
    await db.user.create({
      data: {
        email: p.email,
        name: p.name,
        role: "STAFF",
        hash: await bcrypt.hash(p.password, 12),
      },
      select: safe,
    }),
  );
});
config.put("/users/:id", async (q, r) => {
  const p = z
    .object({
      active: z.boolean().optional(),
      name: short.optional(),
      email: z.string().trim().email().toLowerCase().optional(),
      password: z.string().min(8).max(72).optional(),
    })
    .refine(
      (v) =>
        v.active !== undefined ||
        v.name !== undefined ||
        v.email !== undefined ||
        v.password !== undefined,
      "No account changes provided.",
    )
    .parse(q.body);
  const user = await db.user.findUniqueOrThrow({ where: { id: q.params.id } });
  const isSelf = user.id === r.locals.user.id;
  assert(
    user.role === "STAFF" || isSelf,
    403,
    "You can only manage staff accounts and your own profile.",
  );
  if (p.active !== undefined) {
    assert(
      !(isSelf && !p.active),
      422,
      "You cannot deactivate your own account.",
    );
    assert(
      user.role === "STAFF",
      403,
      "Only staff accounts can be activated or deactivated here.",
    );
  }
  if (p.email && p.email !== user.email) {
    const dup = await db.user.findFirst({
      where: { email: p.email, id: { not: user.id } },
      select: { id: true },
    });
    assert(!dup, 409, "That email is already used by another account.");
  }
  const data: {
    active?: boolean;
    name?: string;
    email?: string;
    hash?: string;
  } = {};
  if (p.active !== undefined) data.active = p.active;
  if (p.name !== undefined) data.name = p.name;
  if (p.email !== undefined) data.email = p.email;
  if (p.password !== undefined) data.hash = await bcrypt.hash(p.password, 12);
  r.json(
    await db.user.update({
      where: { id: user.id },
      data,
      select: safe,
    }),
  );
});
config.delete("/users/:id", async (q, r) => {
  const user = await db.user.findUniqueOrThrow({
    where: { id: q.params.id },
    include: {
      _count: { select: { events: true, payments: true } },
    },
  });
  assert(
    user.id !== r.locals.user.id,
    422,
    "You cannot delete your own account.",
  );
  assert(user.role === "STAFF", 403, "Only staff accounts can be deleted.");
  assert(
    user._count.events === 0 && user._count.payments === 0,
    409,
    "This staff account has recorded tracking updates or payments and cannot be deleted. Deactivate it instead to revoke access while keeping history intact.",
  );
  await db.user.delete({ where: { id: user.id } });
  r.json({ ok: true, id: user.id });
});
