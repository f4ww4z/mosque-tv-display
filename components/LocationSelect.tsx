"use client"

import type { PrayerMethod } from "@prisma/client"
import fetchJson from "lib/fetchJson"
import adminMasjids from "lib/i18n/adminMasjids"
import { errorText } from "lib/i18n/errorText"
import { useT } from "lib/i18n/useT"
import { useEffect, useRef, useState } from "react"
import AsyncSelect from "react-select/async"
import { toast } from "react-toastify"
import { LocationOption, LocationsResponse, LocationValue } from "types/masjid"

const DEBOUNCE_MS = 400

const optionValue = (location: LocationValue): string => {
  switch (location.method) {
    case "JAKIM":
      return `jakim:${location.cityId}`
    case "KEMENAG":
      return `kemenag:${location.kemenagCityId}`
    default:
      return `khgt:${location.latitude},${location.longitude}`
  }
}

const toOption = (location: LocationValue): LocationOption => ({
  value: optionValue(location),
  label: location.label,
  location,
})

const LocationSelect = ({
  source,
  value,
  onChange,
  inputId,
}: {
  source: PrayerMethod
  value: LocationValue | null
  onChange: (v: LocationValue | null) => void
  inputId?: string
}) => {
  const t = useT(adminMasjids).location
  const [khgtUnavailable, setKhgtUnavailable] = useState(false)
  const [kemenagUnavailable, setKemenagUnavailable] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>()

  useEffect(() => () => clearTimeout(timer.current), [])

  // Only the last call within the debounce window is resolved; react-select
  // ignores the results of superseded requests
  const loadOptions = (query: string) =>
    new Promise<LocationOption[]>((resolve) => {
      const load = async () => {
        try {
          const data = await fetchJson<LocationsResponse>(
            `/api/locations?source=${source}&q=${encodeURIComponent(query)}`
          )
          setKhgtUnavailable(data.khgtUnavailable)
          setKemenagUnavailable(data.kemenagUnavailable)
          resolve(data.groups.flatMap((group) => group.options))
        } catch (error) {
          toast.error(errorText(error.data ?? error, t.loadError))
          resolve([])
        }
      }

      clearTimeout(timer.current)
      // the default options are not debounced: typing would cancel them for good
      if (query) timer.current = setTimeout(load, DEBOUNCE_MS)
      else load()
    })

  return (
    <div className="flex flex-col w-full gap-1">
      <AsyncSelect<LocationOption, false>
        instanceId={inputId ?? "location"}
        inputId={inputId}
        className="w-full text-lg text-white border-none bg-primary-light rounded-xl"
        loadOptions={loadOptions}
        defaultOptions
        isClearable
        placeholder={t.placeholder[source]}
        loadingMessage={() => t.loading}
        noOptionsMessage={({ inputValue }) =>
          source === "MUHAMMADIYAH" && inputValue.trim().length < 3
            ? t.hint.MUHAMMADIYAH
            : t.noResults
        }
        value={value ? toOption(value) : null}
        onChange={(selected) => onChange(selected?.location ?? null)}
        styles={{
          control: (base, state) => ({
            ...base,
            backgroundColor: "#1C5153",
            borderRadius: "0.75rem",
            borderColor: state.isFocused ? "#188D92" : "#1C5153",
            minHeight: "3rem",
          }),
          input: (base) => ({ ...base, color: "white" }),
          singleValue: (base) => ({ ...base, color: "white" }),
          placeholder: (base) => ({ ...base, color: "#c7c7c7" }),
          menu: (base) => ({
            ...base,
            backgroundColor: "#133D3E",
            zIndex: 20,
          }),
          option: (base, state) => ({
            ...base,
            backgroundColor: state.isFocused ? "#188D92" : "#1C5153",
            color: "white",
          }),
        }}
      />
      <p className="text-sm text-gray-lighter">{t.hint[source]}</p>
      {kemenagUnavailable && (
        <p className="text-sm text-error-light">{t.kemenagUnavailable}</p>
      )}
      {khgtUnavailable && (
        <p className="text-sm text-error-light">{t.khgtUnavailable}</p>
      )}
    </div>
  )
}

export default LocationSelect
