import { MasjidType } from "@prisma/client"
import { isValidPhoneNumber } from "libphonenumber-js"
import prisma from "./prisma"
import { HttpError } from "./requests"

export interface MasjidDetailsInput {
  type?: MasjidType
  name?: string
  registrationNumber?: string | null
  email?: string
  phone?: string
  address?: string
  postalCode?: string
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const isValidEmail = (email: string) => EMAIL_REGEX.test(email)

/**
 * Validates the fields shared by the profile and superadmin forms and returns
 * the masjid columns to save. Phone and email are optional.
 */
export async function validateMasjidDetails(
  data: MasjidDetailsInput,
  masjidId?: string
) {
  if (!data.type) {
    throw new HttpError("Sila pilih jenis masjid.", 400)
  }

  if (!Object.values(MasjidType).includes(data.type)) {
    throw new HttpError("Jenis masjid tidak sah.", 400)
  }

  const name = data.name?.trim()
  if (!name) {
    throw new HttpError("Sila masukkan nama masjid.", 400)
  }

  const email = data.email?.trim() ?? ""
  if (email && !isValidEmail(email)) {
    throw new HttpError("Email masjid tidak sah.", 400)
  }

  const phone = data.phone?.trim() ?? ""
  if (phone && !isValidPhoneNumber(phone)) {
    throw new HttpError("Nombor telefon masjid tidak sah.", 400)
  }

  const address = data.address?.trim()
  if (!address) {
    throw new HttpError("Sila masukkan alamat masjid.", 400)
  }

  if (!data.postalCode) {
    throw new HttpError("Sila masukkan poskod masjid.", 400)
  }

  if (!/^[0-9]{5}$/.test(data.postalCode)) {
    throw new HttpError("Poskod masjid tidak sah.", 400)
  }

  // undefined leaves the column unchanged; "" must be stored as null (unique)
  const registrationNumber =
    data.registrationNumber === undefined
      ? undefined
      : data.registrationNumber?.trim() || null

  if (registrationNumber) {
    const existing = await prisma.masjid.findUnique({
      where: { registrationNumber },
      select: { id: true },
    })

    if (existing && existing.id !== masjidId) {
      throw new HttpError("Nombor pendaftaran ini telah wujud.", 409)
    }
  }

  return {
    type: data.type,
    name,
    registrationNumber,
    email,
    phone,
    address,
    postalCode: data.postalCode,
  }
}
