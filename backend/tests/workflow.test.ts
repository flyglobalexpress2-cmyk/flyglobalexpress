import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
test("PostgreSQL courier lifecycle, public privacy and staff permissions", async (t) => {
  if (!process.env.TEST_DATABASE_URL)
    throw Error(
      "Set TEST_DATABASE_URL to a migrated disposable PostgreSQL database ending in _test.",
    );
  const url = new URL(process.env.TEST_DATABASE_URL);
  assert.ok(url.pathname.endsWith("_test"));
  process.env.DATABASE_URL = url.toString();
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = randomUUID() + randomUUID();
  const { app } = await import("../src/index.js"),
    { db } = await import("../src/core.js");
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((r) => server.once("listening", r));
  t.after(async () => {
    await new Promise<void>((r) => server.close(() => r()));
    await db.$disconnect();
  });
  const base =
      "http://127.0.0.1:" + (server.address() as AddressInfo).port + "/api/",
    tag = randomUUID(),
    pass = randomUUID();
  async function request(
    path: string,
    method = "GET",
    body?: unknown,
    token = "",
  ) {
    return fetch(base + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }
  async function good(
    path: string,
    method = "GET",
    body?: unknown,
    token = "",
  ) {
    const r = await request(path, method, body, token),
      v = await r.json();
    assert.ok(r.ok, JSON.stringify(v));
    return v;
  }
  await db.businessSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
  const users = await Promise.all(
    (["ADMIN", "STAFF"] as const).map((role) =>
      db.user.create({
        data: {
          email: role.toLowerCase() + tag + "@example.test",
          name: role,
          role,
          hash: bcrypt.hashSync(pass, 4),
        },
      }),
    ),
  );
  const [admin, staff] = await Promise.all(
    users.map(
      async (u) =>
        (await good("login", "POST", { email: u.email, password: pass })).token,
    ),
  );
  const service = await db.courierService.create({
    data: { name: "Test " + tag, description: "Test service" },
  });
  const tariff = {
    country: "IN",
    originPrefix: "",
    prefix: "",
    serviceId: service.id,
    step: 1,
    base: "85.25",
    extra: "20",
    fee: "10",
    divisor: 5000,
    active: true,
  };
  const rate = await good("admin/rates", "POST", tariff, admin);
  assert.equal(
    (await request("admin/rates", "GET", undefined, staff)).status,
    403,
  );
  assert.equal((await request("staff/bookings")).status, 401);
  const partner = await good(
    "admin/partners",
    "POST",
    {
      name: tag,
      contact: "Test",
      trackingUrl: "https://example.test/track",
      active: true,
      serviceIds: [service.id],
    },
    admin,
  );
  const details = {
    origin: "Mumbai",
    originPostal: "400001",
    destination: "Delhi",
    country: "IN",
    postal: "110001",
    serviceId: service.id,
    weight: 1,
    length: 10,
    width: 10,
    height: 10,
    sender: "Test Sender",
    senderPhone: "1234567890",
    senderAddress: "Private sender street",
    receiver: "Test Receiver",
    receiverPhone: "9876543210",
    receiverAddress: "Private receiver street",
    contents: "Books",
    instructions: "",
    key: randomUUID(),
  };
  const q = await good("quote", "POST", details);
  assert.equal(q.total, "95.25");
  const b = await good("bookings", "POST", details);
  assert.equal(b.review, "PENDING");
  assert.equal((await good("bookings", "POST", details)).id, b.id);
  const endpoint = "staff/bookings/" + b.id + "/";
  const s = await good(
    endpoint + "confirm",
    "POST",
    {
      total: q.total,
      payment: { method: "CASH", amount: "50", key: randomUUID() },
    },
    staff,
  );
  assert.ok(s.tracking);
  await good(
    "admin/rates/" + rate.id,
    "PUT",
    { ...tariff, base: "500" },
    admin,
  );
  const pay = { method: "UPI", amount: "45.25", key: randomUUID() };
  const payment = await good(endpoint + "payments", "POST", pay, staff);
  assert.equal(
    (await good(endpoint + "payments", "POST", pay, staff)).id,
    payment.id,
  );
  assert.equal(
    (
      await request(
        endpoint + "payments",
        "POST",
        { ...pay, key: randomUUID() },
        staff,
      )
    ).status,
    422,
  );
  const pdf = await request(
    "staff/receipts/" + payment.id,
    "GET",
    undefined,
    staff,
  );
  assert.equal((await pdf.text()).slice(0, 4), "%PDF");
  assert.equal(
    (
      await request(
        endpoint + "events",
        "POST",
        { status: "DISPATCHED", location: "Mumbai" },
        staff,
      )
    ).status,
    422,
  );
  await good(
    endpoint + "assignment",
    "PUT",
    { partnerId: partner.id, awb: tag, cost: "40" },
    staff,
  );
  for (const status of [
    "DISPATCHED",
    "IN_TRANSIT",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
  ]) {
    await good(
      endpoint + "events",
      "POST",
      { status, location: "Delhi" },
      staff,
    );
    if (status === "IN_TRANSIT") {
      await good(
        endpoint + "events",
        "POST",
        {
          status,
          location: "Nagpur sorting hub",
          description: "Arrived for onward dispatch.",
        },
        staff,
      );
      const customUrl = "https://www.fedex.com/fedextrack/?trknbr=" + tag;
      assert.equal(
        (
          await request(
            endpoint + "assignment",
            "PUT",
            {
              partnerId: partner.id,
              awb: tag,
              trackingUrl: "http://insecure.example.test",
            },
            staff,
          )
        ).status,
        422,
      );
      await good(
        endpoint + "assignment",
        "PUT",
        { partnerId: partner.id, awb: tag + "-2", trackingUrl: customUrl },
        staff,
      );
      const midTrack = await good("track", "POST", { tracking: s.tracking });
      assert.equal(midTrack.awb, tag + "-2");
      assert.equal(midTrack.trackingUrl, customUrl);
      await good(
        endpoint + "assignment",
        "PUT",
        { partnerId: partner.id, awb: tag, trackingUrl: "" },
        staff,
      );
      const resetTrack = await good("track", "POST", { tracking: s.tracking });
      assert.equal(resetTrack.awb, tag);
      assert.equal(resetTrack.trackingUrl, "https://example.test/track");
    }
  }
  const tracking = await good("track", "POST", { tracking: s.tracking });
  assert.equal(tracking.events.length, 6);
  assert.equal(tracking.events[3].description, "Arrived for onward dispatch.");
  assert.equal(tracking.events[3].location, "Nagpur sorting hub");
  assert.equal(tracking.status, "DELIVERED");
  assert.equal(tracking.awb, tag);
  assert.doesNotMatch(
    JSON.stringify(tracking),
    /Private|1234567890|Test Sender/,
  );
  assert.equal(
    (
      await request(
        endpoint + "events",
        "POST",
        { status: "CANCELLED", location: "" },
        staff,
      )
    ).status,
    409,
  );
  assert.equal(
    (
      await db.shipment.findUniqueOrThrow({ where: { id: b.id } })
    ).price?.toString(),
    "95.25",
  );
  const d = await good("staff/dashboard", "GET", undefined, admin);
  assert.ok(d.delivered >= 1);
  assert.equal(d.series.length, 14);

  // Manual booking confirmation without any matching rate card (JP)
  const manualBooking = await good("bookings", "POST", {
    ...details,
    country: "JP",
    destination: "Tokyo",
    postal: "100-0001",
    key: randomUUID(),
  });
  assert.equal(
    (
      await request(
        "staff/bookings/" + manualBooking.id + "/confirm",
        "POST",
        { total: "0" },
        staff,
      )
    ).status,
    422,
  );
  const confirmedManual = await good(
    "staff/bookings/" + manualBooking.id + "/confirm",
    "POST",
    { total: "175.00" },
    staff,
  );
  assert.equal(confirmedManual.price, "175");
  assert.equal(confirmedManual.snapshot.manual, true);
  assert.equal(confirmedManual.snapshot.total, "175.00");

  // Quote request submitted via public enquiries endpoint
  const quoteEnquiry = await good("enquiries", "POST", {
    name: "Quote Tester " + tag,
    contact: "+91 98765 43210",
    message:
      "QUOTE REQUEST\nService: " +
      service.name +
      "\nRoute: Delhi (110001) → Tokyo (100-0001, JP)\nWeight: 2 kg\nDimensions: 20 × 15 × 20 cm",
  });
  assert.ok(quoteEnquiry.id);
  const enquiries = await good("staff/enquiries", "GET", undefined, staff);
  assert.ok(enquiries.some((e: { id: string }) => e.id === quoteEnquiry.id));
});
