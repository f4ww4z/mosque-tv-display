import bcrypt from "bcrypt"
import { adminMasjidSelect, toAdminMasjidResponse } from "lib/adminMasjids"
import { resolveLocation } from "lib/location"
import {
  createMasjidDirectories,
  DEFAULT_NEWS_TEXTS,
  DEFAULT_WORLD_CLOCKS,
} from "lib/masjidDefaults"
import { isValidEmail, validateMasjidDetails } from "lib/masjidValidation"
import { isAcceptablePassword } from "lib/password"
import prisma from "lib/prisma"
import { handleRequest, HttpError } from "lib/requests"
import { isValidPhoneNumber } from "libphonenumber-js"
import { NextRequest, NextResponse } from "next/server"
import { AdminMasjidCreateRequest } from "types/masjid"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  return handleRequest(req, async () => {
    const masjids = await prisma.masjid.findMany({
      select: adminMasjidSelect,
      orderBy: { name: "asc" },
    })

    return NextResponse.json(masjids.map(toAdminMasjidResponse))
  })
}

async function validateAdmin(admin: AdminMasjidCreateRequest["admin"]) {
  if (!admin) return undefined

  if (!admin.fullName?.trim()) {
    throw new HttpError("Sila masukkan nama pentadbir.", 400)
  }

  const email = admin.email?.trim()
  if (!email || !isValidEmail(email)) {
    throw new HttpError("Email pentadbir tidak sah.", 400)
  }

  if (!admin.phoneNumber || !isValidPhoneNumber(admin.phoneNumber)) {
    throw new HttpError("Nombor telefon pentadbir tidak sah.", 400)
  }

  if (!admin.password) {
    throw new HttpError("Sila masukkan kata laluan pentadbir.", 400)
  }

  if (!isAcceptablePassword(admin.password)) {
    throw new HttpError(
      "Kata laluan terlalu mudah diteka. Gunakan sekurang-kurangnya 10 aksara.",
      400
    )
  }

  if (await prisma.user.findUnique({ where: { email } })) {
    throw new HttpError("Email pentadbir ini telah wujud.", 409)
  }

  return {
    role: "MASJID_ADMIN" as const,
    fullName: admin.fullName.trim(),
    email,
    phoneNumber: admin.phoneNumber,
    password: await bcrypt.hash(admin.password, 10),
  }
}

export async function POST(req: NextRequest) {
  return handleRequest(req, async () => {
    const data: AdminMasjidCreateRequest = await req.json()

    const details = await validateMasjidDetails(data)
    const admin = await validateAdmin(data.admin)
    const location = await resolveLocation(data.location)
    const language = location.country === "Indonesia" ? "id" : "ms"

    const masjid = await prisma.masjid.create({
      data: {
        ...details,
        ...location,
        admins: admin && { create: admin },
        settings: {
          create: {
            language,
            newsTexts: DEFAULT_NEWS_TEXTS[language],
            worldClocks: {
              createMany: { data: DEFAULT_WORLD_CLOCKS },
            },
          },
        },
      },
      select: { id: true },
    })

    createMasjidDirectories(masjid.id)

    return NextResponse.json(masjid, { status: 201 })
  })
}
