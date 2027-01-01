import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { db, secret, auth, admin, quote } from "./core.js";
import { assert, Problem, route, booking, short } from "./domain.js";
import { ops, createBooking } from "./operations.js";
import { config } from "./config.js";
export const app = express();
app.disable("x-powered-by");
const trustProxy = process.env.TRUST_PROXY;
if (trustProxy !== undefined) {
  app.set(
    "trust proxy",
    /^\d+$/.test(trustProxy) ? Number(trustProxy) : trustProxy === "true",
  );
} else if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}
const allowedOrigins = new Set(
  [
    "https://flyglobalexpress.com",
    "https://www.flyglobalexpress.com",
    "https://admin.flyglobalexpress.com",
    ...(process.env.CORS_ORIGINS || "")
      .split(",")
      .map((s) => s.trim().replace(/\/+$/, ""))
      .filter(Boolean),
  ],
);
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader(
      "Access-Control-Allow-Methods",
      "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    );
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization",
    );
    res.setHeader("Access-Control-Expose-Headers", "Content-Disposition");
    res.setHeader("Access-Control-Max-Age", "600");
  }
  if (req.method === "OPTIONS") {
    return origin && !allowedOrigins.has(origin)
      ? res.status(403).end()
      : res.status(204).end();
  }
  next();
});
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: {
      directives: {
        imgSrc: ["'self'", "https:", "data:"],
        upgradeInsecureRequests:
          process.env.NODE_ENV === "production" ? [] : null,
      },
    },
  }),
  express.json({ limit: "48kb" }),
);
const limit = (max: number) =>
  rateLimit({
    windowMs: 60000,
    limit: max,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: "Too many requests. Please try again shortly." },
  });
