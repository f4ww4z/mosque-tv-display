/** Server only: uses Prisma and Node's crypto. Never import from client code. */

import { Role } from "@prisma/client"
import { createHmac } from "crypto"
import { SessionUser } from "types/user"
import { generateJWTToken, verifyAndDecodeJWTToken } from "./auth"
import { HttpError } from "./httpError"
import prisma from "./prisma"

/** Changes whenever the password hash does, which ends older sessions */
export function passwordFingerprint(passwordHash: string) {
  return createHmac("sha256", process.env.JWT_SECRET)
    .update(passwordHash)
    .digest("hex")
    .slice(0, 16)
}

export function createSessionToken(user: {
  id: string
  masjidId: string | null
  email: string
  fullName: string | null
  role: Role
  password: string
}) {
  const payload: SessionUser & { pw: string } = {
    id: user.id,
    masjidId: user.masjidId,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    pw: passwordFingerprint(user.password),
  }
  return generateJWTToken(payload)
}

export async function loadSessionUser(token: string): Promise<SessionUser> {
  const payload = verifyAndDecodeJWTToken<{ id?: string; pw?: string }>(token)

  const user =
    payload.id && payload.pw
      ? await prisma.user.findUnique({
          where: { id: payload.id },
          select: {
            id: true,
            masjidId: true,
            email: true,
            fullName: true,
            role: true,
            password: true,
          },
        })
      : null

  if (!user || payload.pw !== passwordFingerprint(user.password)) {
    throw new HttpError("Sesi anda telah tamat. Sila log masuk semula.", 401)
  }

  return {
    id: user.id,
    masjidId: user.masjidId,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  }
}
