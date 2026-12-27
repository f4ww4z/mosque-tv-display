import {
  getPrayerSourceByCity,
  getPrayerSourceByMasjidId,
} from "lib/prayerSource"
import { handleRequest, HttpError } from "lib/requests"
import { getPrayerTimeFromYearlyData } from "lib/prayerUtils"
import { getYearInTimezone } from "lib/timezone"
import { NextRequest, NextResponse } from "next/server"

export const dynamic = "force-dynamic"
export const revalidate = 0

export async function GET(req: NextRequest) {
  return handleRequest(
    req,
    async () => {
      const q = req.nextUrl.searchParams
      const masjidId = q.get("masjidId")
      const countryCode = q.get("countryCode")
      const city = q.get("city")

      if (!masjidId) {
        if (!countryCode) throw new Error("countryCode is required")
        if (!city) throw new Error("city is required")
      }

      const source = masjidId
        ? await getPrayerSourceByMasjidId(masjidId)
        : await getPrayerSourceByCity(city)

      const today = new Date()
      const year = getYearInTimezone(source.timezone, today)
      const yearlyData = await source.getYearlyData(year)
      const prayerTime = getPrayerTimeFromYearlyData(yearlyData, today, {
        timezone: source.timezone,
        method: source.method,
      })

      if (!prayerTime) {
        source.invalidate(year)
        throw new HttpError(
          source.method === "JAKIM" ? "JAKIM_DOWN" : "PRAYER_SOURCE_DOWN",
          503
        )
      }

      return NextResponse.json(prayerTime)
    },
    false
  )
}
