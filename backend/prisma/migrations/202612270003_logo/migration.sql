ALTER TABLE "BusinessSettings" ALTER COLUMN "logo" SET DEFAULT '/images/logo.png';
UPDATE "BusinessSettings" SET "logo" = '/images/logo.png' WHERE "id" = 1 AND "logo" = '';
