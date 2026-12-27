/**
 * Client for the Muhammadiyah KHGT prayer time API (server side only).
 */
import * as path from "path"
import { JAKIMPrayerTimeResponse, JAKIMPrayerTimesResponse } from "types/prayer"
import { readJsonCache, writeJsonCache } from "./jsonFileCache"
import { HttpError } from "./requests"
import { HIJRI_MONTHS_ID } from "./string"

const DEFAULT_KHGT_API_URL = "https://api-khgt.muhammadiyah.or.id/api/sholat"
const REQUEST_TIMEOUT_MS = 10_000
const MAX_CONCURRENT_REQUESTS = 3
const SEARCH_CACHE_TTL_MS = 60 * 60 * 1000
const SEARCH_CACHE_MAX_ENTRIES = 200

const TIMEZONES: Record<number, string> = {
  7: "Asia/Jakarta",
  8: "Asia/Makassar",
  9: "Asia/Jayapura",
}

export interface KhgtPlace {
  name: string
  latitude: number
  longitude: number
}

interface KhgtScheduleRow {
  date: string // YYYY-MM-DD
  hijri: string // "24 Syaban 1448 H"
  imsak: string
  subuh: string
  terbit: string
  dhuha: string
  dzuhur: string
  ashar: string
  maghrib: string
  isya: string
}

interface KhgtSchedule {
  timezone: number
  schedules: KhgtScheduleRow[]
}

const searchCache = new Map<string, { at: number; places: KhgtPlace[] }>()
const pendingYears = new Map<string, Promise<JAKIMPrayerTimesResponse>>()

function sourceDown(error: unknown): HttpError {
  console.error(error)
  return new HttpError("PRAYER_SOURCE_DOWN", 503)
}

