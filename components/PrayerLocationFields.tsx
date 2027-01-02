"use client"

import Asterisk from "components/Asterisk"
import LocationSelect from "components/LocationSelect"
import { useT } from "lib/i18n/useT"
import {
  getMethodCountry,
  METHOD_DISPLAY_NAMES,
  PRAYER_METHODS_BY_COUNTRY,
} from "lib/prayerMethods"
import type { PrayerMethod } from "@prisma/client"
import { useEffect, useRef, useState } from "react"
import { LocationValue } from "types/masjid"

/** The prayer time source of a country and the location within that source */
const PrayerLocationFields = ({
  country,
  value,
  onChange,
}: {
  country: string
  value: LocationValue | null
  onChange: (v: LocationValue | null) => void
}) => {
  const t = useT().settings
  const sources = PRAYER_METHODS_BY_COUNTRY[country] ?? []
  const [chosen, setChosen] = useState<PrayerMethod>(
    value?.method ?? sources[0]
  )
  const picks = useRef<Partial<Record<PrayerMethod, LocationValue>>>({})
  const lastMethods = useRef<Record<string, PrayerMethod>>({})
  const previousCountry = useRef(country)

  // a value of this country decides the source, also when it is (re)loaded
  const current =
    value && getMethodCountry(value.method) === country ? value : null
  const method =
    current?.method ?? (sources.includes(chosen) ? chosen : sources[0])

  useEffect(() => {
    if (value) picks.current[value.method] = value
  }, [value])

  useEffect(() => {
    if (previousCountry.current !== country) {
      previousCountry.current = country
      const restored = lastMethods.current[country] ?? sources[0]
      setChosen(restored)
      onChange(picks.current[restored] ?? null)
      return
    }

    lastMethods.current[country] = method
    if (value && !current) onChange(null)
  }, [country, value, method])

  return (
    <>
      <fieldset className="flex flex-wrap w-full gap-4">
        <legend className="text-lg font-semibold">
          {t.prayerSource}&nbsp;
          <Asterisk />
        </legend>
        {sources.map((source) => (
          <label
            key={source}
            className="flex items-center gap-2"
          >
            <input
              type="radio"
              name="prayerSource"
              className="w-5 h-5"
              checked={method === source}
              onChange={() => {
                setChosen(source)
                onChange(picks.current[source] ?? null)
              }}
            />
            {METHOD_DISPLAY_NAMES[source]}
          </label>
        ))}
      </fieldset>

      <div className="flex flex-col w-full gap-1">
        <label
          htmlFor="location"
          className="text-lg font-semibold"
        >
          {t.location}&nbsp;
          <Asterisk />
        </label>
        <LocationSelect
          key={method}
          source={method}
          inputId="location"
          value={current}
          onChange={(location) => {
            // a cleared pick must not come back after switching sources
            if (!location) delete picks.current[method]
            setChosen(method)
            onChange(location)
          }}
        />
      </div>
    </>
  )
}

export default PrayerLocationFields
