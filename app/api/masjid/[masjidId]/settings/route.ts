import {
  assertSameCountry,
  locationSelect,
  resolveLocation,
  toLocationKey,
  toLocationValue,
} from "lib/location"
import { getMethodCountry } from "lib/prayerMethods"
import prisma from "lib/prisma"
import { handleRequest, HttpError } from "lib/requests"
import { NextRequest, NextResponse } from "next/server"
import {
  MasjidSettingsResponse,
  MasjidSettingsUpdateRequest,
} from "types/masjid"

export const dynamic = "force-dynamic"
export const revalidate = 0

const PATCHABLE_FIELDS: (keyof MasjidSettingsUpdateRequest)[] = [
  "language",
  "clockHourFormat",
  "timeUntilIqamah",
  "timeUntilIqamahFajr",
  "timeUntilIqamahDhuhr",
  "timeUntilIqamahAsr",
  "timeUntilIqamahMaghrib",
  "timeUntilIqamahIsha",
  "notifyPrayerTimeSound",
  "timeUntilPrayerEnds",
  "timeBetweenSlideshows",
  "minutesBeforeAzanCountdown",
  "azanAnnouncementDuration",
  "newsTexts",
  "theme",
  "zoomLevel",
]

export async function GET(
  req: NextRequest,
  props: { params: Promise<{ masjidId: string }> }
) {
  const params = await props.params
  return handleRequest(
    req,
    async () => {
      const masjid = await prisma.masjid.findFirst({
        where: {
          id: params.masjidId,
        },
        select: {
          type: true,
          name: true,
          country: true,
          ...locationSelect,
          settings: {
            select: {
              language: true,
              clockHourFormat: true,
              timeUntilIqamah: true,
              timeUntilIqamahFajr: true,
              timeUntilIqamahDhuhr: true,
              timeUntilIqamahAsr: true,
              timeUntilIqamahMaghrib: true,
              timeUntilIqamahIsha: true,
              notifyPrayerTimeSound: true,
              timeUntilPrayerEnds: true,
              timeBetweenSlideshows: true,
              minutesBeforeAzanCountdown: true,
              azanAnnouncementDuration: true,
              newsTexts: true,
              theme: true,
              zoomLevel: true,
              logoFilename: true,
              worldClocks: {
                select: {
                  city: true,
                  timezone: true,
                },
              },
            },
          },
        },
      })

      if (!masjid) {
        throw new Error("Masjid tidak ditemukan")
      }

      const res: MasjidSettingsResponse = {
        type: masjid.type,
        name: masjid.name,
        city: masjid.city?.name ?? masjid.locationName,
        countryCode: masjid.country === "Malaysia" ? "MY" : "ID", // 'MY' or 'ID'
        country: getMethodCountry(masjid.prayerMethod),
        location: toLocationValue(masjid),
        timezone: masjid.timezone,
        prayerMethod: masjid.prayerMethod,
        locationKey: toLocationKey(masjid),
        settings: masjid.settings,
      }

      return NextResponse.json(res)
    },
    false
  )
}

export async function PUT(
  req: NextRequest,
  props: { params: Promise<{ masjidId: string }> }
) {
  const params = await props.params
  return handleRequest(req, async () => {
    const data: MasjidSettingsUpdateRequest = await req.json()

    const current = await prisma.masjid.findUnique({
      where: { id: params.masjidId },
      select: {
        prayerMethod: true,
        latitude: true,
        longitude: true,
        kemenagCityId: true,
        locationName: true,
        timezone: true,
      },
    })

    if (!current) {
      throw new HttpError("Masjid tidak ditemukan", 404)
    }

    // old clients send no location
    let location: Awaited<ReturnType<typeof resolveLocation>> | undefined
    if (data.location !== undefined) {
      assertSameCountry(data.location, current.prayerMethod)
      location = await resolveLocation(data.location, current)
    }

    // one nested write, so both are saved or neither
    await prisma.masjid.update({
      where: {
        id: params.masjidId,
      },
      data: {
        ...location,
        settings: {
          update: {
            language: data.language,
            clockHourFormat: data.clockHourFormat,
            timeUntilIqamah: data.timeUntilIqamah,
            timeUntilIqamahFajr: data.timeUntilIqamahFajr,
            timeUntilIqamahDhuhr: data.timeUntilIqamahDhuhr,
            timeUntilIqamahAsr: data.timeUntilIqamahAsr,
            timeUntilIqamahMaghrib: data.timeUntilIqamahMaghrib,
            timeUntilIqamahIsha: data.timeUntilIqamahIsha,
            notifyPrayerTimeSound: data.notifyPrayerTimeSound,
            timeUntilPrayerEnds: data.timeUntilPrayerEnds,
            timeBetweenSlideshows: data.timeBetweenSlideshows,
            minutesBeforeAzanCountdown: data.minutesBeforeAzanCountdown,
            azanAnnouncementDuration: data.azanAnnouncementDuration,
            newsTexts: data.newsTexts,
            theme: data.theme,
            zoomLevel: data.zoomLevel,
          },
        },
      },
    })

    return NextResponse.json({ success: true })
  })
}

export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ masjidId: string }> }
) {
  const params = await props.params
  return handleRequest(req, async () => {
    const data: Partial<MasjidSettingsUpdateRequest> = await req.json()

    // Other fields (logo, world clocks) have their own upload routes
    const updateData = Object.fromEntries(
      PATCHABLE_FIELDS.filter((key) => data?.[key] !== undefined).map((key) => [
        key,
        data[key],
      ])
    )

    await prisma.masjidSettings.update({
      where: {
        masjidId: params.masjidId,
      },
      data: updateData,
    })

    return NextResponse.json({ success: true })
  })
}
