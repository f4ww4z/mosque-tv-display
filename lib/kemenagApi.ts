/**
 * Client for the Kemenag prayer times served by api.myquran.com (server side
 * only).
 */
import { JAKIMPrayerTimesResponse } from "types/prayer"
import { getMabimsHijriDates } from "./mabimsHijri"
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

const DEFAULT_MYQURAN_API_URL = "https://api.myquran.com/v3"
const REQUEST_TIMEOUT_MS = 10_000
// monthly schedules are limited to 15 a minute, and a year needs 12 of them
const RATE_LIMIT_WAIT_MS = 60_000
const MAX_RATE_LIMIT_WAITS = 10
const CITY_CACHE_TTL_MS = 24 * 60 * 60 * 1000
const CITY_ID_PATTERN = /^[0-9a-f]{32}$/

const PROVINCE_TIMEZONES: Record<string, string[]> = {
  "Asia/Jakarta": [
    "ACEH",
    "SUMATERA UTARA",
    "SUMATERA BARAT",
    "RIAU",
    "KEPULAUAN RIAU",
    "JAMBI",
    "BENGKULU",
    "SUMATERA SELATAN",
    "KEPULAUAN BANGKA BELITUNG",
    "LAMPUNG",
    "BANTEN",
    "JAWA BARAT",
    "DKI JAKARTA",
    "JAWA TENGAH",
    "D.I. YOGYAKARTA",
    "JAWA TIMUR",
    "KALIMANTAN BARAT",
    "KALIMANTAN TENGAH",
  ],
  "Asia/Makassar": [
    "BALI",
    "NUSA TENGGARA BARAT",
    "NUSA TENGGARA TIMUR",
    "KALIMANTAN SELATAN",
    "KALIMANTAN TIMUR",
    "KALIMANTAN UTARA",
    "GORONTALO",
    "SULAWESI SELATAN",
    "SULAWESI TENGGARA",
    "SULAWESI TENGAH",
    "SULAWESI UTARA",
    "SULAWESI BARAT",
  ],
  "Asia/Jayapura": [
    "MALUKU",
    "MALUKU UTARA",
    "PAPUA",
    "PAPUA BARAT",
    "PAPUA SELATAN",
    "PAPUA TENGAH",
    "PAPUA PEGUNUNGAN",
    "PAPUA BARAT DAYA",
  ],
}

export interface KemenagCity {
  id: string
  label: string
}

interface KemenagSchedule {
  kabko: string
  prov: string
  jadwal: Record<string, IndonesianTimes>
}

class RateLimitError extends Error {
  constructor(public waitMs: number) {
    super("myQuran rate limit reached")
  }
}

let cityCache: { at: number; cities: KemenagCity[] }

