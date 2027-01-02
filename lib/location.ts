/**
 * Server helpers for a masjid's prayer location (JAKIM city, KHGT coordinates or
 * Kemenag kabupaten/kota).
 */
import type { PrayerMethod } from "@prisma/client"
import { LocationValue } from "types/masjid"
import { getKemenagCity } from "./kemenagApi"
import { getKhgtTimezone } from "./khgtApi"
import { getMethodCountry } from "./prayerMethods"
import prisma from "./prisma"
import { HttpError } from "./requests"
import { DEFAULT_TIMEZONE } from "./timezone"

/** Prisma select for everything needed to describe a masjid's location */
export const locationSelect = {
  prayerMethod: true,
  cityId: true,
  city: {
    select: {
      id: true,
      name: true,
      zone: { select: { code: true, state: { select: { name: true } } } },
    },
  },
  locationName: true,
  latitude: true,
  longitude: true,
  kemenagCityId: true,
  timezone: true,
} as const

export interface MasjidLocation {
  prayerMethod: PrayerMethod
  cityId: number | null
  city: {
    id: number
    name: string
    zone: { code: string; state: { name: string } }
  } | null
  locationName: string | null
  latitude: number | null
  longitude: number | null
  kemenagCityId: string | null
  timezone: string
}

export function formatCityLabel(city: MasjidLocation["city"]): string {
  return `${city.name}, ${city.zone.state.name} (${city.zone.code})`
}

export function toLocationValue(masjid: MasjidLocation): LocationValue | null {
  if (masjid.prayerMethod === "MUHAMMADIYAH") {
    return {
      method: "MUHAMMADIYAH",
      label: masjid.locationName,
      latitude: masjid.latitude,
      longitude: masjid.longitude,
    }
  }

  if (masjid.prayerMethod === "KEMENAG") {
    return {
      method: "KEMENAG",
      label: masjid.locationName,
      kemenagCityId: masjid.kemenagCityId,
    }
  }

  if (!masjid.city) return null

  return {
    method: "JAKIM",
    cityId: masjid.city.id,
    label: formatCityLabel(masjid.city),
  }
}

/** Changes whenever the masjid's prayer timetable changes; used as a cache key */
export function toLocationKey(masjid: MasjidLocation): string {
  switch (masjid.prayerMethod) {
    case "MUHAMMADIYAH":
      return `MUHAMMADIYAH:${masjid.latitude},${masjid.longitude}`
    case "KEMENAG":
      return `KEMENAG:${masjid.kemenagCityId}`
    default:
      return `JAKIM:${masjid.city?.zone.code}`
  }
}

/** Only the superadmin form may move a masjid to another country */
export function assertSameCountry(
  location: LocationValue | null,
  currentMethod: PrayerMethod
) {
  const country = location && getMethodCountry(location.method)
  if (country && country !== getMethodCountry(currentMethod)) {
    throw new HttpError("Kawasan tidak sah.", 400)
  }
}

/**
 * Validates a location from the client and returns the masjid columns to save.
 * The timezone is always derived here, never taken from the client.
 */
export async function resolveLocation(
  location: LocationValue | null | undefined,
  current?: {
    prayerMethod: PrayerMethod
    latitude: number | null
    longitude: number | null
    kemenagCityId: string | null
    locationName: string | null
    timezone: string
  }
) {
  if (location?.method === "JAKIM") {
    const city = Number.isInteger(location.cityId)
      ? await prisma.city.findUnique({
          where: { id: location.cityId },
          select: { id: true },
        })
      : null

    if (!city) {
      throw new HttpError("Kawasan tidak sah.", 400)
    }

    return {
      prayerMethod: "JAKIM" as PrayerMethod,
      cityId: city.id,
      locationName: null,
      latitude: null,
      longitude: null,
      kemenagCityId: null,
      timezone: DEFAULT_TIMEZONE,
      country: "Malaysia",
    }
  }

  if (location?.method === "KEMENAG") {
    const { kemenagCityId } = location
    // not looked up again, so that a profile can be saved during an outage
    const unchanged =
      current?.prayerMethod === "KEMENAG" &&
      current.kemenagCityId === kemenagCityId
    const { label, timezone } = unchanged
      ? { label: current.locationName, timezone: current.timezone }
      : await getKemenagCity(kemenagCityId)

    return {
      prayerMethod: "KEMENAG" as PrayerMethod,
      cityId: null,
      locationName: label,
      latitude: null,
      longitude: null,
      kemenagCityId,
      timezone,
      country: "Indonesia",
    }
  }

  if (location?.method !== "MUHAMMADIYAH") {
    throw new HttpError("Sila pilih kawasan masjid.", 400)
  }

  const { latitude, longitude } = location
  const label = typeof location.label === "string" && location.label.trim()

  if (
    !label ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    throw new HttpError("Kawasan tidak sah.", 400)
  }

  const unchanged =
    current?.prayerMethod === "MUHAMMADIYAH" &&
    current.latitude === latitude &&
    current.longitude === longitude

  return {
    prayerMethod: "MUHAMMADIYAH" as PrayerMethod,
    cityId: null,
    locationName: label,
    latitude,
    longitude,
    kemenagCityId: null,
    timezone: unchanged
      ? current.timezone
      : await getKhgtTimezone(latitude, longitude),
    country: "Indonesia",
  }
}
