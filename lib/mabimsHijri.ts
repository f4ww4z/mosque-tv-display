/**
 * Hijri dates by the MABIMS criteria that Kemenag uses (server side only). The
 * sidang isbat can still decide differently.
 */
import {
  AngleFromSun,
  Body,
  Equator,
  Horizon,
  KM_PER_AU,
  Observer,
  SearchMoonPhase,
  SearchRiseSet,
} from "astronomy-engine"

const DAY_MS = 86_400_000
const HOUR_MS = 3_600_000
const WIB_OFFSET_MS = 7 * HOUR_MS
const SYNODIC_MONTH_MS = 29.530588853 * DAY_MS
const MOON_RADIUS_KM = 1737.4
const MIN_ALTITUDE = 3
const MIN_ELONGATION = 6.4

// the conjunction before 1 Muharram 1444 (30 July 2022)
const ANCHOR_HIJRI_YEAR = 1444
const ANCHOR_CONJUNCTION = Date.UTC(2022, 6, 28, 18)

// the corners of Indonesia, where the crescent is most likely to qualify
const SITES = [
  [5.9, 95.2],
  [-3.3, 100],
  [-7.03, 106.5],
  [-10.9, 122.8],
  [-8.5, 140.4],
].map(([latitude, longitude]) => new Observer(latitude, longitude, 0))

const monthStarts = new Map<number, number>()

function isCrescentVisible(site: Observer, day: number, conjunction: Date) {
  // from noon WIB, so that this is the evening of the conjunction date
  const sunset = SearchRiseSet(
    Body.Sun,
    site,
    -1,
    new Date(day + 5 * HOUR_MS),
    1
  ).date
  if (sunset <= conjunction) return false

  const moon = Equator(Body.Moon, sunset, site, true, true)
  const semiDiameter =
    (Math.asin(MOON_RADIUS_KM / (moon.dist * KM_PER_AU)) * 180) / Math.PI
  const altitude = Horizon(sunset, site, moon.ra, moon.dec).altitude

  return (
    altitude + semiDiameter >= MIN_ALTITUDE &&
    AngleFromSun(Body.Moon, sunset) >= MIN_ELONGATION
  )
}

/**
 * First day (UTC midnight) of the month that is `index` lunations after
 * Muharram 1444.
 */
function monthStart(index: number): number {
  let start = monthStarts.get(index)
  if (start === undefined) {
    // the mean estimate is within days of the true conjunction
    const conjunction = SearchMoonPhase(
      0,
      new Date(ANCHOR_CONJUNCTION + index * SYNODIC_MONTH_MS - 10 * DAY_MS),
      20
    ).date
    const day =
      Math.floor((conjunction.getTime() + WIB_OFFSET_MS) / DAY_MS) * DAY_MS
    const visible = SITES.some((site) =>
      isCrescentVisible(site, day, conjunction)
    )
    start = day + (visible ? 1 : 2) * DAY_MS
    monthStarts.set(index, start)
  }
  return start
}

function formatHijri(index: number, day: number): string {
  const year = ANCHOR_HIJRI_YEAR + Math.floor(index / 12)
  const month = (((index % 12) + 12) % 12) + 1
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
}

/**
 * The hijri date ("YYYY-MM-DD") of every Gregorian date from `firstDate` to
 * `lastDate` ("YYYY-MM-DD", inclusive).
 */
export function getMabimsHijriDates(
  firstDate: string,
  lastDate: string
): Map<string, string> {
  const first = Date.parse(`${firstDate}T00:00:00Z`)
  const last = Date.parse(`${lastDate}T00:00:00Z`)
  // one month early, which is certain to start on or before the first date
  let index = Math.floor((first - ANCHOR_CONJUNCTION) / SYNODIC_MONTH_MS) - 1

  const dates = new Map<string, string>()
  for (let time = first; time <= last; time += DAY_MS) {
    while (monthStart(index + 1) <= time) index++

    const day = (time - monthStart(index)) / DAY_MS + 1
    dates.set(
      new Date(time).toISOString().slice(0, 10),
      formatHijri(index, day)
    )
  }
  return dates
}
