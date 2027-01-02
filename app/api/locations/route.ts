import { searchKemenagCities } from "lib/kemenagApi"
import { searchKhgtPlaces } from "lib/khgtApi"
import { formatCityLabel } from "lib/location"
import { METHOD_SHORT_NAMES } from "lib/prayerMethods"
import prisma from "lib/prisma"
import { handleRequest, HttpError } from "lib/requests"
import { NextRequest, NextResponse } from "next/server"
import { LocationOption, LocationsResponse } from "types/masjid"

export const dynamic = "force-dynamic"

async function searchCities(q: string): Promise<LocationOption[]> {
  // every word of the query must match the city, state or zone code
  const words = q.split(/[\s,()]+/).filter(Boolean)
  const matches = (word: string) => ({
    contains: word,
    mode: "insensitive" as const,
  })

  const cities = await prisma.city.findMany({
    where: {
      AND: words.map((word) => ({
        OR: [
          { name: matches(word) },
          { zone: { code: matches(word) } },
          { zone: { state: { name: matches(word) } } },
        ],
      })),
    },
    select: {
      id: true,
      name: true,
      zone: { select: { code: true, state: { select: { name: true } } } },
    },
    orderBy: [{ zone: { state: { name: "asc" } } }, { name: "asc" }],
  })

  return cities.map((city) => {
    const label = formatCityLabel(city)
    return {
      value: `jakim:${city.id}`,
      label,
      location: { method: "JAKIM", cityId: city.id, label },
    }
  })
}

async function searchKemenag(q: string): Promise<LocationOption[]> {
  const cities = await searchKemenagCities(q)

  return cities.map(({ id, label }) => ({
    value: `kemenag:${id}`,
    label,
    location: { method: "KEMENAG", label, kemenagCityId: id },
  }))
}

async function searchMuhammadiyah(q: string): Promise<LocationOption[]> {
  const places = await searchKhgtPlaces(q)
  const seen = new Set<string>()

  return places
    .filter((place) => {
      if (place.name.split(",").pop().trim() !== "Indonesia") return false

      const keys = [place.name, `${place.latitude},${place.longitude}`]
      const duplicate = keys.some((key) => seen.has(key))
      keys.forEach((key) => seen.add(key))
      return !duplicate
    })
    .map((place) => ({
      value: `khgt:${place.latitude},${place.longitude}`,
      label: place.name,
      location: {
        method: "MUHAMMADIYAH",
        label: place.name,
        latitude: place.latitude,
        longitude: place.longitude,
      },
    }))
}

export async function GET(req: NextRequest) {
  return handleRequest(req, async () => {
    const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 100)

    const source = req.nextUrl.searchParams.get("source")
    if (source !== null && !Object.keys(METHOD_SHORT_NAMES).includes(source)) {
      throw new HttpError("Sumber waktu solat tidak sah.", 400)
    }
    const wanted = (method: string) => source === null || source === method

    let khgtUnavailable = false
    let kemenagUnavailable = false
    const [malaysia, kemenag, muhammadiyah] = await Promise.all([
      wanted("JAKIM") ? searchCities(q) : [],
      // on its own, Kemenag's list is short enough to show before a search
      wanted("KEMENAG") && (source !== null || q.length >= 3)
        ? searchKemenag(q).catch(() => {
            kemenagUnavailable = true
            return [] as LocationOption[]
          })
        : [],
      wanted("MUHAMMADIYAH") && q.length >= 3
        ? searchMuhammadiyah(q).catch(() => {
            khgtUnavailable = true
            return [] as LocationOption[]
          })
        : [],
    ])

    const res: LocationsResponse = {
      groups: [
        { label: "Malaysia (JAKIM)", options: malaysia },
        { label: "Indonesia (Kemenag)", options: kemenag },
        { label: "Indonesia (Muhammadiyah)", options: muhammadiyah },
      ].filter((group) => group.options.length > 0),
      khgtUnavailable,
      kemenagUnavailable,
    }

    return NextResponse.json(res)
  })
}
