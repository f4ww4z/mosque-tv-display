import { Role } from "@prisma/client"
import bcrypt from "bcrypt"
import { isAcceptablePassword } from "lib/password"
import prisma from "lib/prisma"
import { handleRequest, HttpError } from "lib/requests"
import { NextRequest, NextResponse } from "next/server"

export const dynamic = "force-dynamic"

type Context = { params: Promise<{ userId: string }> }

export async function POST(req: NextRequest, props: Context) {
  const params = await props.params
  return handleRequest(req, async () => {
    // a parse error would quote the body, and errors are logged
    const { newPassword }: { newPassword?: string } = await req
      .json()
      .catch(() => ({}))

    const user = await prisma.user.findUnique({
      where: { id: params.userId },
      select: { id: true, role: true },
    })

    if (!user) {
      throw new HttpError("Pengguna tidak ditemukan.", 404)
    }

    if (user.role !== Role.MASJID_ADMIN) {
      throw new HttpError("Kata laluan akaun ini tidak boleh direset.", 403)
    }

    if (!newPassword || typeof newPassword !== "string") {
      throw new HttpError("Kata laluan baharu diperlukan.", 400)
    }

    if (!isAcceptablePassword(newPassword)) {
      throw new HttpError(
        "Kata laluan terlalu mudah diteka. Gunakan sekurang-kurangnya 10 aksara.",
        400
      )
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { password: await bcrypt.hash(newPassword, 10) },
    })

    return NextResponse.json({ success: true })
  })
}
