"use client"

import Asterisk from "components/Asterisk"
import LoadingIndicator from "components/LoadingIndicator"
import PrayerLocationFields from "components/PrayerLocationFields"
import fetchJson from "lib/fetchJson"
import adminMasjids from "lib/i18n/adminMasjids"
import { errorText } from "lib/i18n/errorText"
import { useT } from "lib/i18n/useT"
import { suggestPassword } from "lib/password"
import { getMethodCountry, PRAYER_METHODS_BY_COUNTRY } from "lib/prayerMethods"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { FormEvent, HTMLInputTypeAttribute, useEffect, useState } from "react"
import PhoneInput from "react-phone-number-input"
import { toast } from "react-toastify"
import {
  AdminMasjidCreateRequest,
  AdminMasjidRequest,
  AdminMasjidResponse,
} from "types/masjid"

const inputClassName = "w-full px-4 py-2 text-lg bg-primary-light rounded-xl"

const emptyMasjid: AdminMasjidRequest = {
  type: "MASJID",
  name: "",
  registrationNumber: "",
  email: "",
  phone: "",
  address: "",
  postalCode: "",
  location: null,
}

const emptyAdmin: AdminMasjidCreateRequest["admin"] = {
  fullName: "",
  email: "",
  phoneNumber: "",
  password: "",
}

const Field = ({
  id,
  label,
  required,
  type = "text",
  value,
  onChange,
  maxLength,
  autoComplete,
}: {
  id: string
  label: string
  required?: boolean
  type?: HTMLInputTypeAttribute
  value: string
  onChange: (value: string) => void
  maxLength?: number
  autoComplete?: string
}) => (
  <div className="flex flex-col w-full gap-1">
    <label
      htmlFor={id}
      className="text-lg font-semibold"
    >
      {label}&nbsp;{required && <Asterisk />}
    </label>
    <input
      id={id}
      type={type}
      required={required}
      maxLength={maxLength}
      autoComplete={autoComplete}
      className={inputClassName}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </div>
)

