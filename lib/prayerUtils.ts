import "moment/locale/id"
import "moment/locale/ms" // imported last so the global locale stays "ms"
import moment from "moment-timezone"
import { getHijriMonthName, incrementHijriDate, parseHijriDate } from "./string"
import {
  JAKIMPrayerTimesResponse,
  PrayerLang,
  PrayerTimeResponse,
} from "types/prayer"
import type { PrayerMethod } from "@prisma/client"

export interface PrayerTimeOptions {
  lang?: string // "ms" | "en" | "id"; anything else falls back to "ms"
  timezone?: string // IANA name; defaults to the runtime's timezone
  method?: PrayerMethod // defaults to yearlyData.method, then "JAKIM"
}

const METHOD_NAMES: Record<PrayerMethod, string> = {
  JAKIM: "Jabatan Kemajuan Islam Malaysia (JAKIM)",
  MUHAMMADIYAH: "Muhammadiyah (KHGT)",
  KEMENAG: "Kementerian Agama RI (Kemenag)",
}

export const METHOD_SHORT_NAMES: Record<PrayerMethod, string> = {
  JAKIM: "JAKIM",
  MUHAMMADIYAH: "Muhammadiyah",
  KEMENAG: "Kemenag",
}

/**
 * Formats a raw hijri string "YYYY-MM-DD" into display format "DD MonthName YYYYH"
 */
export function formatHijriEntry(
  hijriRaw: string,
  lang: PrayerLang = "ms"
): string {
  const [year, month, day] = hijriRaw.split("-")
  return `${day} ${getHijriMonthName(Number(month), lang)} ${year}H`
}

/**
 * Guesses the day after the given raw hijri date, for when the dataset has no
 * entry for tomorrow.
 */
function guessNextHijri(hijriRaw: string, lang: PrayerLang): string {
  const next = incrementHijriDate(formatHijriEntry(hijriRaw))
  const parsed = parseHijriDate(next)
  if (!parsed || lang === "ms") return next
  return `${parsed.day} ${getHijriMonthName(parsed.monthNumber, lang)} ${parsed.year}H`
}

/**
 * Computes a PrayerTimeResponse for the given date from a full yearly dataset.
 * Returns null if the date is not found in the dataset (e.g. year boundary).
 * Safe to call in both browser and server environments.
 */
export function getPrayerTimeFromYearlyData(
  yearlyData: JAKIMPrayerTimesResponse,
  date: Date,
  options: PrayerTimeOptions = {}
): PrayerTimeResponse | null {
  moment.locale("en")

  const lang: PrayerLang =
    options.lang === "en" || options.lang === "id" ? options.lang : "ms"
  const method = options.method ?? yearlyData.method ?? "JAKIM"

  const today = options.timezone
    ? moment(date).tz(options.timezone)
    : moment(date)
  const todayFormatted = today.format("DD-MMM-YYYY")
  const tomorrowFormatted = today.clone().add(1, "day").format("DD-MMM-YYYY")

  const todayEntry = yearlyData.prayerTime.find(
    (p) => p.date === todayFormatted
  )
  if (!todayEntry) return null

  const tomorrowEntry = yearlyData.prayerTime.find(
    (p) => p.date === tomorrowFormatted
  )

  const hijri = formatHijriEntry(todayEntry.hijri, lang)
  const hijriTomorrow = tomorrowEntry
    ? formatHijriEntry(tomorrowEntry.hijri, lang)
    : guessNextHijri(todayEntry.hijri, lang)

  const dateFormatted = moment(todayEntry.date, "DD-MMM-YYYY", "en")
    .locale(lang)
    .format(lang === "id" ? "dddd, D MMMM yyyy" : "dddd, Do MMMM yyyy")

  return {
    hijri,
    hijriTomorrow,
    date: dateFormatted,
    method: METHOD_NAMES[method],
    imsak: todayEntry.imsak.substring(0, 5),
    fajr: todayEntry.fajr.substring(0, 5),
    syuruk: todayEntry.syuruk.substring(0, 5),
    dhuhr: todayEntry.dhuhr.substring(0, 5),
    asr: todayEntry.asr.substring(0, 5),
    maghrib: todayEntry.maghrib.substring(0, 5),
    isha: todayEntry.isha.substring(0, 5),
  }
}
