"use client"

import signage from "lib/i18n/signage"
import { SignageLang } from "lib/i18n/core"
import moment from "moment-timezone"
import Image from "next/image"
import { useEffect, useRef, useState } from "react"

const AzanAnnouncement = ({
  theme,
  prayerName,
  duration,
  imagePath,
  onComplete,
  lang,
  timezone,
}: {
  theme: string
  prayerName: string
  duration: number // in seconds
  imagePath?: string
  onComplete: () => void
  lang: SignageLang
  timezone: string
}) => {
  const [time, setTime] = useState(new Date())
  const onCompleteRef = useRef(onComplete)

  // Update ref when onComplete changes
  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(new Date())
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    // Auto-complete after duration
    const timer = setTimeout(() => {
      onCompleteRef.current()
    }, duration * 1000)

    return () => clearTimeout(timer)
  }, [duration]) // Only depend on duration, not onComplete

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center w-screen h-screen text-gray-300 bg-black">
      <p className="absolute w-full text-2xl font-semibold text-center bottom-14 z-10">
        {moment(time).tz(timezone).format("HH:mm")}
      </p>
      <Image
        src={imagePath || "/mode azan.jpg"}
        alt={signage[lang].azanImageAlt}
        fill
        className="object-cover"
        priority
        unoptimized
      />
    </div>
  )
}

export default AzanAnnouncement