async function khgtPost<T>(endpoint: string, body: object): Promise<T> {
  const baseUrl = process.env.KHGT_API_URL || DEFAULT_KHGT_API_URL
  const res = await fetch(`${baseUrl}/${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  if (!res.ok) throw new Error(`KHGT responded with status ${res.status}`)

  const json = (await res.json()) as { success: boolean; data: T }
  if (!json?.success || !json.data) {
    throw new Error(`KHGT ${endpoint} was not successful`)
  }
  return json.data
}

/**
 * Global place search. Matches whole words only.
 */
export async function searchKhgtPlaces(q: string): Promise<KhgtPlace[]> {
  const key = q.toLowerCase()
  const cached = searchCache.get(key)
  if (cached && Date.now() - cached.at < SEARCH_CACHE_TTL_MS) {
    return cached.places
  }

  try {
    const data = await khgtPost<{ name: string; lat: string; lng: string }[]>(
      "search",
      { q }
    )
    const places = data
      .map((p) => ({
        name: p.name,
        latitude: parseFloat(p.lat),
        longitude: parseFloat(p.lng),
      }))
      .filter(
        (p) =>
          p.name && Number.isFinite(p.latitude) && Number.isFinite(p.longitude)
      )

    if (searchCache.size >= SEARCH_CACHE_MAX_ENTRIES) {
      searchCache.delete(searchCache.keys().next().value)
    }
    searchCache.set(key, { at: Date.now(), places })

    return places
  } catch (error) {
    throw sourceDown(error)
  }
}

/**
 * Checks the coordinates against the schedule API and returns their timezone.
 */
export async function getKhgtTimezone(
  latitude: number,
  longitude: number
): Promise<string> {
  let data: KhgtSchedule
  try {
    data = await khgtPost<KhgtSchedule>("schedule", {
      lat: latitude,
      lng: longitude,
      date: new Date().toISOString().slice(0, 10),
      mode: "daily",
    })
    if (!data.schedules?.length) {
      throw new Error("KHGT returned an empty schedule")
    }
  } catch (error) {
    throw sourceDown(error)
  }

  const timezone = TIMEZONES[data.timezone]
  if (!timezone) {
    throw new HttpError("Lokasi mestilah berada di Indonesia.", 400)
  }
  return timezone
}

function toHijriIso(hijri: string): string {
  const match = hijri?.trim().match(/^(\d{1,2})\s+(.+?)\s+(\d{4})(\s*H)?$/)
  if (!match) throw new Error(`Unrecognised KHGT hijri date: ${hijri}`)

  const month = HIJRI_MONTHS_ID.indexOf(match[2]) + 1
  if (!month) throw new Error(`Unknown KHGT hijri month: ${match[2]}`)

  return `${match[3]}-${String(month).padStart(2, "0")}-${match[1].padStart(2, "0")}`
}

function toTime(value: string): string {
  if (!/^\d{2}:\d{2}$/.test(value ?? "")) {
    throw new Error(`Invalid KHGT time: ${value}`)
  }
  return `${value}:00`
}

function toPrayerEntry(row: KhgtScheduleRow): JAKIMPrayerTimeResponse {
  const date = new Date(`${row.date}T00:00:00Z`)
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(
      date
    )

  return {
    date: `${row.date.slice(8, 10)}-${part({ month: "short" })}-${row.date.slice(0, 4)}`,
    day: part({ weekday: "long" }),
    hijri: toHijriIso(row.hijri),
    imsak: toTime(row.imsak),
    fajr: toTime(row.subuh),
    syuruk: toTime(row.terbit),
    dhuha: toTime(row.dhuha),
    dhuhr: toTime(row.dzuhur),
    asr: toTime(row.ashar),
    maghrib: toTime(row.maghrib),
    isha: toTime(row.isya),
  }
}

/**
 * Fetches one month (or one day) and checks that exactly the expected dates
 * came back: an unknown mode silently returns a single day.
 */
async function fetchRows(
  lat: number,
  lng: number,
  date: string,
  mode: "monthly_masehi" | "daily"
): Promise<KhgtScheduleRow[]> {
  const data = await khgtPost<KhgtSchedule>("schedule", {
    lat,
    lng,
    date,
    mode,
  })

  const [year, month] = date.split("-").map(Number)
  const expected =
    mode === "daily"
      ? [date]
      : Array.from(
          { length: new Date(Date.UTC(year, month, 0)).getUTCDate() },
          (_, i) => `${date.slice(0, 8)}${String(i + 1).padStart(2, "0")}`
        )

  const rows = data.schedules ?? []
  if (
    rows.length !== expected.length ||
    rows.some((row, i) => row.date !== expected[i])
  ) {
    throw new Error(`Incomplete KHGT schedule for ${date} (${mode})`)
  }
  return rows
}

async function fetchYear(
  lat: number,
  lng: number,
  year: number
): Promise<JAKIMPrayerTimesResponse> {
  const requests: [string, "monthly_masehi" | "daily"][] = Array.from(
    { length: 12 },
    (_, i) => [`${year}-${String(i + 1).padStart(2, "0")}-01`, "monthly_masehi"]
  )
  // so that "tomorrow" on 31 December is exact
  requests.push([`${year + 1}-01-01`, "daily"])

  const results: KhgtScheduleRow[][] = []
  let next = 0
  let failed = false
  const worker = async () => {
    while (!failed && next < requests.length) {
      const i = next++
      try {
        results[i] = await fetchRows(lat, lng, ...requests[i])
      } catch (error) {
        failed = true // stop the other workers from sending more requests
        throw error
      }
    }
  }
  await Promise.all(Array.from({ length: MAX_CONCURRENT_REQUESTS }, worker))

  return {
    prayerTime: results.flat().map(toPrayerEntry),
    status: "OK!",
    serverTime: new Date().toISOString(),
    periodType: "year",
    lang: "id",
    zone: `${lat},${lng}`,
    bearing: "",
  }
}

/**
 * Returns a full year of KHGT prayer times (plus 1 January of the next year) in
 * the same shape as the JAKIM data. Cached on disk.
 */
export async function getYearlyKhgtData(
  lat: number,
  lng: number,
  year: number
): Promise<JAKIMPrayerTimesResponse> {
  const cacheFilePath = path.join(
    process.env.ROOT_FILES_PATH,
    `prayer_times_khgt_${year}_${lat}_${lng}.json`
  )

  const cached = readJsonCache<JAKIMPrayerTimesResponse>(cacheFilePath)
  if (cached) return cached

  let pending = pendingYears.get(cacheFilePath)
  if (!pending) {
    pending = fetchYear(lat, lng, year)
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
