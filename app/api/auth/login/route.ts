import bcrypt from "bcrypt"
import { randomUUID } from "crypto"
import { generateJWTToken } from "lib/auth"
import {
  assertLoginAllowed,
  clearLoginFailures,
  recordLoginFailure,
} from "lib/loginRateLimit"
import prisma from "lib/prisma"
import { handleRequest, HttpError } from "lib/requests"
import { NextRequest, NextResponse } from "next/server"
import { EmailPasswordLoginRequest } from "types/user"

// Compared against when the email is unknown, so timing doesn't reveal it
const DUMMY_HASH = bcrypt.hashSync(randomUUID(), 10)

export async function POST(req: NextRequest) {
  return handleRequest(
    req,
    async () => {
      const { email, password }: EmailPasswordLoginRequest = await req.json()

      if (!email || typeof email !== "string") {
        throw new Error("Emel diperlukan.")
      }

      if (!password || typeof password !== "string") {
        throw new Error("Kata Laluan diperlukan.")
      }

      // set by nginx; the app port itself is only reachable from this server
      const ip = req.headers.get("X-Real-IP") ?? "unknown"
      assertLoginAllowed(ip, email)

      const user = await prisma.user.findUnique({
        where: {
          email,
        },
        select: {
          id: true,
          masjidId: true,
          email: true,
          password: true,
          fullName: true,
          role: true,
        },
      })

      const passwordMatch = await bcrypt.compare(
        password,
        user?.password ?? DUMMY_HASH
      )

      if (!user || !passwordMatch) {
        recordLoginFailure(ip, email)
        throw new HttpError("Emel atau kata laluan tidak sah.", 401)
      }

      clearLoginFailures(ip, email)

      const token = generateJWTToken({
        id: user.id,
        masjidId: user.masjidId,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      })

      return NextResponse.json({ token })
    },
    false
  )
}
