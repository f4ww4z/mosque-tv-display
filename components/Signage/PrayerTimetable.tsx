"use client"

import Shimmer from "components/Shimmer"
import { SignageLang } from "lib/i18n/core"
import signage from "lib/i18n/signage"
import moment from "moment-timezone"
import { useEffect, useRef, useState } from "react"
import { PrayerTimeResponse } from "types/prayer"
import { timeToday } from "./time"

const prayerKeys = [
  "fajr",
  "syuruk",
  "dhuhr",
  "asr",
  "maghrib",
  "isha",
] as const

interface PrayerTimeCardProps {
  theme: string
  ptLabel: string
  time: string
  isCurrentPrayer?: boolean
  shouldFlash?: boolean
  loading: boolean
}

const PrayerTimeCard = ({
  theme,
  ptLabel,
  time,
  isCurrentPrayer,
  shouldFlash,
  loading,
}: PrayerTimeCardProps) => {
  return (
    <div
      className={`${isCurrentPrayer ? "text-accent" : "text-white"} flex flex-col items-center px-1.5 py-0.5 border-b-2 border-${theme}-lighter bg-${theme}-dark`}
    >
      <p className="text-lg font-medium">{ptLabel}</p>
      {loading ? (
        <Shimmer h={28} />
      ) : (
        <p
          className={`font-sans text-3xl font-bold transition transform ${isCurrentPrayer && shouldFlash && "animate-ping"}`}
        >
          {time}
        </p>
      )}
    </div>
  )
}

const PrayerTimetable = ({
  theme,
  lang,
  prayerTime,
  azanAudioPath,
  timeUntilIqamah,
  timeUntilPrayerEnds,
  togglePrayerMode,
  timezone,
}: {
  theme: string
  lang: SignageLang
  timezone: string
  prayerTime?: PrayerTimeResponse
  azanAudioPath: string
  timeUntilIqamah: number
  timeUntilPrayerEnds: number
  togglePrayerMode: (on: boolean) => void
}) => {
  const [time, setTime] = useState(new Date())
  const [hasPlayedAudio, setHasPlayedAudio] = useState(false)
  const [shouldFlash, setShouldFlash] = useState(false)

  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    audioRef.current = new Audio(azanAudioPath)
  }, [])

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(new Date())
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!prayerTime || !audioRef.current) {
      return
    }

    // Check if the current time is equal to any of the prayer times
    const currentTime = moment(time).tz(timezone).format("HH:mm")

    for (const key of prayerKeys) {
      if (key === "syuruk") {
        // Skip syuruk as it is not a prayer time
        continue
      }

      const ptTime = prayerTime[key]

      // console.log(`prayer time: ${ptTime}, current time: ${currentTime}`)
      if (ptTime === currentTime) {
        // If the current time is equal to the prayer time, play the notification sound
        if (!hasPlayedAudio) {
          audioRef.current.play()
          setHasPlayedAudio(true)
          setShouldFlash(true)
        }

        // console.log("should flash now: ", shouldFlash)
      }
    }
  }, [time, prayerTime, audioRef.current])

  useEffect(() => {
    if (!hasPlayedAudio) {
      return
    }

    // after 1 minute, reset the shouldFlash and hasPlayedAudio state
    const timeout = setTimeout(() => {
      setHasPlayedAudio(false)
      setShouldFlash(false)
    }, 60000)

    return () => clearTimeout(timeout)
  }, [hasPlayedAudio])

  // Calculate the latest prayer that has passed
  const getCurrentPrayerIndex = () => {
    if (!prayerTime) {
      return 0
    }

    for (let i = prayerKeys.length - 1; i >= 0; i--) {
      // If the prayer has started, return the current prayer
      const ptTime = timeToday(prayerTime[prayerKeys[i]], timezone)
      const hasPrayerStarted = moment(time).isAfter(ptTime)

      if (hasPrayerStarted) {
        return i
      }
    }

    return 0
  }

  return (
    <div className="flex flex-col text-center">
      {prayerKeys.map((key, index) => {
        // A prayer is the current one if its index matches the current prayer index
        const isCurrentPrayer = index === getCurrentPrayerIndex()

        // console.log("should flash: ", shouldFlash)

        return (
          <PrayerTimeCard
            key={index}
            theme={theme}
            ptLabel={signage[lang].prayers[key]}
            time={prayerTime?.[key]}
            isCurrentPrayer={isCurrentPrayer}
            shouldFlash={shouldFlash}
            loading={!prayerTime}
          />
        )
      })}
    </div>
  )
}

export default PrayerTimetable
