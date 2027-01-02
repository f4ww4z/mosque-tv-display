import { MasjidType, PrayerMethod, Role } from "@prisma/client"

export type LocationValue =
  | { method: "JAKIM"; cityId: number; label: string }
  | {
      method: "MUHAMMADIYAH"
      label: string
      latitude: number
      longitude: number
    }
  | { method: "KEMENAG"; label: string; kemenagCityId: string }

export interface LocationOption {
  value: string
  label: string
  location: LocationValue
}

export interface LocationGroup {
  label: string // "Malaysia (JAKIM)", "Indonesia (Muhammadiyah)"
  options: LocationOption[]
}

export interface LocationsResponse {
  groups: LocationGroup[]
  khgtUnavailable: boolean
  kemenagUnavailable: boolean
}

export interface BriefMasjidResponse {
  id: string
  type: MasjidType
  name: string
}

export interface MasjidDashboardResponse {
  type: MasjidType
  name: string
}

export interface ZoneWithCitiesResponse {
  code: string
  stateName: string
  cities: {
    id: number
    name: string
  }[]
}

export interface MasjidProfileResponse {
  type: MasjidType
  name: string
  registrationNumber: string
  email: string
  phone: string
  address: string
  city: {
    id: number
    name: string
  } | null
  location: LocationValue | null
  timezone: string
  prayerMethod: PrayerMethod
  zones: ZoneWithCitiesResponse[]
  postalCode: string
}

export interface MasjidProfileUpdateRequest {
  type: MasjidType
  name: string
  registrationNumber: string
  email: string
  phone: string
  address: string
  city?: {
    id: number
    name: string
  } | null // old clients
  location?: LocationValue | null
  postalCode: string
}

export interface MasjidSettingsUpdateRequest {
  language: string
  timeUntilIqamah: number
  timeUntilIqamahFajr: number
  timeUntilIqamahDhuhr: number
  timeUntilIqamahAsr: number
  timeUntilIqamahMaghrib: number
  timeUntilIqamahIsha: number
  notifyPrayerTimeSound: string
  timeUntilPrayerEnds: number
  timeBetweenSlideshows: number
  minutesBeforeAzanCountdown: number
  azanAnnouncementDuration: number
  newsTexts: string[]
  theme: string
  zoomLevel?: number
  clockHourFormat?: number
  worldClocks?: MasjidWorldClocksResponse[]
  worldClockBackground?: string
  logoFilename?: string
  location?: LocationValue | null // only sent when saving
}

export interface MasjidSettingsResponse {
  type: MasjidType
  name: string
  city: string
  countryCode: string
  country: string
  location: LocationValue | null
  timezone: string
  prayerMethod: PrayerMethod
  locationKey: string
  settings: MasjidSettingsUpdateRequest
}

export interface MasjidWorldClocksResponse {
  city: string
  timezone: string
}

export interface MasjidWorldClocksSettingsResponse {
  worldClocks: MasjidWorldClocksResponse[]
  worldClockBackground: string
}

export interface AdminMasjidAdmin {
  id: string
  fullName: string | null
  email: string
  phoneNumber: string
  role: Role
}

export interface AdminMasjidResponse {
  id: string
  type: MasjidType
  name: string
  registrationNumber: string | null
  email: string
  phone: string
  address: string
  postalCode: string
  country: string
  prayerMethod: PrayerMethod
  timezone: string
  locationLabel: string
  location: LocationValue | null
  admins: AdminMasjidAdmin[]
}

export interface AdminMasjidRequest {
  type: MasjidType
  name: string
  registrationNumber?: string
  email?: string
  phone?: string
  address: string
  postalCode: string
  location: LocationValue | null
}

export interface AdminMasjidCreateRequest extends AdminMasjidRequest {
  admin?: {
    fullName: string
    email: string
    phoneNumber: string
    password: string
  }
}
