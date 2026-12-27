ALTER TABLE "BusinessSettings" ALTER COLUMN "name" SET DEFAULT 'flyglobalexpress.com';
UPDATE "BusinessSettings" SET "name" = 'flyglobalexpress.com' WHERE "id" = 1 AND "name" = 'Flygroup Courier';
