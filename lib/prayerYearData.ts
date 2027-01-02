/**
 * What the Indonesian prayer time clients share (server side only).
 */
import * as path from "path"
import { JAKIMPrayerTimeResponse, JAKIMPrayerTimesResponse } from "types/prayer"
import { readJsonCache, writeJsonCache } from "./jsonFileCache"
import { HttpError } from "./requests"

const MAX_CONCURRENT_REQUESTS = 3

export interface IndonesianTimes {
  imsak: string // "HH:mm", as are the others
  subuh: string
  terbit: string
  dhuha: string
  dzuhur: string
  ashar: string
  maghrib: string
  isya: string
}

const pendingYears = new Map<string, Promise<JAKIMPrayerTimesResponse>>()

export function sourceDown(error: unknown): HttpError {
  console.error(error)
  return new HttpError("PRAYER_SOURCE_DOWN", 503)
}

/** All the "YYYY-MM-DD" dates of a month given as "YYYY-MM" */
export function monthDates(month: string): string[] {
  const [y, m] = month.split("-").map(Number)
  return Array.from(
    { length: new Date(Date.UTC(y, m, 0)).getUTCDate() },
    (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`
  )
}

function toTime(value: string): string {
  if (!/^\d{2}:\d{2}$/.test(value ?? "")) {
    throw new Error(`Invalid prayer time: ${value}`)
  }
  return `${value}:00`
}

/** Normalises one day to the JAKIM shape; both dates are "YYYY-MM-DD" */
export function toPrayerEntry(
  isoDate: string,
  hijri: string,
  times: IndonesianTimes
): JAKIMPrayerTimeResponse {
  const date = new Date(`${isoDate}T00:00:00Z`)
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(
      date
    )

  return {
    date: `${isoDate.slice(8, 10)}-${part({ month: "short" })}-${isoDate.slice(0, 4)}`,
    day: part({ weekday: "long" }),
    hijri,
    imsak: toTime(times.imsak),
    fajr: toTime(times.subuh),
    syuruk: toTime(times.terbit),
    dhuha: toTime(times.dhuha),
    dhuhr: toTime(times.dzuhur),
    asr: toTime(times.ashar),
    maghrib: toTime(times.maghrib),
    isha: toTime(times.isya),
  }
}

export function toYearlyResponse(
  prayerTime: JAKIMPrayerTimeResponse[],
  zone: string
): JAKIMPrayerTimesResponse {
  return {
    prayerTime,
    status: "OK!",
    serverTime: new Date().toISOString(),
    periodType: "year",
    lang: "id",
    zone,
    bearing: "",
  }
}

/**
 * Runs the request for every item, a few at a time, and returns the results in
 * order.
 */
export async function mapLimited<T, R>(
  items: T[],
  request: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = []
  let next = 0
  let failed = false
  const worker = async () => {
    while (!failed && next < items.length) {
      const i = next++
      try {
        results[i] = await request(items[i])
      } catch (error) {
        failed = true // stop the other workers from sending more requests
        throw error
      }
    }
  }
  await Promise.all(Array.from({ length: MAX_CONCURRENT_REQUESTS }, worker))
  return results
}

/**
 * Reads a yearly timetable from the disk cache, or fetches and caches it.
 * Concurrent requests for the same file share one fetch.
 */
export async function getCachedYear(
  fileName: string,
  fetchYear: () => Promise<JAKIMPrayerTimesResponse>
): Promise<JAKIMPrayerTimesResponse> {
  const cacheFilePath = path.join(process.env.ROOT_FILES_PATH, fileName)

  const cached = readJsonCache<JAKIMPrayerTimesResponse>(cacheFilePath)
  if (cached) return cached

  let pending = pendingYears.get(cacheFilePath)
  if (!pending) {
    pending = fetchYear()
      .then((data) => {
        writeJsonCache(cacheFilePath, data)
        return data
      })
      .catch((error) => {
        throw sourceDown(error)
      })
      .finally(() => pendingYears.delete(cacheFilePath))
    pendingYears.set(cacheFilePath, pending)
  }

  return pending
}
