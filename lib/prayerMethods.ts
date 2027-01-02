/** Prayer time sources by country. Safe to import from client code. */
import type { PrayerMethod } from "@prisma/client"

export const PRAYER_METHODS_BY_COUNTRY: Record<string, PrayerMethod[]> = {
  Malaysia: ["JAKIM"],
  Indonesia: ["KEMENAG", "MUHAMMADIYAH"],
}

export const METHOD_DISPLAY_NAMES: Record<PrayerMethod, string> = {
  JAKIM: "JAKIM",
  KEMENAG: "Kementerian Agama RI",
  MUHAMMADIYAH: "Muhammadiyah",
}

export const METHOD_SHORT_NAMES: Record<PrayerMethod, string> = {
  JAKIM: "JAKIM",
  MUHAMMADIYAH: "Muhammadiyah",
  KEMENAG: "Kemenag",
}

export function getMethodCountry(method: PrayerMethod): string | undefined {
  return Object.keys(PRAYER_METHODS_BY_COUNTRY).find((country) =>
    PRAYER_METHODS_BY_COUNTRY[country].includes(method)
  )
}
