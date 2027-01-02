"use client"

import LoadingIndicator from "components/LoadingIndicator"
import fetchJson from "lib/fetchJson"
import {
  getCarouselFromStorage,
  getProfileFromStorage,
  getSettingsFromStorage,
  getYearlyDataFromStorage,
  removeZoomOverride,
  resolveZoomLevel,
  saveCarouselToStorage,
  saveProfileToStorage,
  saveSettingsToStorage,
  saveYearlyDataToStorage,
  saveZoomOverride,
} from "lib/localStorage"
import { METHOD_SHORT_NAMES } from "lib/prayerMethods"
import { getPrayerTimeFromYearlyData } from "lib/prayerUtils"
import { toSentenceCase } from "lib/string"
import moment from "moment-timezone"
import { useEffect, useMemo, useRef, useState } from "react"
import {
  MdFullscreen,
  MdFullscreenExit,
  MdZoomIn,
  MdZoomOut,
  MdWifiOff,
} from "react-icons/md"
import { toast } from "react-toastify"
import { CarouselItem } from "types/carousel"
import { MasjidProfileResponse, MasjidSettingsResponse } from "types/masjid"
import { JAKIMPrayerTimesResponse, PrayerTimeResponse } from "types/prayer"
import { AzanImagesResponse, PrayerName } from "types/azan"
import { getPrayerImageFieldName, VALID_PRAYER_NAMES } from "lib/azanUtils"
import { getJWTToken } from "lib/auth"
import { translateApiError } from "lib/i18n/apiErrors"
import { normalizeSignageLang } from "lib/i18n/core"
import signage from "lib/i18n/signage"
import { preCacheUrls, registerServiceWorker } from "lib/mediaCache"
import DoNotDisturbScreen from "../DoNotDisturbScreen"
import MyClock from "../MyClock"
import AzanAnnouncement from "./AzanAnnouncement"
import AzanCountdown from "./AzanCountdown"
import Calendar from "./Calendar"
import DisplayCarousel from "./DisplayCarousel"
import IqamahCountdown from "./IqamahCountdown"
import NewsBanner from "./NewsBanner"
import PrayerTimetable from "./PrayerTimetable"
import Profile from "./Profile"
import { DEFAULT_TIMEZONE, timeToday } from "./time"

// Settings cached by older versions have no locationKey, timezone or method
const getLocationKey = (s: MasjidSettingsResponse) =>
  s.locationKey || `${s.countryCode}_${s.city}`

const getCachedYearly = (s: MasjidSettingsResponse, year: number) =>
  getYearlyDataFromStorage(
    getLocationKey(s),
    year,
    (s.prayerMethod ?? "JAKIM") === "JAKIM"
      ? { city: s.city, countryCode: s.countryCode }
      : undefined
  )

// Whether the stored login may change this masjid's settings. Checked here so
// that a display without it never sends a request that is bound to fail.
const canSaveSettings = (masjidId: string) => {
  try {
    const payload = getJWTToken().split(".")[1]
    const user = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")))

    return (
      user.exp * 1000 > Date.now() &&
      (user.role === "SUPERADMIN" || user.masjidId === masjidId)
    )
  } catch {
    return false
  }
}

