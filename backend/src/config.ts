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
  const { active } = z.object({ active: z.boolean() }).parse(q.body);
  const user = await db.user.findUniqueOrThrow({ where: { id: q.params.id } });
  assert(user.role === "STAFF", 403, "Only staff can be deactivated here.");
  r.json(
    await db.user.update({
      where: { id: user.id },
      data: { active },
      select: safe,
    }),
  );
});
