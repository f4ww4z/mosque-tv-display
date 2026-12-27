export const DEFAULT_TIMEZONE = "Asia/Kuala_Lumpur"

/**
 * Calendar year of the given instant as seen in the given IANA timezone.
 */
export function getYearInTimezone(
  timezone: string = DEFAULT_TIMEZONE,
  date: Date = new Date()
): number {
  return Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      year: "numeric",
    }).format(date)
  )
}
