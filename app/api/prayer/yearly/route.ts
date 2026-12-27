import {
  getPrayerSourceByCity,
  getPrayerSourceByMasjidId,
} from "lib/prayerSource"
import { handleRequest, HttpError } from "lib/requests"
import { getYearInTimezone } from "lib/timezone"
import { NextRequest, NextResponse } from "next/server"

export const dynamic = "force-dynamic"
export const revalidate = 0

/**
 * Returns the full yearly prayer timetable for a masjid (`masjidId`), or for the
 * JAKIM zone of a Malaysian city (`city` + `countryCode=MY`).
 * Used by the browser to cache the entire year's data in localStorage,
 * enabling full offline functionality.
 */
export async function GET(req: NextRequest) {
  return handleRequest(
    req,
    async () => {
      const q = req.nextUrl.searchParams
      const masjidId = q.get("masjidId")
      const countryCode = q.get("countryCode")
      const city = q.get("city")

      if (!masjidId) {
        if (!countryCode || countryCode !== "MY") {
          throw new Error("Yearly prayer data is only supported for MY")
        }

        if (!city) {
          throw new Error("city is required")
        }
      }

      const source = masjidId
        ? await getPrayerSourceByMasjidId(masjidId)
        : await getPrayerSourceByCity(city)

      const currentYear = getYearInTimezone(source.timezone)
      const year = q.get("year") ? Number(q.get("year")) : currentYear

      if (!Number.isInteger(year) || Math.abs(year - currentYear) > 1) {
        throw new HttpError("Tahun tidak sah.", 400)
      }

      const yearlyData = await source.getYearlyData(year)
      return NextResponse.json({ ...yearlyData, method: source.method })
    },
    false
  )
}
