import "dotenv/config";
import { Prisma, PrismaClient, Role } from "@prisma/client";
import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { Problem, assert, route, calculate } from "./domain.js";
export const db = new PrismaClient();
export const secret = z.string().min(32).parse(process.env.JWT_SECRET);
export const auth: RequestHandler = async (req, res, next) => {
  try {
    const claims = jwt.verify(
      (req.headers.authorization || "").replace(/^Bearer /, ""),
      secret,
      { algorithms: ["HS256"], issuer: "flyglobalexpress.com" },
    );
    if (typeof claims === "string" || typeof claims.sub !== "string")
      throw Error();
    const u = await db.user.findUnique({
      where: { id: claims.sub },
      select: { id: true, role: true, active: true },
    });
    if (!u?.active) throw Error();
    res.locals.user = u;
    next();
  } catch {
    next(new Problem(401, "Please sign in again."));
  }
};
export const admin: RequestHandler = (_req, res, next) =>
  res.locals.user.role === Role.ADMIN
    ? next()
    : next(new Problem(403, "Administrator access required."));
export async function quote(
  p: z.infer<typeof route>,
  client: Prisma.TransactionClient = db,
) {
  const candidates = await client.rateCard.findMany({
    where: { active: true, country: p.country, serviceId: p.serviceId },
  });
  const rate = candidates
    .filter(
      (r) =>
        p.postal.startsWith(r.prefix) &&
        p.originPostal.startsWith(r.originPrefix),
    )
    .sort(
      (a, b) =>
        b.prefix.length - a.prefix.length ||
        b.originPrefix.length - a.originPrefix.length,
    )[0];
  assert(
    rate,
    422,
    "No published rate covers this route and service. Contact the office for a quote.",
  );
  return calculate(p, rate);
}
export const tx = <T>(fn: (t: Prisma.TransactionClient) => Promise<T>) =>
  db.$transaction(fn, { isolationLevel: "Serializable" });
