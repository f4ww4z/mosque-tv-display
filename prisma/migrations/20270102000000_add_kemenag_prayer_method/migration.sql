-- AlterEnum
ALTER TYPE "PrayerMethod" ADD VALUE 'KEMENAG';

-- AlterTable
ALTER TABLE "Masjid" ADD COLUMN "kemenagCityId" TEXT;
