import { locationSelect, resolveLocation, toLocationValue } from "lib/location"
import { validateMasjidDetails } from "lib/masjidValidation"
import prisma from "lib/prisma"
import { handleRequest, HttpError } from "lib/requests"
import { NextRequest, NextResponse } from "next/server"
import { MasjidProfileResponse, MasjidProfileUpdateRequest } from "types/masjid"

export const dynamic = "force-dynamic"
export const revalidate = 0

export async function GET(
  req: NextRequest,
  props: { params: Promise<{ masjidId: string }> }
) {
  const params = await props.params
  return handleRequest(
    req,
    async () => {
      const data = await prisma.masjid.findFirst({
        where: {
          id: params.masjidId,
        },
        select: {
          type: true,
          name: true,
          registrationNumber: true,
          email: true,
          phone: true,
          address: true,
          ...locationSelect,
          postalCode: true,
        },
      })

      if (!data) {
        throw new Error("Masjid tidak ditemukan")
      }

      const zonesWithCities = await prisma.zone.findMany({
        select: {
          code: true,
          cities: {
            select: {
              id: true,
              name: true,
            },
          },
          state: {
            select: {
              name: true,
            },
          },
        },
        orderBy: {
          state: {
            name: "asc",
          },
        },
      })

      const res: MasjidProfileResponse = {
        type: data.type,
        name: data.name,
        registrationNumber: data.registrationNumber,
        email: data.email,
        phone: data.phone,
        address: data.address,
        city: data.city && { id: data.city.id, name: data.city.name },
        postalCode: data.postalCode,
        location: toLocationValue(data),
        timezone: data.timezone,
        prayerMethod: data.prayerMethod,
        zones: zonesWithCities.map((zone) => ({
          code: zone.code,
          stateName: zone.state.name,
          cities: zone.cities.map((city) => ({
            id: city.id,
            name: city.name,
          })),
        })),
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
    const data: MasjidProfileUpdateRequest = await req.json()

    const details = await validateMasjidDetails(data, params.masjidId)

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

    // old clients only send city.id
    const location = await resolveLocation(
      data.location === undefined && data.city?.id
        ? { method: "JAKIM", cityId: data.city.id, label: data.city.name }
        : data.location,
      current
    )

    await prisma.masjid.update({
      where: {
        id: params.masjidId,
      },
      data: { ...details, ...location },
    })

    return NextResponse.json({ success: true })
  })
}
