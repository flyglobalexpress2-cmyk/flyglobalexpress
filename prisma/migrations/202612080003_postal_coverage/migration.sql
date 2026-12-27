-- CreateTable
CREATE TABLE "PostalCoverage" (
    "country" TEXT NOT NULL,
    "postal" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "available" BOOLEAN NOT NULL,

    CONSTRAINT "PostalCoverage_pkey" PRIMARY KEY ("country","postal","serviceId")
);

-- AddForeignKey
ALTER TABLE "PostalCoverage" ADD CONSTRAINT "PostalCoverage_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "CourierService"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

