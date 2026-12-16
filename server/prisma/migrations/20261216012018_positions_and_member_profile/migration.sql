-- Applications are now for a position of the club bureau, opened by the admin.
-- Major, semester and interest move from the application to the member profile (User).
-- The old "join the club" applications were deleted before (with the owner's OK):
-- "positionId" NOT NULL makes this migration fail instead of losing rows if any remained.

-- DropIndex
DROP INDEX "Application_userId_key";

-- AlterTable
ALTER TABLE "Application" DROP COLUMN "interest",
DROP COLUMN "program",
DROP COLUMN "semester",
ADD COLUMN     "positionId" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "interest" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "program" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "semester" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "Position" (
    "id" SERIAL NOT NULL,
    "titleEn" TEXT NOT NULL DEFAULT '',
    "titleFr" TEXT NOT NULL DEFAULT '',
    "descriptionEn" TEXT NOT NULL DEFAULT '',
    "descriptionFr" TEXT NOT NULL DEFAULT '',
    "isOpen" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "photoUrl" TEXT NOT NULL DEFAULT '',
    "holderId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Position_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Application_status_idx" ON "Application"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Application_positionId_userId_key" ON "Application"("positionId", "userId");

-- AddForeignKey
ALTER TABLE "Position" ADD CONSTRAINT "Position_holderId_fkey" FOREIGN KEY ("holderId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Application" ADD CONSTRAINT "Application_positionId_fkey" FOREIGN KEY ("positionId") REFERENCES "Position"("id") ON DELETE CASCADE ON UPDATE CASCADE;

