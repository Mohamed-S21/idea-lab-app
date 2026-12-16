-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "imagePath" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Position" ADD COLUMN     "photoPath" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "GalleryPhoto" (
    "id" SERIAL NOT NULL,
    "imagePath" TEXT NOT NULL,
    "captionEn" TEXT NOT NULL DEFAULT '',
    "captionFr" TEXT NOT NULL DEFAULT '',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GalleryPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteContent" (
    "key" TEXT NOT NULL,
    "valueEn" TEXT NOT NULL DEFAULT '',
    "valueFr" TEXT NOT NULL DEFAULT '',
    "imagePath" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteContent_pkey" PRIMARY KEY ("key")
);
