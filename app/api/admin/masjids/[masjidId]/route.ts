import fs from "fs"
import { adminMasjidSelect, toAdminMasjidResponse } from "lib/adminMasjids"
import { resolveLocation } from "lib/location"
import { validateMasjidDetails } from "lib/masjidValidation"
import prisma from "lib/prisma"
import { handleRequest, HttpError } from "lib/requests"
import { NextRequest, NextResponse } from "next/server"
import path from "path"
import { AdminMasjidRequest } from "types/masjid"

export const dynamic = "force-dynamic"

type Context = { params: Promise<{ masjidId: string }> }

async function findMasjid(id: string) {
  const masjid = await prisma.masjid.findUnique({
    where: { id },
    select: adminMasjidSelect,
  })

  if (!masjid) {
    throw new HttpError("Masjid tidak ditemukan", 404)
  }

  return masjid
}

export async function GET(req: NextRequest, props: Context) {
  const params = await props.params
  return handleRequest(req, async () => {
    const masjid = await findMasjid(params.masjidId)
    return NextResponse.json(toAdminMasjidResponse(masjid))
  })
}

export async function PUT(req: NextRequest, props: Context) {
  const params = await props.params
  return handleRequest(req, async () => {
    const data: AdminMasjidRequest = await req.json()

    const current = await findMasjid(params.masjidId)
    const details = await validateMasjidDetails(data, current.id)
    const location = await resolveLocation(data.location, current)

    await prisma.masjid.update({
      where: { id: current.id },
      data: { ...details, ...location },
    })

    return NextResponse.json({ success: true })
  })
}

export async function DELETE(req: NextRequest, props: Context) {
  const params = await props.params
  return handleRequest(req, async () => {
    const { confirmName }: { confirmName?: string } = await req.json()

    const { id, name } = await findMasjid(params.masjidId)

    if (confirmName !== name) {
      throw new HttpError("Nama pengesahan tidak sepadan.", 400)
    }

    await prisma.$transaction([
      prisma.facilityBooking.deleteMany({
        where: { facility: { masjidId: id } },
      }),
      prisma.facility.deleteMany({ where: { masjidId: id } }),
      prisma.event.deleteMany({ where: { masjidId: id } }),
      prisma.carouselItem.deleteMany({ where: { masjidId: id } }),
      prisma.masjidWorldClock.deleteMany({
        where: { masjidSettings: { masjidId: id } },
      }),
      prisma.masjidSettings.deleteMany({ where: { masjidId: id } }),
      prisma.user.deleteMany({
        where: { masjidId: id, role: "MASJID_ADMIN" },
      }),
      // whoever is left is a superadmin: keep the account
      prisma.user.updateMany({
        where: { masjidId: id },
        data: { masjidId: null },
      }),
      prisma.masjid.delete({ where: { id } }),
    ])

    fs.rmSync(path.join(process.env.ROOT_FILES_PATH, "masjid", id), {
      recursive: true,
      force: true,
    })

    return NextResponse.json({ success: true })
  })
}
