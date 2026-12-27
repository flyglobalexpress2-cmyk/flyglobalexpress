import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";
const db = new PrismaClient();
try {
  const email = z.string().email().parse(process.env.ADMIN_EMAIL).toLowerCase(),
    password = z.string().min(8).max(72).parse(process.env.ADMIN_PASSWORD);
  await db.user.upsert({
    where: { email },
    update: {},
    create: {
      name: "Office administrator",
      email,
      role: "ADMIN",
      hash: await bcrypt.hash(password, 12),
    },
  });
  await db.businessSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
  for (const [name, description] of [
    ["Domestic courier", "Send parcels between cities across India."],
    [
      "International courier",
      "Arrange cross-border shipping through the office.",
    ],
    ["Express delivery", "Priority handling for time-sensitive shipments."],
    ["Economy delivery", "An economical option for flexible timelines."],
    ["Document delivery", "Send paperwork and correspondence."],
    ["Parcel delivery", "Book measured packages and boxed goods."],
  ]) {
    const service = await db.courierService.upsert({
      where: { name },
      update: {},
      create: { name, description },
    });
    if (process.env.NODE_ENV !== "production")
      for (const country of name === "Domestic courier"
        ? ["IN"]
        : name === "International courier"
          ? ["US", "GB"]
          : ["IN", "US", "GB"]) {
        await db.rateCard.upsert({
          where: {
            serviceId_country_originPrefix_prefix: {
              serviceId: service.id,
              country,
              originPrefix: "",
              prefix: "",
            },
          },
          update: {},
          create: {
            country,
            serviceId: service.id,
            divisor: 5000,
            step: 0.5,
            base: country === "IN" ? 80 : 650,
            extra: country === "IN" ? 30 : 175,
            fee: 10,
          },
        });
      }
  }
} finally {
  await db.$disconnect();
}
