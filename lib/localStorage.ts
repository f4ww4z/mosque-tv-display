/**
 * Local storage utilities for caching prayer times and settings
 * Used as failsafe when API is unavailable
 */

import { cleanYearlyData } from "./yearlyData"
import { CarouselItem } from "types/carousel"
import { MasjidProfileResponse, MasjidSettingsResponse } from "types/masjid"
import { JAKIMPrayerTimesResponse } from "types/prayer"

const STORAGE_KEYS = {
  PRAYER_TIME: "ptm_prayer_time",
  SETTINGS: "ptm_settings",
  PROFILE: "ptm_profile",
  CAROUSEL: "ptm_carousel",
  LAST_FETCH_TIME: "ptm_last_fetch_time",
  YEARLY_DATA: "ptm_yearly_data",
}

interface CachedSettings {
  data: MasjidSettingsResponse
  timestamp: number
  masjidId: string
}

interface CachedProfile {
  data: MasjidProfileResponse
  timestamp: number
  masjidId: string
}

interface CachedCarousel {
  data: CarouselItem[]
  timestamp: number
  masjidId: string
}

/**
 * Save settings to local storage
 */
export const saveSettingsToStorage = (
  settings: MasjidSettingsResponse,
  masjidId: string
): void => {
  try {
    const cached: CachedSettings = {
      data: settings,
      timestamp: Date.now(),
      masjidId,
    }
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(cached))
  } catch (error) {
    console.error("Failed to save settings to storage:", error)
  }
}

/**
 * Get settings from local storage
 * Returns null if not found
 */
export const getSettingsFromStorage = (
  masjidId: string
): MasjidSettingsResponse | null => {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS)
    if (!stored) return null

    const cached: CachedSettings = JSON.parse(stored)

    // Check if the cached data is for the same masjid
    if (cached.masjidId !== masjidId) {
      return null
    }

    return cached.data
  } catch (error) {
    console.error("Failed to get settings from storage:", error)
    return null
  }
}

/**
 * Save profile to local storage
 */
export const saveProfileToStorage = (
  profile: MasjidProfileResponse,
  masjidId: string
): void => {
  try {
    const cached: CachedProfile = {
      data: profile,
      timestamp: Date.now(),
      masjidId,
    }
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(cached))
  } catch (error) {
    console.error("Failed to save profile to storage:", error)
  }
}

/**
 * Get profile from local storage
 * Returns null if not found
 */
export const getProfileFromStorage = (
  masjidId: string
): MasjidProfileResponse | null => {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.PROFILE)
    if (!stored) return null

    const cached: CachedProfile = JSON.parse(stored)

    // Check if the cached data is for the same masjid
    if (cached.masjidId !== masjidId) {
      return null
    }

    return cached.data
  } catch (error) {
    console.error("Failed to get profile from storage:", error)
    return null
  }
}

interface CachedYearlyData {
  data: JAKIMPrayerTimesResponse
  year: number
  locationKey?: string
  // entries saved by older versions
  city?: string
  countryCode?: string
}

/**
 * Save the full yearly prayer timetable to localStorage.
 * The key includes the location and year so data is never mixed between them.
 */
export const saveYearlyDataToStorage = (
  data: JAKIMPrayerTimesResponse,
  locationKey: string,
  year: number
): void => {
  try {
    const cached: CachedYearlyData = { data, year, locationKey }
    const key = `${STORAGE_KEYS.YEARLY_DATA}_${locationKey}_${year}`
    localStorage.setItem(key, JSON.stringify(cached))
  } catch (error) {
    console.error("Failed to save yearly prayer data to storage:", error)
  }
}

const readYearlyEntry = (
  suffix: string,
  year: number
): CachedYearlyData | null => {
  const stored = localStorage.getItem(
    `${STORAGE_KEYS.YEARLY_DATA}_${suffix}_${year}`
  )
  if (!stored) return null

  const cached: CachedYearlyData = JSON.parse(stored)
  if (cached.year !== year) return null

  // Older versions may have saved Malay month names or malformed rows
  const data = cleanYearlyData(cached.data)
  return data.prayerTime.length ? { ...cached, data } : null
}

