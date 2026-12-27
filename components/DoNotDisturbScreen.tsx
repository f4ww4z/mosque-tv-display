import { SignageLang } from "lib/i18n/core"
import signage from "lib/i18n/signage"
import moment from "moment-timezone"
import Image from "next/image"
import { useEffect, useState } from "react"

const DoNotDisturbScreen = ({
  onClick,
  lang = "ms",
  timezone = "Asia/Kuala_Lumpur",
}: {
  onClick?: () => void
  lang?: SignageLang
  timezone?: string
}) => {
  const [time, setTime] = useState(new Date())

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(new Date())
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div
      onClick={onClick}
      className="fixed inset-0 z-50 flex items-center justify-center w-screen h-screen text-gray-300 bg-black"
    >
      <p className="absolute w-full text-2xl font-semibold text-center bottom-14 z-10">
        {moment(time).tz(timezone).format("HH:mm")}
      </p>
      <Image
        src="/mode solat.png"
        alt={signage[lang].doNotDisturbAlt}
        fill
        className="object-cover"
        unoptimized
      />
    </div>
  )
}

export default DoNotDisturbScreen
