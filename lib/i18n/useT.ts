"use client"

import { useSyncExternalStore } from "react"
import admin, { AdminMessages } from "./admin"
import { Dictionary, getUiLang, UI_LANG_STORAGE_KEY, UiLang } from "./core"

const CHANGE_EVENT = "ptm-ui-lang-change"

const subscribe = (onChange: () => void) => {
  window.addEventListener(CHANGE_EVENT, onChange)
  window.addEventListener("storage", onChange)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange)
    window.removeEventListener("storage", onChange)
  }
}

const getServerSnapshot = (): UiLang => "ms"

export const setUiLang = (lang: UiLang) => {
  try {
    localStorage.setItem(UI_LANG_STORAGE_KEY, lang)
  } catch (error) {
    console.error("Failed to save language:", error)
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

/**
 * Current admin UI language. Server render and hydration use "ms", then React
 * re-renders with the stored language, so there is no hydration mismatch.
 */
export const useUiLang = (): UiLang =>
  useSyncExternalStore(subscribe, getUiLang, getServerSnapshot)

/**
 * `useT()` returns the shared admin messages in the current language.
 * `useT(dictionary)` does the same for any other `{ ms, id }` dictionary.
 */
export function useT(): AdminMessages
export function useT<T>(dictionary: Dictionary<T>): T
export function useT<T>(dictionary?: Dictionary<T>) {
  const lang = useUiLang()
  return dictionary ? dictionary[lang] : admin[lang]
}
