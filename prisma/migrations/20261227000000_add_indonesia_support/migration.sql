-- CreateEnum
CREATE TYPE "PrayerMethod" AS ENUM ('JAKIM', 'MUHAMMADIYAH');

-- AlterEnum
ALTER TYPE "MasjidType" ADD VALUE 'MUSHOLA';

-- DropForeignKey
ALTER TABLE "Masjid" DROP CONSTRAINT "Masjid_cityId_fkey";

-- AlterTable
ALTER TABLE "Masjid" ADD COLUMN     "latitude" DOUBLE PRECISION,
ADD COLUMN     "locationName" TEXT,
ADD COLUMN     "longitude" DOUBLE PRECISION,
ADD COLUMN     "prayerMethod" "PrayerMethod" NOT NULL DEFAULT 'JAKIM',
ADD COLUMN     "timezone" TEXT NOT NULL DEFAULT 'Asia/Kuala_Lumpur',
ALTER COLUMN "cityId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "Masjid" ADD CONSTRAINT "Masjid_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE SET NULL ON UPDATE CASCADE;

