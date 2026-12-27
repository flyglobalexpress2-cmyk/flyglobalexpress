ALTER TABLE "BusinessSettings" ALTER COLUMN "name" SET DEFAULT 'FlyGlobalExpress';
UPDATE "BusinessSettings" SET "name" = 'FlyGlobalExpress' WHERE "id" = 1 AND "name" = 'flyglobalexpress.com';