/** Returns null if the API does not know the id */
async function myQuranGet<T>(endpoint: string): Promise<T | null> {
  const baseUrl = process.env.MYQURAN_API_URL || DEFAULT_MYQURAN_API_URL
  const res = await fetch(`${baseUrl}/${endpoint}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  if (res.status === 404) return null
  if (res.status === 429) {
    const seconds = Number(res.headers.get("Retry-After"))
    throw new RateLimitError(
      seconds > 0
        ? Math.min((seconds + 1) * 1000, RATE_LIMIT_WAIT_MS)
        : RATE_LIMIT_WAIT_MS
    )
  }
  if (!res.ok) throw new Error(`myQuran responded with status ${res.status}`)

  const json = (await res.json()) as { status: boolean; data: T }
  if (!json?.status || !json.data) {
    throw new Error(`myQuran ${endpoint} was not successful`)
  }
  return json.data
}

/** "KAB. KEPULAUAN SIAU" -> "Kab. Kepulauan Siau", keeping "DKI" and "D.I." */
function toTitleCase(value: string): string {
  return value
    .toLowerCase()
    .replace(/(^|[\s.\-/(])([a-z])/g, (_, before, letter) => {
      return before + letter.toUpperCase()
    })
    .replace(/\bDki\b/g, "DKI")
}

async function getCities(): Promise<KemenagCity[]> {
  if (cityCache && Date.now() - cityCache.at < CITY_CACHE_TTL_MS) {
    return cityCache.cities
  }

  try {
    const data = await myQuranGet<{ id: string; lokasi: string }[]>(
      "sholat/kabkota/semua"
    )
    if (!data?.length) throw new Error("myQuran returned no cities")

    cityCache = {
      at: Date.now(),
      cities: data.map(({ id, lokasi }) => ({
        id,
        label: toTitleCase(lokasi),
      })),
    }
  } catch (error) {
    if (!cityCache) throw sourceDown(error)
    console.error(error) // a stale list is better than none
  }

  return cityCache.cities
}

/** Kabupaten and kota whose name has every word of the query */
export async function searchKemenagCities(q: string): Promise<KemenagCity[]> {
  const words = q
    .toLowerCase()
    .replace(/\bkabupaten\b/g, "kab.")
    .split(/[\s,()]+/)
    .filter(Boolean)
  const cities = await getCities()

  return cities.filter((city) =>
    words.every((word) => city.label.toLowerCase().includes(word))
  )
}

function assertCityId(id: string) {
  if (typeof id !== "string" || !CITY_ID_PATTERN.test(id)) {
    throw new HttpError("Kawasan tidak sah.", 400)
  }
}

/** Looks a kabupaten/kota up for its stored label and timezone */
export async function getKemenagCity(
  id: string
): Promise<{ label: string; timezone: string }> {
  assertCityId(id)

  let data: KemenagSchedule | null
  try {
    const today = new Date().toISOString().slice(0, 10)
    data = await myQuranGet<KemenagSchedule>(`sholat/jadwal/${id}/${today}`)
  } catch (error) {
    throw sourceDown(error)
  }

  if (!data) {
    throw new HttpError("Kawasan tidak sah.", 400)
  }

  const timezone = Object.keys(PROVINCE_TIMEZONES).find((zone) =>
    PROVINCE_TIMEZONES[zone].includes(data.prov)
  )
  if (!data.kabko || !timezone) {
    throw sourceDown(new Error(`Unknown myQuran province: ${data.prov}`))
  }

  return {
    label: `${toTitleCase(data.kabko)}, ${toTitleCase(data.prov)}`,
    timezone,
  }
}

/** Waits for the rate limit to reset, so the months already fetched are kept */
async function getSchedule(endpoint: string): Promise<KemenagSchedule | null> {
  for (let waits = 0; ; waits++) {
    try {
      return await myQuranGet<KemenagSchedule>(endpoint)
    } catch (error) {
      if (!(error instanceof RateLimitError) || waits >= MAX_RATE_LIMIT_WAITS) {
        throw error
      }
      await new Promise((resolve) => setTimeout(resolve, error.waitMs))
    }
  }
}

/** Fetches the given dates of one month (or one day) and checks all came back */
async function fetchRows(
  id: string,
  period: string,
  dates: string[]
): Promise<[string, IndonesianTimes][]> {
  const data = await getSchedule(`sholat/jadwal/${id}/${period}`)

  return dates.map((date) => {
    const times = data?.jadwal?.[date]
    if (!times) throw new Error(`Incomplete myQuran schedule for ${period}`)
    return [date, times]
  })
}

async function fetchYear(
  id: string,
  year: number
): Promise<JAKIMPrayerTimesResponse> {
  const requests: [string, string[]][] = Array.from({ length: 12 }, (_, i) => {
    const month = `${year}-${String(i + 1).padStart(2, "0")}`
    return [month, monthDates(month)]
  })
  // so that "tomorrow" on 31 December is exact
  const newYear = `${year + 1}-01-01`
  requests.push([newYear, [newYear]])

  const results = await mapLimited(requests, ([period, dates]) =>
    fetchRows(id, period, dates)
  )
  const hijri = getMabimsHijriDates(`${year}-01-01`, newYear)

  return toYearlyResponse(
    results
      .flat()
      .map(([date, times]) => toPrayerEntry(date, hijri.get(date), times)),
    id
  )
}

/**
 * Returns a full year of Kemenag prayer times (plus 1 January of the next year)
 * in the same shape as the JAKIM data. Cached on disk.
 */
export async function getYearlyKemenagData(
  id: string,
  year: number
): Promise<JAKIMPrayerTimesResponse> {
  assertCityId(id)

  return getCachedYear(`prayer_times_kemenag_${year}_${id}.json`, () =>
    fetchYear(id, year)
  )
}
