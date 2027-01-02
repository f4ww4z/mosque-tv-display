/**
 * Client for the Muhammadiyah KHGT prayer time API (server side only).
 */
import { JAKIMPrayerTimesResponse } from "types/prayer"
import {
  getCachedYear,
  IndonesianTimes,
  mapLimited,
  monthDates,
  sourceDown,
  toPrayerEntry,
  toYearlyResponse,
} from "./prayerYearData"
import { HttpError } from "./requests"
import { HIJRI_MONTHS_ID } from "./string"

const DEFAULT_KHGT_API_URL = "https://api-khgt.muhammadiyah.or.id/api/sholat"
const REQUEST_TIMEOUT_MS = 10_000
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

interface KhgtScheduleRow extends IndonesianTimes {
  date: string // YYYY-MM-DD
  hijri: string // "24 Syaban 1448 H"
}

interface KhgtSchedule {
  timezone: number
  schedules: KhgtScheduleRow[]
}

const searchCache = new Map<string, { at: number; places: KhgtPlace[] }>()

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

  const expected = mode === "daily" ? [date] : monthDates(date.slice(0, 7))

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

  const results = await mapLimited(requests, (request) =>
    fetchRows(lat, lng, ...request)
  )

  return toYearlyResponse(
    results
      .flat()
      .map((row) => toPrayerEntry(row.date, toHijriIso(row.hijri), row)),
    `${lat},${lng}`
  )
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
  return getCachedYear(`prayer_times_khgt_${year}_${lat}_${lng}.json`, () =>
    fetchYear(lat, lng, year)
  )
}
