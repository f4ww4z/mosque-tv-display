import moment from "moment-timezone"

export const DEFAULT_TIMEZONE = "Asia/Kuala_Lumpur"

/** The moment an "HH:mm" prayer time happens today in the masjid's timezone */
export const timeToday = (time: string | undefined, timezone: string) => {
  if (!time) return moment.invalid()

  const [hour, minute] = time.split(":").map(Number)
  return moment()
    .tz(timezone)
    .hour(hour)
    .minute(minute)
    .second(0)
    .millisecond(0)
}
