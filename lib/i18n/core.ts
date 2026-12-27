/**
 * Language basics shared by server and client. No React here.
 */

/** Languages of the admin and login UI */
export type UiLang = "ms" | "id"
/** Languages of the TV display (settings.language) */
export type SignageLang = "ms" | "en" | "id"

export const UI_LANG_STORAGE_KEY = "ptm_ui_lang"
export const UI_LANG_HEADER = "X-UI-Lang"

/**
 * A dictionary for the admin UI. `ms` is the source of truth; declare `id` as
 * `const id: typeof ms = {...}` so TypeScript checks it is complete.
 */
export interface Dictionary<T> {
  ms: T
  id: T
}

export const normalizeSignageLang = (lang?: string | null): SignageLang =>
  lang === "en" || lang === "id" ? lang : "ms"

/** The admin UI language saved in this browser (ms on the server) */
export const getUiLang = (): UiLang => {
  if (typeof window === "undefined") return "ms"

  try {
    return localStorage.getItem(UI_LANG_STORAGE_KEY) === "id" ? "id" : "ms"
  } catch {
    return "ms"
  }
}
