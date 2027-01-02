"use client"

import { ZoomAndFade } from "components/Animations"
import Asterisk from "components/Asterisk"
import LoadingIndicator from "components/LoadingIndicator"
import PrayerLocationFields from "components/PrayerLocationFields"
import { getJWTToken } from "lib/auth"
import fetchJson from "lib/fetchJson"
import { errorText, getUiLang, UI_LANG_HEADER, useT } from "lib/i18n"
import { toSentenceCase } from "lib/string"
import Image from "next/image"
import { FormEvent, useEffect, useState } from "react"
import { FaPlus, FaTrash, FaUpload } from "react-icons/fa"
import { toast } from "react-toastify"
import {
  LocationValue,
  MasjidSettingsResponse,
  MasjidSettingsUpdateRequest,
} from "types/masjid"

const themeColors = ["teal", "gold", "magenta", "blue"]

const MasjidSettings = ({ id }: { id: string }) => {
  const t = useT()
  const [loading, setLoading] = useState<boolean>(true)
  const [loadingSubmit, setLoadingSubmit] = useState<boolean>(false)
  const [errorMessage, setErrorMessage] = useState<string>("")
  const [loadedSettings, setLoadedSettings] = useState<MasjidSettingsResponse>()
  const [settings, setSettings] = useState<MasjidSettingsUpdateRequest>()
  const [newsTexts, setNewsTexts] = useState<string[]>([])
  const [location, setLocation] = useState<LocationValue | null>(null)
  const [uploadingLogo, setUploadingLogo] = useState<boolean>(false)
  const [logoFile, setLogoFile] = useState<File | null>(null)

  const fetchData = async () => {
    setLoading(true)

    if (!id) {
      return
    }

    try {
      const data = await fetchJson<MasjidSettingsResponse>(
        `/api/masjid/${id}/settings`
      )

      setLoadedSettings(data)
      setSettings(data.settings)
      setNewsTexts(data.settings.newsTexts)
      setLocation(data.location)
    } catch (error) {
      toast.error(errorText(error, t.settings.loadError))
    }

    setLoading(false)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMessage("")
    setLoadingSubmit(true)

    try {
      if (!location) {
        throw new Error(t.settings.locationRequired)
      }

      const body: MasjidSettingsUpdateRequest = {
        ...settings,
        newsTexts,
      }
      setSettings(body)

      await fetchJson(`/api/masjid/${id}/settings`, {
        method: "PUT",
        body: JSON.stringify({ ...body, location }),
      })

      toast.success(t.settings.updated)
      await fetchData()
    } catch (error) {
      toast.error(errorText(error, t.settings.updateError))
      setErrorMessage(errorText(error, t.settings.updateError))
    }

    setLoadingSubmit(false)
  }

  const handleLogoUpload = async () => {
    if (!logoFile) {
      toast.error(t.settings.chooseLogo)
      return
    }

    setUploadingLogo(true)

    try {
      const formData = new FormData()
      formData.append("file", logoFile)

      const token = getJWTToken()

      if (!token) {
        throw new Error(t.common.loginAgain)
      }

      await fetch(`/api/masjid/${id}/logo`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          [UI_LANG_HEADER]: getUiLang(),
        },
        body: formData,
      })

      toast.success(t.settings.logoUploaded)
      setLogoFile(null)
      await fetchData()
    } catch (error) {
      toast.error(errorText(error, t.settings.logoUploadError))
    }

    setUploadingLogo(false)
  }

  const handleLogoDelete = async () => {
    if (!settings?.logoFilename) {
      return
    }

    if (!confirm(t.settings.confirmDeleteLogo)) {
      return
    }

    try {
      await fetchJson(`/api/masjid/${id}/logo`, {
        method: "DELETE",
      })

      toast.success(t.settings.logoDeleted)
      await fetchData()
    } catch (error) {
      toast.error(errorText(error, t.settings.logoDeleteError))
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  return (
    <div className="flex flex-col w-full lg:max-w-xl">
      {loading ? (
        <div className="w-full h-screen">
          <LoadingIndicator />
        </div>
      ) : (
        <>
          <ZoomAndFade
            triggerOnce
            className="w-full"
          >
            <p className="mb-6 text-4xl font-bold">
              {t.settings.heading}&nbsp;
              {toSentenceCase(`${loadedSettings?.type}`)}
              &nbsp;{loadedSettings?.name}
            </p>
          </ZoomAndFade>
          <ZoomAndFade
            triggerOnce
            className="w-full lg:max-w-xl"
          >
            <form
              onSubmit={handleSubmit}
              className="flex flex-col w-full gap-3 py-4 border-white rounded-lg drop-shadow-lg"
            >
              {errorMessage && (
                <div className="w-full my-4 text-lg font-bold text-center text-error-light rounded-xl">
                  {errorMessage}
                </div>
              )}

              {loadedSettings && (
                <PrayerLocationFields
                  country={loadedSettings.country}
                  value={location}
                  onChange={setLocation}
                />
              )}

              <div className="flex flex-col w-full gap-1">
                <label
                  htmlFor="themeColors"
                  className="text-lg font-semibold"
                >
                  {t.settings.theme}&nbsp;
                  <Asterisk />
                </label>

                <div className="flex flex-wrap gap-3">
                  {themeColors.map((color) => (
                    <div
                      key={color}
                      className="flex items-center gap-2 flex-nowrap"
                    >
                      <input
                        type="radio"
                        className="w-5 h-5"
                        name="themeColors"
                        id={color}
                        checked={settings?.theme === color}
                        onChange={() =>
                          setSettings({ ...settings, theme: color })
                        }
                      />
                      <label htmlFor={color}>{t.settings.themes[color]}</label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col w-full gap-1">
                <label
                  htmlFor="logo"
                  className="text-lg font-semibold"
                >
                  {t.settings.logo} {toSentenceCase(`${loadedSettings?.type}`)}
                </label>
                <p className="text-sm text-gray-400">{t.settings.logoHint}</p>

                {settings?.logoFilename ? (
                  <div className="flex flex-col gap-2 mt-2">
                    <Image
                      src={`/api/masjid/${id}/logo/${settings.logoFilename}`}
                      alt="Logo"
                      width={200}
                      height={200}
                      className="object-contain bg-white rounded-lg p-2"
                    />
                    <button
                      type="button"
                      onClick={handleLogoDelete}
                      className="flex items-center justify-center gap-2 px-4 py-2 text-lg transition bg-error-light hover:bg-error-light/80 rounded-xl w-fit"
                    >
                      <FaTrash />
                      {t.settings.deleteLogo}
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 mt-2">
                    <input
                      type="file"
                      id="logo"
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setLogoFile(e.target.files[0])
                        }
                      }}
                      className="w-full px-4 py-2 text-lg bg-primary-light rounded-xl"
                    />
                    {logoFile && (
                      <button
                        type="button"
                        onClick={handleLogoUpload}
                        disabled={uploadingLogo}
                        className="flex items-center justify-center gap-2 px-4 py-2 text-lg transition bg-accent-dark hover:bg-accent-dark/80 rounded-xl w-fit disabled:bg-gray"
                      >
                        {uploadingLogo ? (
                          <LoadingIndicator />
                        ) : (
                          <>
                            <FaUpload />
                            {t.settings.uploadLogo}
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-col w-full gap-1">
                <label
                  htmlFor="language"
                  className="text-lg font-semibold"
                >
                  {t.settings.language}&nbsp;
                  <Asterisk />
                </label>

                <div className="flex flex-wrap w-full gap-4">
                  <div className="flex items-center gap-2 flex-nowrap">
                    <input
                      type="radio"
                      className="w-5 h-5"
                      name="language"
                      id="ms"
                      checked={settings?.language === "ms"}
                      onChange={() =>
                        setSettings({ ...settings, language: "ms" })
                      }
                    />
                    <label htmlFor="ms">Melayu</label>
                  </div>
                  <div className="flex items-center gap-2 flex-nowrap">
                    <input
                      type="radio"
                      className="w-5 h-5"
                      name="language"
                      id="en"
                      checked={settings?.language === "en"}
                      onChange={() =>
                        setSettings({ ...settings, language: "en" })
                      }
                    />
                    <label htmlFor="en">English</label>
                  </div>
                  <div className="flex items-center gap-2 flex-nowrap">
                    <input
                      type="radio"
                      className="w-5 h-5"
                      name="language"
                      id="id"
                      checked={settings?.language === "id"}
                      onChange={() =>
                        setSettings({ ...settings, language: "id" })
                      }
                    />
                    <label htmlFor="id">Indonesia</label>
                  </div>
                </div>
              </div>

              <div className="flex flex-col w-full gap-1">
                <label
                  htmlFor="clockHourFormat"
                  className="text-lg font-semibold"
                >
                  {t.settings.clockFormat}&nbsp;
                  <Asterisk />
                </label>

                <div className="flex flex-wrap w-full gap-4">
                  <div className="flex items-center gap-2 flex-nowrap">
                    <input
                      type="radio"
                      className="w-5 h-5"
                      name="clockHourFormat"
                      id="24hour"
                      checked={settings?.clockHourFormat === 24}
                      onChange={() =>
                        setSettings({ ...settings, clockHourFormat: 24 })
                      }
                    />
                    <label htmlFor="24hour">{t.settings.hours24}</label>
                  </div>
                  <div className="flex items-center gap-2 flex-nowrap">
                    <input
                      type="radio"
                      className="w-5 h-5"
                      name="clockHourFormat"
                      id="12hour"
                      checked={settings?.clockHourFormat === 12}
                      onChange={() =>
                        setSettings({ ...settings, clockHourFormat: 12 })
                      }
                    />
                    <label htmlFor="12hour">{t.settings.hours12}</label>
                  </div>
                </div>
              </div>

              <div className="flex flex-col w-full gap-1">
                <label
                  htmlFor="azanSound"
                  className="text-lg font-semibold"
                >
                  {t.settings.azanSound}&nbsp;
                  <Asterisk />
                </label>

                <div className="flex flex-wrap w-full gap-4">
                  <div className="flex items-center gap-2 flex-nowrap">
                    <input
                      type="radio"
                      className="w-5 h-5"
                      name="azanSound"
                      id="notif1"
                      checked={
                        settings?.notifyPrayerTimeSound === "/sounds/notif1.wav"
                      }
                      onChange={() =>
                        setSettings({
                          ...settings,
                          notifyPrayerTimeSound: "/sounds/notif1.wav",
                        })
                      }
                    />
                    <label htmlFor="notif1">{t.settings.bell}</label>
                  </div>
                  <div className="flex items-center gap-2 flex-nowrap">
                    <input
                      type="radio"
                      className="w-5 h-5"
                      name="azanSound"
                      id="azan1"
                      checked={
                        settings?.notifyPrayerTimeSound === "/sounds/azan1.wav"
                      }
                      onChange={() =>
                        setSettings({
                          ...settings,
                          notifyPrayerTimeSound: "/sounds/azan1.wav",
                        })
                      }
                    />
                    <label htmlFor="azan1">{t.settings.azanOne}</label>
                  </div>
                  <div className="flex items-center gap-2 flex-nowrap">
                    <input
                      type="radio"
                      className="w-5 h-5"
                      name="azanSound"
                      id="beep1"
                      checked={
                        settings?.notifyPrayerTimeSound === "/sounds/beep1.wav"
                      }
                      onChange={() =>
                        setSettings({
                          ...settings,
                          notifyPrayerTimeSound: "/sounds/beep1.wav",
                        })
                      }
                    />
                    <label htmlFor="beep1">{t.settings.beep}</label>
                  </div>
                </div>

                {/* Preview sound */}
                <audio
                  controls
                  className="w-full mt-1"
                  src={settings?.notifyPrayerTimeSound}
                >
                  {t.settings.audioUnsupported}
                </audio>
              </div>

              <div className="flex flex-col w-full gap-1">
                <label
                  htmlFor="timeUntilIqamah"
                  className="text-lg font-semibold"
                >
                  {t.settings.iqamah}&nbsp;
                  <Asterisk />
                </label>
                <p className="text-sm text-gray-400">{t.settings.iqamahHint}</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="timeUntilIqamahFajr"
                      className="text-base font-medium"
                    >
                      {t.prayers.fajr}
                    </label>
                    <input
                      id="timeUntilIqamahFajr"
                      type="number"
                      placeholder="15..."
                      className="w-full px-4 py-2 text-lg bg-primary-light rounded-xl"
                      value={settings?.timeUntilIqamahFajr}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          timeUntilIqamahFajr: e.target.valueAsNumber,
                        })
                      }
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="timeUntilIqamahDhuhr"
                      className="text-base font-medium"
                    >
                      {t.prayers.dhuhr}
                    </label>
                    <input
                      id="timeUntilIqamahDhuhr"
                      type="number"
                      placeholder="10..."
                      className="w-full px-4 py-2 text-lg bg-primary-light rounded-xl"
                      value={settings?.timeUntilIqamahDhuhr}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          timeUntilIqamahDhuhr: e.target.valueAsNumber,
                        })
                      }
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="timeUntilIqamahAsr"
                      className="text-base font-medium"
                    >
                      {t.prayers.asr}
                    </label>
                    <input
                      id="timeUntilIqamahAsr"
                      type="number"
                      placeholder="10..."
                      className="w-full px-4 py-2 text-lg bg-primary-light rounded-xl"
                      value={settings?.timeUntilIqamahAsr}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          timeUntilIqamahAsr: e.target.valueAsNumber,
                        })
                      }
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="timeUntilIqamahMaghrib"
                      className="text-base font-medium"
                    >
                      {t.prayers.maghrib}
                    </label>
                    <input
                      id="timeUntilIqamahMaghrib"
                      type="number"
                      placeholder="10..."
                      className="w-full px-4 py-2 text-lg bg-primary-light rounded-xl"
                      value={settings?.timeUntilIqamahMaghrib}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          timeUntilIqamahMaghrib: e.target.valueAsNumber,
                        })
                      }
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="timeUntilIqamahIsha"
                      className="text-base font-medium"
                    >
                      {t.prayers.isha}
                    </label>
                    <input
                      id="timeUntilIqamahIsha"
                      type="number"
                      placeholder="10..."
                      className="w-full px-4 py-2 text-lg bg-primary-light rounded-xl"
                      value={settings?.timeUntilIqamahIsha}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          timeUntilIqamahIsha: e.target.valueAsNumber,
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col w-full gap-1">
                <label
                  htmlFor="timeUntilPrayerEnds"
                  className="text-lg font-semibold"
                >
                  {t.settings.prayerEnds}&nbsp;
                  <Asterisk />
                </label>

                <input
                  id="timeUntilPrayerEnds"
                  type="number"
                  placeholder="15..."
                  className="w-full px-4 py-2 text-lg bg-primary-light rounded-xl"
                  value={settings?.timeUntilPrayerEnds}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      timeUntilPrayerEnds: e.target.valueAsNumber,
                    })
                  }
                />
              </div>

              <div className="flex flex-col w-full gap-1">
                <label
                  htmlFor="minutesBeforeAzanCountdown"
                  className="text-lg font-semibold"
                >
                  {t.settings.azanCountdown}&nbsp;
                  <Asterisk />
                </label>

                <input
                  id="minutesBeforeAzanCountdown"
                  type="number"
                  placeholder="10..."
                  className="w-full px-4 py-2 text-lg bg-primary-light rounded-xl"
                  value={settings?.minutesBeforeAzanCountdown}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      minutesBeforeAzanCountdown: e.target.valueAsNumber,
                    })
                  }
                />
              </div>

              <div className="flex flex-col w-full gap-1">
                <label
                  htmlFor="azanAnnouncementDuration"
                  className="text-lg font-semibold"
                >
                  {t.settings.announcementDuration}&nbsp;
                  <Asterisk />
                </label>

                <input
                  id="azanAnnouncementDuration"
                  type="number"
                  placeholder="5..."
                  className="w-full px-4 py-2 text-lg bg-primary-light rounded-xl"
                  value={settings?.azanAnnouncementDuration}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      azanAnnouncementDuration: e.target.valueAsNumber,
                    })
                  }
                />
              </div>

              <div className="flex flex-col w-full gap-1">
                <label
                  htmlFor="timeBetweenSlideshows"
                  className="text-lg font-semibold"
                >
                  {t.settings.slideDuration}&nbsp;
                  <Asterisk />
                </label>

                <input
                  id="timeBetweenSlideshows"
                  type="number"
                  placeholder="30..."
                  className="w-full px-4 py-2 text-lg bg-primary-light rounded-xl"
                  value={settings?.timeBetweenSlideshows}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      timeBetweenSlideshows: e.target.valueAsNumber,
                    })
                  }
                />
              </div>

              <div className="flex flex-col w-full gap-1">
                <label
                  htmlFor="zoomLevel"
                  className="text-lg font-semibold"
                >
                  {t.settings.zoom}&nbsp;
                  <Asterisk />
                </label>
                <p className="text-sm text-gray-400">{t.settings.zoomHint}</p>

                <input
                  id="zoomLevel"
                  type="number"
                  step="0.05"
                  min="0.5"
                  max="1.5"
                  placeholder="0.85..."
                  className="w-full px-4 py-2 text-lg bg-primary-light rounded-xl"
                  value={settings?.zoomLevel ?? 0.85}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      zoomLevel: e.target.valueAsNumber,
                    })
                  }
                />
              </div>

              {/* News text (a JSON array of strings) */}
              <div className="flex flex-col w-full gap-1">
                <label
                  htmlFor="newsTexts"
                  className="text-lg font-semibold"
                >
                  {t.settings.newsTexts}&nbsp;
                  <Asterisk />
                </label>

                <div className="flex flex-col gap-2 p-3 rounded-xl bg-primary-dark">
                  {newsTexts.map((newsText, index) => (
                    <div
                      key={index}
                      className="relative w-full"
                    >
                      <input
                        id={`newsText-${index}`}
                        type="text"
                        placeholder={t.settings.newsTextPlaceholder}
                        className="w-full py-2 pl-4 pr-10 text-lg bg-primary-light rounded-xl"
                        value={newsText}
                        onChange={(e) =>
                          setNewsTexts(
                            newsTexts.map((t, i) =>
                              i === index ? e.target.value : t
                            )
                          )
                        }
                      />
                      <div
                        title={t.settings.removeNewsText}
                        className="absolute z-10 text-lg transition -translate-y-1/2 right-2 top-1/2 hover:text-accent hover:cursor-pointer"
                        onClick={() => {
                          setNewsTexts(newsTexts.filter((_, i) => i !== index))
                        }}
                      >
                        <FaTrash />
                      </div>
                    </div>
                  ))}
                  <div
                    className="flex items-center self-end gap-2 px-4 py-2 flex-nowrap bg-primary-lighter rounded-xl hover:bg-primary-lighter/70 hover:cursor-pointer"
                    onClick={() => {
                      setNewsTexts([...newsTexts, ""])
                    }}
                  >
                    <span className="text-xl">
                      <FaPlus />
                    </span>
                    {t.settings.addNewsText}
                  </div>
                </div>
              </div>

              <div className="flex gap-2 flex-nowrap">
                <div
                  onClick={() => fetchData()}
                  className="flex items-center justify-center w-full py-2 text-lg font-semibold text-white transition bg-gray/20 hover:bg-gray/50 rounded-xl hover:cursor-pointer"
                >
                  {t.settings.reset}
                </div>
                <button
                  type="submit"
                  className="flex items-center justify-center w-full py-2 text-lg font-semibold text-white transition bg-accent-dark hover:bg-accent-dark/80 rounded-xl disabled:bg-gray"
                  disabled={loadingSubmit}
                >
                  {loadingSubmit ? <LoadingIndicator /> : t.settings.submit}
                </button>
              </div>
            </form>
          </ZoomAndFade>
        </>
      )}
    </div>
  )
}

export default MasjidSettings
