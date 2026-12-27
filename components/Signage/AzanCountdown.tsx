"use client"

import { SignageLang } from "lib/i18n/core"
import signage from "lib/i18n/signage"
import moment from "moment-timezone"
import { useEffect, useState } from "react"
import { PrayerName } from "types/azan"
import { timeToday } from "./time"

const AzanCountdown = ({
  theme,
  minutesBeforeAzan,
  nextPrayerTime,
  nextPrayerKey,
  onAzanTimeReached,
  lang,
  timezone,
}: {
  theme: string
  minutesBeforeAzan: number
  nextPrayerTime?: string // in "HH:mm" format
  nextPrayerKey?: PrayerName
  onAzanTimeReached?: (prayerKey: PrayerName) => void
  lang: SignageLang
  timezone: string
}) => {
  const [secondsLeft, setSecondsLeft] = useState<number>(-1)
  const [isCountdownActive, setIsCountdownActive] = useState<boolean>(false)
  const [hasTriggeredAzan, setHasTriggeredAzan] = useState<boolean>(false)

  const getTimeLeftFormatted = () => {
    if (secondsLeft <= 0) {
      return null
    }

    const minutes = Math.floor(secondsLeft / 60)
    const seconds = secondsLeft % 60

    return { minutes, seconds }
  }

  useEffect(() => {
    if (!nextPrayerTime) {
      return
    }

    const interval = setInterval(() => {
      const secondsUntilPrayer = timeToday(nextPrayerTime, timezone).diff(
        moment(),
        "seconds"
      )

      setSecondsLeft(secondsUntilPrayer)

      // Check if we should show countdown (within X minutes before Azan)
      const shouldShowCountdown =
        secondsUntilPrayer > 0 && secondsUntilPrayer <= minutesBeforeAzan * 60

      setIsCountdownActive(shouldShowCountdown)

      // Trigger azan announcement when countdown reaches 0
      // Only trigger if we have valid prayer data (positive secondsUntilPrayer before it reaches 0)
      if (
        secondsUntilPrayer <= 0 &&
        secondsUntilPrayer > -60 && // Within 1 minute after azan time to prevent false triggers
        !hasTriggeredAzan &&
        onAzanTimeReached &&
        nextPrayerKey &&
        nextPrayerTime // Ensure we have valid prayer time data
      ) {
        setHasTriggeredAzan(true)
        onAzanTimeReached(nextPrayerKey)
      }

      // Reset trigger for next prayer
      if (secondsUntilPrayer > minutesBeforeAzan * 60) {
        setHasTriggeredAzan(false)
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [
    nextPrayerTime,
    minutesBeforeAzan,
    hasTriggeredAzan,
    onAzanTimeReached,
    nextPrayerKey,
    timezone,
  ])

  if (!isCountdownActive || !nextPrayerKey) {
    return null
  }

  const timeLeft = getTimeLeftFormatted()

  if (!timeLeft) {
    return null
  }

  return (
    <div
      className={`absolute inset-0 z-10 w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-${theme}-darker via-${theme}-dark to-${theme}-darker`}
    >
      <div
        className={`flex flex-col items-center justify-center gap-8 p-12 border-8 border-white rounded-3xl shadow-2xl bg-${theme}-dark/50 backdrop-blur-sm`}
      >
        {/* Title */}
        <div className="text-center">
          <p
            className={`text-8xl font-black text-${theme}-lighter uppercase tracking-wide drop-shadow-lg`}
          >
            {signage[lang].azan(signage[lang].prayers[nextPrayerKey])}
          </p>
        </div>

        {/* Countdown Display */}
        <div className="flex items-center justify-center gap-8 mt-8 flex-nowrap">
          <div className="flex items-center gap-6">
            {/* Minutes */}
            <div className="flex flex-col items-center">
              <div
                className={`bg-white rounded-2xl shadow-2xl px-12 py-8 min-w-[200px] border-4 border-${theme}-lighter`}
              >
                <span
                  className={`font-mono text-[10rem] font-black leading-none text-${theme}-darker`}
                >
                  {String(timeLeft.minutes).padStart(2, "0")}
                </span>
              </div>
            </div>

            {/* Separator */}
            <span className="text-[10rem] font-black text-white leading-none mb-16">
              :
            </span>

            {/* Seconds */}
            <div className="flex flex-col items-center">
              <div
                className={`bg-white rounded-2xl shadow-2xl px-12 py-8 min-w-[200px] border-4 border-${theme}-lighter`}
              >
                <span
                  className={`font-mono text-[10rem] font-black leading-none text-${theme}-darker`}
                >
                  {String(timeLeft.seconds).padStart(2, "0")}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AzanCountdown
