import { translateApiError } from "./apiErrors"
import { getUiLang } from "./core"

// The API sends these as bare codes, so Malay needs a text for them too
const MALAY_CODES: Record<string, string> = {
  JAKIM_DOWN: "JAKIM tidak dapat dicapai. Sila cuba lagi nanti.",
  PRAYER_SOURCE_DOWN:
    "Sumber waktu solat tidak dapat dicapai. Sila cuba lagi nanti.",
}

/**
 * Text to show for a caught error (FetchError, Error or a `{ error }` body),
 * in the admin UI language. Falls back when there is no message.
 */
export const errorText = (error: any, fallback: string): string => {
  const message: string | undefined = error?.message || error?.error
  if (!message) return fallback
  return MALAY_CODES[message] && getUiLang() === "ms"
    ? MALAY_CODES[message]
    : translateApiError(message, getUiLang())
}
