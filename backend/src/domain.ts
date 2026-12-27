import { Prisma, Status } from "@prisma/client";
import { z } from "zod";
export const D = Prisma.Decimal;
export const short = z.string().trim().min(1).max(180);
const measure = z.coerce.number().finite().positive().max(10000);
const postal = z
  .string()
  .trim()
  .min(1)
  .max(16)
  .regex(/^[a-z\d -]+$/i)
  .transform((s) => s.toUpperCase().replace(/\s/g, ""));
export const route = z.object({
  origin: short,
  originPostal: postal,
  destination: short,
  postal,
  country: z
    .string()
    .trim()
    .regex(/^[a-z]{2}$/i)
    .transform((s) => s.toUpperCase()),
  serviceId: short,
  weight: measure,
  length: measure,
  width: measure,
  height: measure,
});
export const booking = route.extend({
  sender: short,
  senderPhone: z.string().regex(/^[+\d ()-]{7,20}$/),
  senderAddress: short,
  receiver: short,
  receiverPhone: z.string().regex(/^[+\d ()-]{7,20}$/),
  receiverAddress: short,
  contents: short,
  instructions: z.string().max(500).default(""),
});
export const amount = z.string().regex(/^\d{1,9}(\.\d{1,2})?$/);
export class Problem extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export const assert = (ok: unknown, status: number, message: string) => {
  if (!ok) throw new Problem(status, message);
};
export function calculate(
  p: z.infer<typeof route>,
  r: {
    divisor: Prisma.Decimal;
    step: Prisma.Decimal;
    base: Prisma.Decimal;
    extra: Prisma.Decimal;
    fee: Prisma.Decimal;
    id: string;
  },
) {
  const volumetric = new D(p.length).mul(p.width).mul(p.height).div(r.divisor);
  const units = D.max(volumetric, p.weight).div(r.step).ceil();
  const freight = r.base.add(units.minus(1).mul(r.extra));
  return {
    rateId: r.id,
    actual: String(p.weight),
    volumetric: volumetric.toFixed(3),
    chargeable: units.mul(r.step).toString(),
    freight: freight.toFixed(2),
    additional: r.fee.toFixed(2),
    total: freight.add(r.fee).toFixed(2),
    currency: "INR",
  };
}
export const next: Record<Status, Status[]> = {
  BOOKED: ["DISPATCHED", "CANCELLED"],
  DISPATCHED: ["IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED", "RETURNED"],
  IN_TRANSIT: ["OUT_FOR_DELIVERY", "DELIVERY_FAILED", "DELIVERED", "RETURNED"],
  OUT_FOR_DELIVERY: ["DELIVERED", "DELIVERY_FAILED"],
  DELIVERY_FAILED: ["IN_TRANSIT", "OUT_FOR_DELIVERY", "RETURNED"],
  DELIVERED: [],
  RETURNED: [],
  CANCELLED: [],
};