/** Creates a masjid, or edits the one given by masjidId (superadmin only) */
const MasjidForm = ({ masjidId }: { masjidId?: string }) => {
  const t = useT(adminMasjids)
  const router = useRouter()

  const [loading, setLoading] = useState(!!masjidId)
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const [masjid, setMasjid] = useState<AdminMasjidRequest>(emptyMasjid)
  const [country, setCountry] = useState("Malaysia")
  const [addAdmin, setAddAdmin] = useState(false)
  const [admin, setAdmin] = useState(emptyAdmin)

  const update = (changes: Partial<AdminMasjidRequest>) =>
    setMasjid((current) => ({ ...current, ...changes }))

  const fetchData = async () => {
    try {
      const data = await fetchJson<AdminMasjidResponse>(
        `/api/admin/masjids/${masjidId}`
      )
      setMasjid({
        type: data.type,
        name: data.name,
        registrationNumber: data.registrationNumber ?? "",
        email: data.email,
        phone: data.phone,
        address: data.address,
        postalCode: data.postalCode,
        location: data.location,
      })
      setCountry(getMethodCountry(data.prayerMethod))
      setLoading(false)
    } catch (error) {
      toast.error(errorText(error.data ?? error, t.loadError))
      router.push("/admin/masjids")
    }
  }

  useEffect(() => {
    if (masjidId) {
      fetchData()
    }
  }, [masjidId])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMessage("")
    setSaving(true)

    const body: AdminMasjidCreateRequest = {
      ...masjid,
      admin: !masjidId && addAdmin ? admin : undefined,
    }

    try {
      await fetchJson(
        masjidId ? `/api/admin/masjids/${masjidId}` : "/api/admin/masjids",
        {
          method: masjidId ? "PUT" : "POST",
          body: JSON.stringify(body),
        }
      )

      toast.success(masjidId ? t.updated : t.created)
      router.push("/admin/masjids")
    } catch (error) {
      const message = errorText(error.data ?? error, t.saveError)
      toast.error(message)
      setErrorMessage(message)
      setSaving(false)
    }
  }

  if (loading) {
    return <LoadingIndicator />
  }

  const phoneCountry = country === "Indonesia" ? "ID" : "MY"

  return (
    <div className="flex flex-col w-full lg:max-w-xl">
      <h1 className="mb-6 text-4xl font-bold">
        {masjidId ? t.editHeading : t.createHeading}
      </h1>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col w-full gap-3 py-4"
      >
        {errorMessage && (
          <div className="w-full my-4 text-lg font-bold text-center text-error-light">
            {errorMessage}
          </div>
        )}

        <fieldset className="flex flex-wrap w-full gap-4">
          <legend className="text-lg font-semibold">
            {t.type}&nbsp;
            <Asterisk />
          </legend>
          {(["MASJID", "SURAU", "MUSHOLA"] as const).map((type) => (
            <label
              key={type}
              className="flex items-center gap-2"
            >
              <input
                type="radio"
                name="masjidType"
                className="w-5 h-5"
                checked={masjid.type === type}
                onChange={() => update({ type })}
              />
              {t.types[type]}
            </label>
          ))}
        </fieldset>

        <Field
          id="name"
          label={t.name}
          required
          value={masjid.name}
          onChange={(name) => update({ name })}
        />

        <Field
          id="registrationNumber"
          label={t.registrationNumber}
          value={masjid.registrationNumber}
          onChange={(registrationNumber) => update({ registrationNumber })}
        />

        <Field
          id="email"
          label={t.email}
          type="email"
          value={masjid.email}
          onChange={(email) => update({ email })}
        />

        <div className="flex flex-col w-full gap-1">
          <label
            htmlFor="phone"
            className="text-lg font-semibold"
          >
            {t.phone}
          </label>
          <PhoneInput
            key={phoneCountry}
            id="phone"
            defaultCountry={phoneCountry}
            international
            className={inputClassName}
            value={masjid.phone}
            onChange={(phone) => update({ phone: phone ?? "" })}
          />
        </div>

        <div className="flex flex-col w-full gap-1">
          <label
            htmlFor="address"
            className="text-lg font-semibold"
          >
            {t.address}&nbsp;
            <Asterisk />
          </label>
          <textarea
            id="address"
            required
            className={inputClassName}
            value={masjid.address}
            onChange={(e) => update({ address: e.target.value })}
          />
        </div>

        <fieldset className="flex flex-wrap w-full gap-4">
          <legend className="text-lg font-semibold">
            {t.country}&nbsp;
            <Asterisk />
          </legend>
          {Object.keys(PRAYER_METHODS_BY_COUNTRY).map((name) => (
            <label
              key={name}
              className="flex items-center gap-2"
            >
              <input
                type="radio"
                name="country"
                className="w-5 h-5"
                checked={country === name}
                onChange={() => setCountry(name)}
              />
              {name}
            </label>
          ))}
        </fieldset>

        <PrayerLocationFields
          country={country}
          value={masjid.location}
          onChange={(location) => update({ location })}
        />

        <Field
          id="postalCode"
          label={t.postalCode}
          required
          maxLength={5}
          value={masjid.postalCode}
          onChange={(postalCode) => update({ postalCode })}
        />

        {!masjidId && (
          <>
            <label className="flex items-center gap-2 mt-4 text-lg font-semibold">
              <input
                type="checkbox"
                className="w-5 h-5"
                checked={addAdmin}
                onChange={(e) => setAddAdmin(e.target.checked)}
              />
              {t.addAdmin}
            </label>

            {addAdmin && (
              <>
                <Field
                  id="adminName"
                  label={t.adminName}
                  required
                  value={admin.fullName}
                  onChange={(fullName) => setAdmin({ ...admin, fullName })}
                />
                <Field
                  id="adminEmail"
                  label={t.adminEmail}
                  type="email"
                  required
                  autoComplete="off"
                  value={admin.email}
                  onChange={(email) => setAdmin({ ...admin, email })}
                />
                <div className="flex flex-col w-full gap-1">
                  <label
                    htmlFor="adminPhone"
                    className="text-lg font-semibold"
                  >
                    {t.adminPhone}&nbsp;
                    <Asterisk />
                  </label>
                  <PhoneInput
                    key={phoneCountry}
                    id="adminPhone"
                    defaultCountry={phoneCountry}
                    international
                    className={inputClassName}
                    value={admin.phoneNumber}
                    onChange={(phoneNumber) =>
                      setAdmin((current) => ({
                        ...current,
                        phoneNumber: phoneNumber ?? "",
                      }))
                    }
                  />
                </div>
                <Field
                  id="adminPassword"
                  label={t.adminPassword}
                  required
                  autoComplete="off"
                  value={admin.password}
                  onChange={(password) => setAdmin({ ...admin, password })}
                />
                <button
                  type="button"
                  className="self-start px-4 py-2 font-semibold transition bg-gray/20 hover:bg-gray/50 rounded-xl"
                  onClick={() =>
                    setAdmin({
                      ...admin,
                      password: suggestPassword(masjid.name),
                    })
                  }
                >
                  {t.suggestPassword}
                </button>
                <p className="text-sm">{t.passwordHint}</p>
              </>
            )}
          </>
        )}

        <div className="flex gap-2 mt-4">
          <Link
            href="/admin/masjids"
            className="flex items-center justify-center w-full py-2 text-lg font-semibold transition bg-gray/20 hover:bg-gray/50 rounded-xl"
          >
            {t.back}
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center justify-center w-full py-2 text-lg font-semibold transition bg-accent-dark hover:bg-accent-dark/80 rounded-xl disabled:bg-gray"
          >
            {saving ? <LoadingIndicator /> : t.save}
          </button>
        </div>
      </form>
    </div>
  )
}

export default MasjidForm
