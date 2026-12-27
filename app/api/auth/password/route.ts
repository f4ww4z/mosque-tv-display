import bcrypt from "bcrypt"
import { clearLoginAttempt, countLoginAttempt } from "lib/loginRateLimit"
import { isAcceptablePassword } from "lib/password"
import prisma from "lib/prisma"
import { handleRequest, HttpError } from "lib/requests"
import { createSessionToken } from "lib/session"
import { NextRequest, NextResponse } from "next/server"
import { ChangePasswordRequest } from "types/user"

export async function POST(req: NextRequest) {
  return handleRequest(req, async ({ sessionUser }) => {
    // a parse error would quote the body, and errors are logged
    const {
      oldPassword,
      newPassword,
      confirmPassword,
    }: Partial<ChangePasswordRequest> = await req.json().catch(() => ({}))

    if (!oldPassword || typeof oldPassword !== "string") {
      throw new HttpError("Kata laluan lama diperlukan.", 400)
    }

    if (!newPassword || typeof newPassword !== "string") {
      throw new HttpError("Kata laluan baharu diperlukan.", 400)
    }

    if (!confirmPassword || typeof confirmPassword !== "string") {
      throw new HttpError("Pengesahan kata laluan diperlukan.", 400)
    }

    if (newPassword !== confirmPassword) {
      throw new HttpError("Pengesahan kata laluan tidak sepadan.", 400)
    }

    if (newPassword === oldPassword) {
      throw new HttpError(
        "Kata laluan baharu mestilah berbeza daripada kata laluan lama.",
        400
      )
    }

    if (!isAcceptablePassword(newPassword)) {
      throw new HttpError(
        "Kata laluan terlalu mudah diteka. Gunakan sekurang-kurangnya 10 aksara.",
        400
      )
    }

    // X-Real-IP is set by nginx. The prefix keeps these counts apart from
    // login's, so mistakes here don't lock out login or the reverse.
    const ip = `password-change:${req.headers.get("X-Real-IP") ?? "unknown"}`
    const limitKey = `password-change:${sessionUser.id}`
    countLoginAttempt(ip, limitKey)

    const user = await prisma.user.findUnique({
      where: { id: sessionUser.id },
    })

    if (!(await bcrypt.compare(oldPassword, user.password))) {
      // not 401: the session itself is fine
      throw new HttpError("Kata laluan lama tidak sah.", 400)
    }

    clearLoginAttempt(ip, limitKey)

    // only if it is still the password checked above: a superadmin's reset in
    // the meantime must win
    const password = await bcrypt.hash(newPassword, 10)
    const { count } = await prisma.user.updateMany({
      where: { id: user.id, password: user.password },
      data: { password },
    })

    if (count === 0) {
      throw new HttpError("Sesi anda telah tamat. Sila log masuk semula.", 401)
    }

    // the old token is now invalid: keep this device signed in
    return NextResponse.json({
      token: createSessionToken({ ...user, password }),
    })
  })
}
