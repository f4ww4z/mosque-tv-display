import { JAKIMPrayerTimeResponse, JAKIMPrayerTimesResponse } from "types/prayer"

const MALAY_MONTHS: Record<string, string> = {
  Mac: "Mar",
  Mei: "May",
  Ogos: "Aug",
  Okt: "Oct",
  Dis: "Dec",
}

const DATE_PATTERN =
  /^\d{2}-(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)-\d{4}$/
const HIJRI_PATTERN = /^\d{4}-\d{1,2}-\d{1,2}$/
const TIME_PATTERN = /^\d{2}:\d{2}/
const TIME_FIELDS = [
  "imsak",
  "fajr",
  "syuruk",
  "dhuhr",
  "asr",
  "maghrib",
  "isha",
] as const

function isValidEntry(entry: JAKIMPrayerTimeResponse): boolean {
  return (
    DATE_PATTERN.test(entry.date) &&
    HIJRI_PATTERN.test(entry.hijri) &&
    TIME_FIELDS.every((field) => TIME_PATTERN.test(entry[field]))
  )
}

/**
 * Makes a yearly timetable safe to use: JAKIM sometimes returns Malay month
 * names ("27-Dis-2026") while date lookups expect English ones, and malformed
 * rows would crash an unattended TV. Safe in both browser and server.
 */
export function cleanYearlyData(
  data: JAKIMPrayerTimesResponse
): JAKIMPrayerTimesResponse {
  const rows = Array.isArray(data?.prayerTime) ? data.prayerTime : []

  return {
    ...data,
    prayerTime: rows
      .map((entry) => ({
        ...entry,
        date: String(entry?.date).replace(
          /-([A-Za-z]+)-/,
          (_, month) => `-${MALAY_MONTHS[month] ?? month}-`
        ),
      }))
      .filter(isValidEntry),
  }
}

/** Whether cleaned data has every day of the given year. */
export function isCompleteYear(
  data: JAKIMPrayerTimesResponse,
  year: number
): boolean {
  const daysInYear =
    new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1 ? 366 : 365
  const days = new Set(
    data.prayerTime
      .filter((entry) => entry.date.endsWith(`-${year}`))
      .map((entry) => entry.date)
  )
  return days.size === daysInYear
}
