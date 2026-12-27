import fs from "fs"
import prisma from "lib/prisma"
import { handleRequest } from "lib/requests"
import { randomFileName } from "lib/string"
import { storagePath } from "lib/storage"
import { NextRequest, NextResponse } from "next/server"
import path from "path"
import { DeleteFacilityPictureRequest } from "types/facility"

export async function POST(
  req: NextRequest,
  props: { params: Promise<{ masjidId: string; facilityId: string }> }
) {
  const params = await props.params
  return handleRequest(req, async () => {
    // the facility must belong to this masjid
    await prisma.facility.findFirstOrThrow({
      where: { id: params.facilityId, masjidId: params.masjidId },
      select: { id: true },
    })

    const formData = await req.formData()

    const file = formData.get("file") as unknown as File

    // console.log(file)

    // check if file is an image or video
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      throw new Error(
        "Jenis fail tidak sah. Hanya gambar dan video yang dibenarkan."
      )
    }

    // Check if file is more than 20 MB
    if (file.size > 20 * 1024 * 1024) {
      throw new Error(
        "Saiz fail terlalu besar. Saiz maksimum fail ialah 20 MB."
      )
    }

    const newFileName = `${randomFileName()}${path.extname(file.name)}`

    // Save file to disk

    const facilityDir = storagePath(
      "masjid",
      params.masjidId,
      "facilities",
      params.facilityId
    )

    if (!fs.existsSync(facilityDir)) {
      fs.mkdirSync(facilityDir, { recursive: true })
    }

    const filePath = path.join(facilityDir, newFileName)

    if (fs.existsSync(filePath)) {
      fs.rmSync(filePath)
    }

    const fBuffer = Buffer.from(await file.arrayBuffer())

    fs.writeFileSync(filePath, fBuffer)

    await prisma.facility.update({
      where: {
        id: params.facilityId,
        masjidId: params.masjidId,
      },
      data: {
        pictures: {
          push: newFileName,
        },
      },
    })

    return NextResponse.json({ success: true })
  })
}

export async function DELETE(
  req: NextRequest,
  props: { params: Promise<{ masjidId: string; facilityId: string }> }
) {
  const params = await props.params
  return handleRequest(req, async () => {
    const { filename }: DeleteFacilityPictureRequest = await req.json()

    const facilityPictures = await prisma.facility.findFirstOrThrow({
      where: {
        id: params.facilityId,
        masjidId: params.masjidId,
      },
      select: {
        pictures: true,
      },
    })

    // Check if filename exists in pictures array
    const item = facilityPictures.pictures.find((pic) => pic === filename)

    if (!item) {
      throw new Error("Gambar fasiliti tidak dijumpai.")
    }

    const eventDir = storagePath(
      "masjid",
      params.masjidId,
      "facilities",
      params.facilityId
    )

    const filePath = path.join(eventDir, filename)

    if (!fs.existsSync(filePath)) {
      throw new Error("Gambar fasiliti tidak dijumpai.")
    }

    fs.rmSync(filePath)

    await prisma.facility.update({
      where: {
        id: params.facilityId,
        masjidId: params.masjidId,
      },
      data: {
        pictures: {
          set: facilityPictures.pictures.filter((pic) => pic !== filename),
        },
      },
    })

    return NextResponse.json({
      message: `Gambar fasiliti berjaya dipadam.`,
    })
  })
}