app.use("/api", limit(240), (_q, r, n) => {
  r.set("Cache-Control", "no-store");
  n();
});
app.get("/api/health", async (_q, r) => {
  await db.$queryRaw`SELECT 1`;
  r.json({ ok: true });
});
app.get("/api/catalog", async (_q, r) => {
  const [business, services, partners] = await Promise.all([
    db.businessSettings.findUniqueOrThrow({ where: { id: 1 } }),
    db.courierService.findMany({ orderBy: { name: "asc" } }),
    db.courierPartner.findMany({
      where: { active: true },
      select: { id: true, name: true },
    }),
  ]);
  r.json({ business, services, partners });
});
const coverageKey = z.object({
  country: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/),
  postal: z
    .string()
    .trim()
    .min(1)
    .max(16)
    .regex(/^[A-Za-z0-9]+(?:[ -][A-Za-z0-9]+)*$/)
    .transform((s) => s.toUpperCase().replace(/[ -]/g, "")),
  serviceId: z.string().uuid(),
});
app.post("/api/serviceability", async (q, r) => {
  const key = coverageKey.parse(q.body);
  const rule = await db.postalCoverage.findUnique({
    where: { country_postal_serviceId: key },
  });
  r.json({
    status: rule
      ? rule.available
        ? "AVAILABLE"
        : "UNAVAILABLE"
      : "ENQUIRY_REQUIRED",
  });
});
app.get("/api/admin/coverage", auth, admin, async (_q, r) =>
  r.json(
    await db.postalCoverage.findMany({
      include: { service: { select: { name: true } } },
      orderBy: [{ country: "asc" }, { postal: "asc" }],
    }),
  ),
);
app.put("/api/admin/coverage", auth, admin, async (q, r) => {
  const { available, ...key } = coverageKey
    .extend({ available: z.boolean() })
    .parse(q.body);
  r.json(
    await db.postalCoverage.upsert({
      where: { country_postal_serviceId: key },
      create: { ...key, available },
      update: { available },
    }),
  );
});
app.delete("/api/admin/coverage", auth, admin, async (q, r) =>
  r.json(
    await db.postalCoverage.deleteMany({ where: coverageKey.parse(q.body) }),
  ),
);
app.post("/api/quote", async (q, r) =>
  r.json(await quote(route.parse(q.body))),
);
app.post("/api/bookings", limit(10), async (q, r) =>
  r.status(201).json(await createBooking(q.body, "ONLINE")),
);
app.post("/api/enquiries", limit(6), async (q, r) => {
  const data = z
    .object({
      name: short,
      contact: short,
      message: z.string().trim().min(2).max(2000),
    })
    .parse(q.body);
  r.status(201).json(await db.enquiry.create({ data, select: { id: true } }));
});
app.post("/api/track", limit(30), async (q, r) => {
  const tracking = short.parse(q.body.tracking).toUpperCase();
  const s = await db.shipment.findUnique({
    where: { tracking },
    include: {
      service: true,
      partner: true,
      events: {
        select: {
          status: true,
          location: true,
          description: true,
          createdAt: true,
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!s || !s.confirmedAt)
    throw new Problem(
      404,
      "No shipment found. Check your internal tracking number.",
    );
  const p = booking.parse(s.details);
  r.json({
    tracking,
    status: s.status,
    bookingDate: s.confirmedAt,
    origin: p.origin,
    destination: p.destination,
    service: s.service.name,
    eta: s.eta,
    partner: s.partner?.name,
    awb: s.awb,
    trackingUrl: s.trackingUrl || s.partner?.trackingUrl,
    events: s.events,
  });
});
app.post("/api/login", limit(6), async (q, r) => {
  const p = z
    .object({
      email: z.string().email().toLowerCase(),
      password: z.string().max(100),
    })
    .parse(q.body);
  const u = await db.user.findUnique({ where: { email: p.email } });
  assert(
    u?.active && (await bcrypt.compare(p.password, u.hash)),
    401,
    "Invalid email or password.",
  );
  r.json({
    token: jwt.sign({}, secret, {
      subject: u!.id,
      issuer: "flyglobalexpress.com",
      algorithm: "HS256",
      expiresIn: "4h",
    }),
    id: u!.id,
    name: u!.name,
    role: u!.role,
  });
});
app.use("/api/staff", auth, ops);
app.use("/api/admin", auth, admin, config);
app.get("/api/staff/me", async (_q, r) =>
  r.json(
    await db.user.findUniqueOrThrow({
      where: { id: r.locals.user.id },
      select: { id: true, name: true, email: true, role: true },
    }),
  ),
);
app.get("/api/staff/customers", async (_q, r) =>
  r.json(
    await db.customer.findMany({
      include: {
        shipments: {
          select: { id: true, tracking: true, createdAt: true, price: true },
        },
      },
      orderBy: { name: "asc" },
    }),
  ),
);
app.put("/api/staff/customers/:id", async (q, r) =>
  r.json(
    await db.customer.update({
      where: { id: q.params.id },
      data: z
        .object({ name: short, phone: short, address: short })
        .parse(q.body),
    }),
  ),
);
app.get("/api/staff/partners", async (_q, r) =>
  r.json(
    await db.courierPartner.findMany({
      include: { services: true },
      orderBy: { name: "asc" },
    }),
  ),
);
app.get("/api/staff/enquiries", async (_q, r) =>
  r.json(await db.enquiry.findMany({ orderBy: { createdAt: "desc" } })),
);
app.get("/api/staff/dashboard", async (_q, r) => {
  const now = new Date(),
    day = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  const [total, pending, transit, delivered, revenue, recent, series] =
    await Promise.all([
      db.shipment.count(),
      db.shipment.count({ where: { review: "PENDING" } }),
      db.shipment.count({
        where: {
          status: { in: ["DISPATCHED", "IN_TRANSIT", "OUT_FOR_DELIVERY"] },
        },
      }),
      db.shipment.count({ where: { status: "DELIVERED" } }),
      db.payment.aggregate({ _sum: { amount: true } }),
      db.shipment.findMany({
        where: { review: "APPROVED" },
        select: { id: true, tracking: true, status: true },
        take: 6,
        orderBy: { confirmedAt: "desc" },
      }),
      db.$queryRaw<
        { day: string; bookings: number; revenue: number }[]
      >`WITH days AS (SELECT generate_series((now() AT TIME ZONE 'Asia/Kolkata')::date-13,(now() AT TIME ZONE 'Asia/Kolkata')::date,'1 day')::date AS day), bookings AS (SELECT ("createdAt" + interval '5 hours 30 minutes')::date d,count(*) n FROM "Shipment" GROUP BY 1), payments AS (SELECT ("createdAt" + interval '5 hours 30 minutes')::date d,sum(amount) n FROM "Payment" GROUP BY 1) SELECT to_char(days.day,'YYYY-MM-DD') AS "day",coalesce(bookings.n,0)::int bookings,coalesce(payments.n,0)::float8 revenue FROM days LEFT JOIN bookings ON bookings.d=days.day LEFT JOIN payments ON payments.d=days.day ORDER BY days.day`,
    ]);
  r.json({
    total,
    pending,
    transit,
    delivered,
    revenue: revenue._sum.amount || "0",
    today: series.find((s) => s.day === day.format(now))?.bookings || 0,
    series,
    recent,
  });
});
app.get("/", (_q, r) =>
  r.json({ service: "FlyGlobalExpress API", ok: true }),
);
app.use("/api", (_q, r) => r.status(404).json({ error: "Unknown endpoint." }));
app.use((_q, r) => r.status(404).json({ error: "Not found." }));
app.use(((e, q, r, n) => {
  if (r.headersSent) return n(e);
  if (e instanceof z.ZodError)
    return r.status(422).json({
      error: e.issues.map((i) => i.path.join(".") + " " + i.message).join("; "),
    });
  if (e instanceof Prisma.PrismaClientInitializationError) {
    return r.status(503).json({
      error: "Database is temporarily unavailable. Please try again shortly.",
    });
  }
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code.startsWith("P10")) {
      return r.status(503).json({
        error: "Database is temporarily unavailable. Please try again shortly.",
      });
    }
    const missing = e.code === "P2025";
    return r.status(missing ? 404 : 409).json({
      error: missing
        ? "Record unavailable."
        : "Conflicting change. Refresh and try again.",
    });
  }
  const status = e instanceof Problem ? e.status : e.status === 400 ? 400 : 500;
  if (status === 500) console.error("Request failed", q.method, q.path, e.name);
  r.status(status).json({
    error:
      e instanceof Problem
        ? e.message
        : status === 400
          ? "Invalid request."
          : "Request could not be completed.",
  });
}) as express.ErrorRequestHandler);
if (process.env.NODE_ENV !== "test") {
  const port = Number(process.env.PORT || 3001);
  app.listen(port, "0.0.0.0", () =>
    console.log(`FlyGlobalExpress API ready on port ${port}`),
  );
}
