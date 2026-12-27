import * as fs from "fs"
import * as path from "path"
import { readJsonCache, writeJsonCache } from "./jsonFileCache"
import { DEFAULT_TIMEZONE, getYearInTimezone } from "./timezone"
import { HttpError } from "./requests"
import { cleanYearlyData, isCompleteYear } from "./yearlyData"
import { JAKIMPrayerTimesResponse } from "types/prayer"

/**
 * Returns the full yearly JAKIM prayer timetable for the given zone.
 * Reads from a server-side file cache first; fetches from JAKIM API if missing.
 * Throws HttpError 503 if JAKIM is unreachable and no cache file exists, or if
 * JAKIM does not return data for the requested year.
 */
export async function getYearlyJakimData(
  zone: string,
  year: number = getYearInTimezone(DEFAULT_TIMEZONE)
): Promise<JAKIMPrayerTimesResponse> {
  const cacheFilePath = getYearlyCacheFilePath(zone, year)

  const cached = readJsonCache<JAKIMPrayerTimesResponse>(cacheFilePath)
  const cachedData = cached && cleanYearlyData(cached)
  if (cachedData && isCompleteYear(cachedData, year)) {
    return cachedData
  }

  // No complete cache file — fetch from JAKIM API
  const url = new URL(process.env.JAKIM_API_URL)
  url.searchParams.set("r", "esolatApi/takwimsolat")
  url.searchParams.set("period", "year")
  url.searchParams.set("zone", zone)

  try {
    const res = await fetch(url.toString(), {
      method: "GET",
      cache: "no-store",
    })
    if (!res.ok) throw new Error(`JAKIM responded with status ${res.status}`)

    const jakimData = cleanYearlyData(
      (await res.json()) as JAKIMPrayerTimesResponse
    )
    if (!jakimData.prayerTime.length) {
      throw new Error("JAKIM returned empty prayer time data")
    }
    if (!isForYear(jakimData, year)) {
      throw new Error(`JAKIM did not return data for ${year}`)
    }

    // Partial data is better than none, but must not be kept for the whole year
    if (isCompleteYear(jakimData, year)) {
      writeJsonCache(cacheFilePath, jakimData)
    } else {
      console.warn(`JAKIM data for ${zone} ${year} is incomplete, not cached`)
    }

    return jakimData
  } catch (error) {
    console.error(error)
    if (cachedData && isForYear(cachedData, year)) return cachedData
    throw new HttpError("JAKIM_DOWN", 503)
  }
}

function isForYear(data: JAKIMPrayerTimesResponse, year: number): boolean {
  return (
    !!data?.prayerTime?.length &&
    data.prayerTime.every((p) => p.date?.endsWith(`-${year}`))
  )
}

export function invalidateYearlyCache(zone: string, year: number): void {
  const cacheFilePath = getYearlyCacheFilePath(zone, year)
  if (fs.existsSync(cacheFilePath)) {
    fs.unlinkSync(cacheFilePath)
  }
}

function getYearlyCacheFilePath(zone: string, year: number): string {
  return path.join(
    process.env.ROOT_FILES_PATH,
    `prayer_times_${year}_${zone}.json`
  )
}