/**
 * Get the full yearly prayer timetable from localStorage.
 * `legacy` finds entries saved by older versions, which were keyed by
 * countryCode and city (JAKIM only).
 */
export const getYearlyDataFromStorage = (
  locationKey: string,
  year: number,
  legacy?: { city: string; countryCode: string }
): JAKIMPrayerTimesResponse | null => {
  try {
    const cached = readYearlyEntry(locationKey, year)
    if (cached) return cached.data

    if (!legacy) return null

    const old = readYearlyEntry(`${legacy.countryCode}_${legacy.city}`, year)
    return old?.city === legacy.city && old?.countryCode === legacy.countryCode
      ? old.data
      : null
  } catch (error) {
    console.error("Failed to get yearly prayer data from storage:", error)
    return null
  }
}

interface ZoomOverride {
  zoom: number
  serverZoom: number // server value when the override was made
}

const zoomKey = (masjidId: string) => `ptm_zoom_${masjidId}`

/** Keep a zoom level on this device only (used when not logged in) */
export const saveZoomOverride = (
  masjidId: string,
  zoom: number,
  serverZoom: number
): void => {
  try {
    const override: ZoomOverride = { zoom, serverZoom }
    localStorage.setItem(zoomKey(masjidId), JSON.stringify(override))
  } catch (error) {
    console.error("Failed to save zoom level to storage:", error)
  }
}

export const removeZoomOverride = (masjidId: string): void => {
  try {
    localStorage.removeItem(zoomKey(masjidId))
  } catch (error) {
    console.error("Failed to remove zoom level from storage:", error)
  }
}

/**
 * The zoom level to display: the local override, unless the server's value has
 * changed since it was made, in which case the override is dropped.
 */
export const resolveZoomLevel = (
  masjidId: string,
  serverZoom: number
): number => {
  try {
    const stored = localStorage.getItem(zoomKey(masjidId))
    if (!stored) return serverZoom

    const override: ZoomOverride = JSON.parse(stored)
    if (override.serverZoom === serverZoom) return override.zoom

    removeZoomOverride(masjidId)
  } catch (error) {
    console.error("Failed to get zoom level from storage:", error)
  }

  return serverZoom
}

/**
 * Clear all cached data
 */
export const clearAllCache = (): void => {
  try {
    localStorage.removeItem(STORAGE_KEYS.PRAYER_TIME)
    localStorage.removeItem(STORAGE_KEYS.SETTINGS)
    localStorage.removeItem(STORAGE_KEYS.PROFILE)
    localStorage.removeItem(STORAGE_KEYS.CAROUSEL)
    localStorage.removeItem(STORAGE_KEYS.LAST_FETCH_TIME)
  } catch (error) {
    console.error("Failed to clear cache:", error)
  }
}

/**
 * Save carousel items to local storage
 */
export const saveCarouselToStorage = (
  carouselItems: CarouselItem[],
  masjidId: string
): void => {
  try {
    const cached: CachedCarousel = {
      data: carouselItems,
      timestamp: Date.now(),
      masjidId,
    }
    localStorage.setItem(STORAGE_KEYS.CAROUSEL, JSON.stringify(cached))
  } catch (error) {
    console.error("Failed to save carousel to storage:", error)
  }
}

/**
 * Get carousel items from local storage
 * Returns null if not found
 */
export const getCarouselFromStorage = (
  masjidId: string
): CarouselItem[] | null => {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.CAROUSEL)
    if (!stored) return null

    const cached: CachedCarousel = JSON.parse(stored)

    // Check if the cached data is for the same masjid
    if (cached.masjidId !== masjidId) {
      return null
    }

    return cached.data
  } catch (error) {
    console.error("Failed to get carousel from storage:", error)
    return null
  }
}
