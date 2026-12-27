"use client"

import { setUiLang, UiLang, useT, useUiLang } from "lib/i18n"

const languages: { value: UiLang; label: string }[] = [
  { value: "ms", label: "Melayu" },
  { value: "id", label: "Indonesia" },
]

/** Switches the language of the admin and login pages */
const LanguageSwitcher = ({ className = "" }: { className?: string }) => {
  const t = useT()
  const lang = useUiLang()

  return (
    <select
      aria-label={t.nav.language}
      title={t.nav.language}
      className={`px-2 py-1 text-base text-white rounded-lg bg-primary-dark ${className}`}
      value={lang}
      onChange={(e) => setUiLang(e.target.value as UiLang)}
    >
      {languages.map((language) => (
        <option
          key={language.value}
          value={language.value}
        >
          {language.label}
        </option>
      ))}
    </select>
  )
}

export default LanguageSwitcher
