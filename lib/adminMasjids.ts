import { Prisma } from "@prisma/client"
import { AdminMasjidResponse } from "types/masjid"
import { locationSelect, toLocationValue } from "./location"

export const adminMasjidSelect = {
  id: true,
  type: true,
  name: true,
  registrationNumber: true,
  email: true,
  phone: true,
  address: true,
  postalCode: true,
  country: true,
  ...locationSelect,
  admins: {
    select: {
      id: true,
      fullName: true,
      email: true,
      phoneNumber: true,
      role: true,
    },
  },
} satisfies Prisma.MasjidSelect

export function toAdminMasjidResponse(
  masjid: Prisma.MasjidGetPayload<{ select: typeof adminMasjidSelect }>
): AdminMasjidResponse {
  const location = toLocationValue(masjid)

  return {
    id: masjid.id,
    type: masjid.type,
    name: masjid.name,
    registrationNumber: masjid.registrationNumber,
    email: masjid.email,
    phone: masjid.phone,
    address: masjid.address,
    postalCode: masjid.postalCode,
    country: masjid.country,
    prayerMethod: masjid.prayerMethod,
    timezone: masjid.timezone,
    locationLabel: location?.label ?? "",
    location,
    admins: masjid.admins,
  }
}
