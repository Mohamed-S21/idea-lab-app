-- The year of study becomes a semester (S1 to S9, or GRADUATE).
-- Written by hand: RENAME keeps the existing data (Prisma would drop and re-create the column).
ALTER TABLE "Application" RENAME COLUMN "studyYear" TO "semester";
ALTER TABLE "Application" ALTER COLUMN "semester" TYPE TEXT
  USING CASE WHEN "semester" IS NULL THEN '' ELSE 'S' || "semester" END;
UPDATE "Application" SET "semester" = '' WHERE "semester" IS NULL;
ALTER TABLE "Application" ALTER COLUMN "semester" SET DEFAULT '';
ALTER TABLE "Application" ALTER COLUMN "semester" SET NOT NULL;
