import type { PrayerMethod } from "@prisma/client"
import { JAKIMPrayerTimesResponse } from "types/prayer"
import { getYearlyJakimData, invalidateYearlyCache } from "./jakimApi"
import { getYearlyKemenagData } from "./kemenagApi"
import { getYearlyKhgtData } from "./khgtApi"
import prisma from "./prisma"
import { HttpError } from "./requests"
import { DEFAULT_TIMEZONE } from "./timezone"

export interface PrayerSource {
  method: PrayerMethod
  timezone: string
  getYearlyData: (year: number) => Promise<JAKIMPrayerTimesResponse>
  invalidate: (year: number) => void
}

function jakimSource(zone: string, timezone: string): PrayerSource {
  return {
    method: "JAKIM",
    timezone,
    getYearlyData: (year) => getYearlyJakimData(zone, year),
    invalidate: (year) => invalidateYearlyCache(zone, year),
  }
}

export async function getPrayerSourceByMasjidId(
  masjidId: string
): Promise<PrayerSource> {
  const masjid = await prisma.masjid.findUnique({
    where: { id: masjidId },
    select: {
      prayerMethod: true,
      latitude: true,
      longitude: true,
      kemenagCityId: true,
      timezone: true,
      city: { select: { zone: { select: { code: true } } } },
    },
  })

  if (!masjid) {
    throw new HttpError("Masjid tidak ditemukan", 404)
  }

  if (masjid.prayerMethod === "MUHAMMADIYAH") {
    return {
      method: "MUHAMMADIYAH",
      timezone: masjid.timezone,
      getYearlyData: (year) =>
        getYearlyKhgtData(masjid.latitude, masjid.longitude, year),
      invalidate: () => {}, // KHGT data is validated before it is cached
    }
  }

  if (masjid.prayerMethod === "KEMENAG") {
    return {
      method: "KEMENAG",
      timezone: masjid.timezone,
      getYearlyData: (year) => getYearlyKemenagData(masjid.kemenagCityId, year),
      invalidate: () => {}, // validated before it is cached, like KHGT
    }
  }

  return jakimSource(masjid.city.zone.code, masjid.timezone)
}

/** The old `?city=` form, which is Malaysia only. */
export async function getPrayerSourceByCity(
  city: string
): Promise<PrayerSource> {
  const myCity = await prisma.city.findFirstOrThrow({
    where: { name: city },
    select: { zone: { select: { code: true } } },
  })

  return jakimSource(myCity.zone.code, DEFAULT_TIMEZONE)
}