const Signage = ({ masjidId }: { masjidId?: string }) => {
  const [displayedMasjidId, setDisplayedMasjidId] = useState<string>("")
  const [profile, setProfile] = useState<MasjidProfileResponse>()
  const [settings, setSettings] = useState<MasjidSettingsResponse>()
  const [yearly, setYearly] = useState<{
    key: string
    data: JAKIMPrayerTimesResponse
  }>()
  const [today, setToday] = useState<string>("") // in the masjid's timezone
  const [doNotDisturb, setDoNotDisturb] = useState<boolean>(false)
  const [showAzanAnnouncement, setShowAzanAnnouncement] =
    useState<boolean>(false)
  const [azanPrayerKey, setAzanPrayerKey] = useState<PrayerName>()
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false)
  const [carouselItems, setCarouselItems] = useState<CarouselItem[]>([])
  const [totalCarouselDuration, setTotalCarouselDuration] = useState<number>(0) // seconds
  const [isOfflineMode, setIsOfflineMode] = useState<boolean>(false)
  const [sourceDown, setSourceDown] = useState<boolean>(false)
  const [zoomLevel, setZoomLevel] = useState<number>(0.85)
  const [azanImages, setAzanImages] = useState<AzanImagesResponse | null>(null)

  const lang = normalizeSignageLang(settings?.settings?.language)
  const t = signage[lang]
  const timezone = settings?.timezone || DEFAULT_TIMEZONE
  const prayerMethod = settings?.prayerMethod || "JAKIM"
  const locationKey = settings ? getLocationKey(settings) : ""
  const serverZoom = settings?.settings?.zoomLevel ?? 0.85
  const sourceName = METHOD_SHORT_NAMES[prayerMethod]

  // The location of the latest settings, to drop late responses for old ones
  const locationKeyRef = useRef<string>("")
  const lastPrayerTimeRef = useRef<{
    key: string
    value: PrayerTimeResponse
  }>()

  const computedPrayerTime = useMemo(
    () =>
      yearly && yearly.key === locationKey
        ? getPrayerTimeFromYearlyData(yearly.data, new Date(), {
            lang,
            timezone,
            method: prayerMethod,
          })
        : null,
    [yearly, locationKey, today, lang, timezone, prayerMethod]
  )

  if (computedPrayerTime) {
    lastPrayerTimeRef.current = { key: locationKey, value: computedPrayerTime }
  }

  // If today is not in the data (new year while offline), keep showing the last
  // times of the same location
  const prayerTime =
    computedPrayerTime ??
    (lastPrayerTimeRef.current?.key === locationKey
      ? lastPrayerTimeRef.current.value
      : undefined)

  const handleZoomIn = async () => {
    const newZoom = Math.min(zoomLevel + 0.05, 1.5)
    setZoomLevel(newZoom)
    await saveZoomLevel(newZoom)
  }

  const handleZoomOut = async () => {
    const newZoom = Math.max(zoomLevel - 0.05, 0.5)
    setZoomLevel(newZoom)
    await saveZoomLevel(newZoom)
  }

  const saveZoomLevel = async (zoom: number) => {
    if (canSaveSettings(displayedMasjidId)) {
      try {
        await fetchJson(`/api/masjid/${displayedMasjidId}/settings`, {
          method: "PATCH",
          body: JSON.stringify({ zoomLevel: zoom }),
        })
        removeZoomOverride(displayedMasjidId)
        return
      } catch (error) {
        console.warn("Failed to save zoom level:", error)
      }
    }

    saveZoomOverride(displayedMasjidId, zoom, serverZoom)
  }

  // Error text in the display's language. Settings may not be loaded yet, so
  // the language comes from the cache.
  const getErrorText = (
    error: { message?: string },
    key: "profileError" | "settingsError" | "carouselError"
  ) => {
    const tvLang = normalizeSignageLang(
      getSettingsFromStorage(displayedMasjidId)?.settings?.language
    )

    return tvLang !== "en" && error.message
      ? translateApiError(error.message, tvLang)
      : signage[tvLang][key]
  }

  const getNewsTexts = () => {
    return settings?.settings?.newsTexts
  }

  // Get the next prayer time and name (syuruk is not a prayer)
  const getNextPrayer = () => {
    if (!prayerTime) {
      return { time: undefined, key: undefined }
    }

    const now = moment()
    const key =
      VALID_PRAYER_NAMES.find((k) =>
        now.isBefore(timeToday(prayerTime[k], timezone))
      ) ?? "fajr" // all prayers have passed: tomorrow's Fajr

    return { time: prayerTime[key], key }
  }

  // Get the current prayer that has started (for Iqamah countdown)
  const getCurrentPrayer = () => {
    if (!prayerTime) {
      return { time: undefined, name: undefined, key: undefined }
    }

    const now = moment()
    const key =
      [...VALID_PRAYER_NAMES]
        .reverse()
        .find((k) => now.isAfter(timeToday(prayerTime[k], timezone))) ?? "isha" // no prayer has passed today

    return { time: prayerTime[key], name: t.prayers[key], key }
  }

  // Get the iqamah time for the current prayer
  const getIqamahTimeForPrayer = (prayerKey?: string) => {
    if (!prayerKey || !settings?.settings) {
      return settings?.settings?.timeUntilIqamah || 10
    }

    switch (prayerKey) {
      case "fajr":
        return settings.settings.timeUntilIqamahFajr
      case "dhuhr":
        return settings.settings.timeUntilIqamahDhuhr
      case "asr":
        return settings.settings.timeUntilIqamahAsr
      case "maghrib":
        return settings.settings.timeUntilIqamahMaghrib
      case "isha":
        return settings.settings.timeUntilIqamahIsha
      default:
        return settings.settings.timeUntilIqamah
    }
  }

  // Get adjusted Hijri date — in Islamic calendar the new day begins at Maghrib (sunset)
  // After Maghrib: show tomorrow's Hijri date from the yearly data (accurate, no arithmetic)
  const getAdjustedHijriDate = () => {
    if (!prayerTime?.hijri || !prayerTime?.maghrib) {
      return prayerTime?.hijri
    }

    if (moment().isAfter(timeToday(prayerTime.maghrib, timezone))) {
      return prayerTime.hijriTomorrow
    }

    return prayerTime.hijri
  }

  const fetchMasjidId = async () => {
    if (masjidId) {
      setDisplayedMasjidId(masjidId)
      return
    }

    try {
      const demoMasjid = await fetchJson<{ id: string }>("/api/demoMasjidId")

      if (!demoMasjid?.id) {
        throw new Error("Demo Masjid tidak ditemukan.")
      }

      setDisplayedMasjidId(demoMasjid.id)
    } catch (error) {
      toast.error(t.masjidError)
    }
  }

  const fetchProfile = async () => {
    try {
      // Try to load from cache first
      const cachedProfile = getProfileFromStorage(displayedMasjidId)
      if (cachedProfile) {
        setProfile(cachedProfile)
      }

      // Fetch fresh data
      const data = await fetchJson<MasjidProfileResponse>(
        `/api/masjid/${displayedMasjidId}/profile`
      )

      setProfile(data)
      saveProfileToStorage(data, displayedMasjidId)
      setIsOfflineMode(false) // Successfully fetched, not offline
    } catch (error) {
      // If API fails and we have cached data, use it silently
      const cachedProfile = getProfileFromStorage(displayedMasjidId)
      if (cachedProfile && !profile) {
        setProfile(cachedProfile)
        setIsOfflineMode(true) // Using cache, offline mode
        console.warn("Using cached profile due to network error")
      } else if (!cachedProfile) {
        toast.error(getErrorText(error, "profileError"))
      }
    }
  }

  // Show the cached yearly timetable at once (instant and offline-safe)
  const showCachedPrayerData = (
    s: MasjidSettingsResponse,
    year: number
  ): boolean => {
    const key = getLocationKey(s)
    locationKeyRef.current = key

    const cached = getCachedYearly(s, year)
    if (cached) {
      setYearly({ key, data: cached })
      setSourceDown(false)
    }

    return !!cached
  }

  const fetchPrayerData = async (s: MasjidSettingsResponse) => {
    const key = getLocationKey(s)
    const year = moment()
      .tz(s.timezone || DEFAULT_TIMEZONE)
      .year()
    const hasCache = showCachedPrayerData(s, year)

    try {
      const fresh = await fetchJson<JAKIMPrayerTimesResponse>(
        `/api/prayer/yearly?masjidId=${displayedMasjidId}&year=${year}`
      )
      saveYearlyDataToStorage(fresh, key, year)

      if (locationKeyRef.current === key) {
        setYearly({ key, data: fresh })
        setSourceDown(false)
      }
    } catch {
      if (!hasCache) {
        setSourceDown(true)
      } else {
        setIsOfflineMode(true)
        console.warn("Using cached yearly prayer data due to network error")
      }
    }
  }

  const fetchSettings = async () => {
    let resolvedSettings: MasjidSettingsResponse | null = null

    try {
      // Try to load from cache first
      const cachedSettings = getSettingsFromStorage(displayedMasjidId)
      if (cachedSettings) {
        setSettings(cachedSettings)
        resolvedSettings = cachedSettings
      }

      // Fetch fresh settings
      const freshSettings = await fetchJson<MasjidSettingsResponse>(
        `/api/masjid/${displayedMasjidId}/settings`
      )

      setSettings(freshSettings)
      saveSettingsToStorage(freshSettings, displayedMasjidId)
      setIsOfflineMode(false)
      resolvedSettings = freshSettings

      // Pre-cache the configured notification sound and logo for offline use
      const urlsToCache: string[] = []
      if (freshSettings.settings?.notifyPrayerTimeSound) {
        urlsToCache.push(freshSettings.settings.notifyPrayerTimeSound)
      }
      if (freshSettings.settings?.logoFilename) {
        urlsToCache.push(
          `/api/masjid/${displayedMasjidId}/logo/${freshSettings.settings.logoFilename}`
        )
      }
      preCacheUrls(urlsToCache)
    } catch (error) {
      // If settings API fails, fall back to cached settings
      const cachedSettings = getSettingsFromStorage(displayedMasjidId)
      if (cachedSettings && !settings) {
        setSettings(cachedSettings)
        setIsOfflineMode(true)
        resolvedSettings = cachedSettings
        console.warn("Using cached settings due to network error")
      } else if (!cachedSettings) {
        toast.error(getErrorText(error, "settingsError"))
      } else {
        resolvedSettings = cachedSettings
      }
    }

    // Fetch prayer time separately so its errors are handled independently
    if (resolvedSettings) {
      await fetchPrayerData(resolvedSettings)
    }
  }

  const fetchCarousels = async () => {
    try {
      // Try to load from cache first
      const cachedCarousel = getCarouselFromStorage(displayedMasjidId)
      if (cachedCarousel) {
        setCarouselItems(cachedCarousel)
        if (settings?.settings && cachedCarousel.length > 0) {
          setTotalCarouselDuration(
            cachedCarousel.length * settings.settings.timeBetweenSlideshows
          )
        }
      }

      // Fetch fresh data
      let data = await fetchJson<CarouselItem[]>(
        `/api/masjid/${displayedMasjidId}/carousel`
      )

      if (data.length === 0) {
        const tvSettings = getSettingsFromStorage(displayedMasjidId)?.settings
        toast.warn(
          signage[normalizeSignageLang(tvSettings?.language)].noCarousels
        )
      }

      data = data.filter((item) => !item.hidden)

      setCarouselItems(data)
      saveCarouselToStorage(data, displayedMasjidId)

      // Pre-cache all carousel media for offline use
      // Images are fetched eagerly so the entire slideshow works offline
      const carouselUrls = data.map(
        (item) => `/api/masjid/${displayedMasjidId}/carousel/${item.filename}`
      )
      preCacheUrls(carouselUrls)

      if (settings?.settings && data.length > 0) {
        setTotalCarouselDuration(
          data.length * settings.settings.timeBetweenSlideshows
        )
      }
    } catch (error) {
      // If API fails and we have cached data, use it silently
      const cachedCarousel = getCarouselFromStorage(displayedMasjidId)
      if (cachedCarousel && carouselItems.length === 0) {
        setCarouselItems(cachedCarousel)
        if (settings?.settings && cachedCarousel.length > 0) {
          setTotalCarouselDuration(
            cachedCarousel.length * settings.settings.timeBetweenSlideshows
          )
        }
        console.warn("Using cached carousel due to network error")
      } else if (!cachedCarousel) {
        toast.error(getErrorText(error, "carouselError"))
      }
    }
  }

  const fetchAzanImages = async () => {
    try {
      const data = await fetchJson<AzanImagesResponse>(
        `/api/masjid/${displayedMasjidId}/azan-images`
      )

      setAzanImages(data)

      // Pre-cache all custom azan images for offline use
      const azanImageUrls = [
        data.azanImageFajr,
        data.azanImageDhuhr,
        data.azanImageAsr,
        data.azanImageMaghrib,
        data.azanImageIsha,
      ]
        .filter(Boolean)
        .map(
          (filename) =>
            `/api/masjid/${displayedMasjidId}/azan-images/${filename}`
        )
      preCacheUrls(azanImageUrls)
    } catch (error) {
      console.error("Failed to fetch azan images:", error)
      // Silently fail - azan images are optional
    }
  }

  // Get the azan image path for a specific prayer
  const getAzanImagePath = (prayerKey: PrayerName): string | undefined => {
    const fileName = azanImages?.[getPrayerImageFieldName(prayerKey)]
    if (!fileName) return undefined

    return `/api/masjid/${displayedMasjidId}/azan-images/${fileName}`
  }

  useEffect(() => {
    registerServiceWorker()
    fetchMasjidId()
  }, [])

  // Preload cached data immediately when masjidId is available
  useEffect(() => {
    if (!displayedMasjidId) {
      return
    }

    // Load cached data immediately for offline capability
    const cachedProfile = getProfileFromStorage(displayedMasjidId)
    if (cachedProfile && !profile) {
      setProfile(cachedProfile)
    }

    const cachedSettings = getSettingsFromStorage(displayedMasjidId)
    if (cachedSettings && !settings) {
      setSettings(cachedSettings)

      // Prefer yearly data for accurate, offline-safe prayer times
      showCachedPrayerData(
        cachedSettings,
        moment()
          .tz(cachedSettings.timezone || DEFAULT_TIMEZONE)
          .year()
      )
    }

    const cachedCarousel = getCarouselFromStorage(displayedMasjidId)
    if (cachedCarousel && carouselItems.length === 0) {
      setCarouselItems(cachedCarousel)
    }
  }, [displayedMasjidId])

  // Roll over to the next day at midnight in the masjid's timezone
  useEffect(() => {
    const tick = () => setToday(moment().tz(timezone).format("YYYY-MM-DD"))
    tick()
    const interval = setInterval(tick, 1000)
    return () => clearInterval(interval)
  }, [timezone])

  useEffect(() => {
    if (!displayedMasjidId || !settings?.settings) {
      return
    }

    setZoomLevel(resolveZoomLevel(displayedMasjidId, serverZoom))
  }, [displayedMasjidId, serverZoom, !settings?.settings])

  useEffect(() => {
    if (settings?.settings) {
      document.documentElement.lang = lang
    }
  }, [lang, !settings?.settings])

  useEffect(() => {
    if (profile) {
      document.title = t.pageTitle(toSentenceCase(profile.type), profile.name)
    }
  }, [profile, lang])

  useEffect(() => {
    if (!displayedMasjidId) {
      return
    }

    if (totalCarouselDuration === 0) {
      fetchCarousels()
    }

    const timeout = setTimeout(() => {
      setTotalCarouselDuration(0)
    }, totalCarouselDuration * 1000)

    return () => clearTimeout(timeout)
  }, [displayedMasjidId, totalCarouselDuration]) // Depend on `totalCarouselDuration` to refetch carousels

  useEffect(() => {
    if (!displayedMasjidId) {
      return
    }

    fetchProfile()
    fetchSettings()
    fetchCarousels()
    fetchAzanImages()

    // Fetch latest settings and carousel every minute
    const interval = setInterval(() => {
      fetchProfile()
      fetchSettings()
      fetchCarousels()
      fetchAzanImages()
    }, 60000) // 60 seconds = 1 minute

    return () => clearInterval(interval)
  }, [displayedMasjidId])

  if (!displayedMasjidId || !settings?.settings) {
    return (
      <div className="flex flex-col justify-center w-full h-screen bg-primary-darker">
        {sourceDown && (
          <div className="flex flex-col items-center justify-center w-full h-full p-8 text-white">
            <div className="text-9xl mb-8">⚠️</div>
            <h1 className="text-6xl font-bold mb-6 text-center text-yellow-300">
              {t.sourceDownTitle(sourceName)}
            </h1>
            <p className="text-3xl text-center mb-4 text-red-200">
              {t.sourceDownNoData}
            </p>
            <p className="text-2xl text-center text-red-300">
              {t.sourceDownAction}
            </p>
          </div>
        )}
        {!sourceDown && <LoadingIndicator />}
      </div>
    )
  }

  return (
    <div
      className={`relative flex flex-col justify-start w-full h-screen bg-${settings.settings.theme}-darker overflow-hidden`}
    >
      {/* Prayer cover — outside the zoom container, or zoom would shrink it.
          Kept first so the other z-50 overlays still paint above it. */}
      {doNotDisturb && (
        <DoNotDisturbScreen
          lang={lang}
          timezone={timezone}
        />
      )}

      {/* Source down overlay — shown when prayer data is unavailable and API is unreachable */}
      {sourceDown && !prayerTime && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-red-900/95 text-white p-8">
          <div className="text-9xl mb-8">⚠️</div>
          <h1 className="text-6xl font-bold mb-6 text-center text-yellow-300">
            {t.sourceDownTitle(sourceName)}
          </h1>
          <p className="text-3xl text-center mb-4 text-red-200">
            {t.sourceDownNoData}
          </p>
          <p className="text-2xl text-center text-red-300">
            {t.sourceDownAction}
          </p>
        </div>
      )}

      {/* Show Azan Announcement outside zoom container to cover entire screen */}
      {showAzanAnnouncement && azanPrayerKey && prayerTime && (
        <AzanAnnouncement
          theme={settings.settings.theme}
          lang={lang}
          timezone={timezone}
          prayerName={t.prayers[azanPrayerKey]}
          duration={settings.settings.azanAnnouncementDuration || 5}
          imagePath={getAzanImagePath(azanPrayerKey)}
          onComplete={() => {
            setShowAzanAnnouncement(false)
            setAzanPrayerKey(undefined)
          }}
        />
      )}

      {/* shrink-0: below zoom 1 this is taller than its flex parent, and shrinking
          it would lift the news banner off the bottom of the screen */}
      <div
        className="shrink-0"
        style={{
          transform: `scale(${zoomLevel})`,
          transformOrigin: "top left",
          width: `${100 / zoomLevel}%`,
          height: `${100 / zoomLevel}%`,
        }}
      >
        <Profile
          theme={settings.settings.theme}
          data={profile}
          logoFilename={settings.settings.logoFilename}
          masjidId={displayedMasjidId}
        />

        <Calendar
          theme={settings.settings.theme}
          gregorian={prayerTime?.date}
          hijri={getAdjustedHijriDate()}
        />

        <div className="flex w-full flex-nowrap">
          <div className="flex flex-col w-full max-w-64 h-full mt-2">
            <MyClock
              theme={settings.settings.theme}
              hourFormat={settings.settings.clockHourFormat}
              timezone={timezone}
            />
            <div className="flex-1">
              <PrayerTimetable
                theme={settings.settings.theme}
                lang={lang}
                timezone={timezone}
                prayerTime={prayerTime}
                azanAudioPath={settings.settings.notifyPrayerTimeSound}
                timeUntilIqamah={settings.settings.timeUntilIqamah}
                timeUntilPrayerEnds={settings.settings.timeUntilPrayerEnds}
                togglePrayerMode={(isOn: boolean) => setDoNotDisturb(isOn)}
              />
            </div>
          </div>

          {/* grow: 83vw alone leaves a gap on the right at lower zoom levels */}
          <div className="w-[83vw] grow h-full relative">
            {/* Show countdown if within X minutes before next prayer */}
            {!showAzanAnnouncement && prayerTime && (
              <AzanCountdown
                theme={settings.settings.theme}
                minutesBeforeAzan={
                  settings.settings.minutesBeforeAzanCountdown || 10
                }
                nextPrayerTime={getNextPrayer().time}
                nextPrayerKey={getNextPrayer().key}
                lang={lang}
                timezone={timezone}
                onAzanTimeReached={(prayerKey) => {
                  // Only show azan if we have valid prayer data
                  if (prayerTime && getNextPrayer().time) {
                    setAzanPrayerKey(prayerKey)
                    setShowAzanAnnouncement(true)
                  }
                }}
              />
            )}

            {/* Show Iqamah countdown after Azan announcement completes */}
            {!showAzanAnnouncement && (
              <IqamahCountdown
                key={`iqamah-${getCurrentPrayer().time}-${showAzanAnnouncement}`}
                theme={settings.settings.theme}
                timeUntilIqamah={getIqamahTimeForPrayer(getCurrentPrayer().key)}
                timeUntilPrayerEnds={settings.settings.timeUntilPrayerEnds}
                prayerTime={getCurrentPrayer().time}
                prayerName={getCurrentPrayer().name}
                lang={lang}
                timezone={timezone}
                togglePrayerMode={(isOn: boolean) => setDoNotDisturb(isOn)}
              />
            )}

            {/* Display carousel - will be hidden when countdown is active */}
            <DisplayCarousel
              theme={settings.settings.theme}
              masjidId={displayedMasjidId}
              items={carouselItems}
              loading={!carouselItems}
              autoPlaySpeed={settings.settings.timeBetweenSlideshows * 1000}
              worldClocks={settings.settings.worldClocks}
            />
          </div>
        </div>

        <NewsBanner news={getNewsTexts()} />
      </div>

      {/* Offline Mode Indicator */}
      {isOfflineMode && (
        <div className="absolute z-20 flex items-center justify-center p-2 text-white rounded-lg shadow-lg bottom-14 right-2 bg-red-600/90 backdrop-blur-sm">
          <MdWifiOff className="text-2xl" />
        </div>
      )}

      <div className="absolute z-20 flex flex-col gap-2 bottom-2 left-2">
        <button
          className="p-2 text-4xl transition duration-500 transform rounded-lg bg-primary opacity-10 hover:opacity-100"
          onClick={handleZoomIn}
          title={t.zoomIn}
        >
          <MdZoomIn />
        </button>
        <button
          className="p-2 text-4xl transition duration-500 transform rounded-lg bg-primary opacity-10 hover:opacity-100"
          onClick={handleZoomOut}
          title={t.zoomOut}
        >
          <MdZoomOut />
        </button>
        <button
          className="p-2 text-4xl transition duration-500 transform rounded-lg bg-primary opacity-10 hover:opacity-100"
          onClick={() => {
            if (document.fullscreenElement) {
              document.exitFullscreen()
              setIsFullScreen(false)
            } else {
              document.documentElement.requestFullscreen()
              setIsFullScreen(true)
            }
          }}
          title={isFullScreen ? t.exitFullscreen : t.fullscreen}
        >
          {isFullScreen ? <MdFullscreenExit /> : <MdFullscreen />}
        </button>
      </div>
    </div>
  )
}

export default Signage
