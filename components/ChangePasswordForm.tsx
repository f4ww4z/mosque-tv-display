"use client"

import LoadingIndicator from "components/LoadingIndicator"
import { saveJWTToken } from "lib/auth"
import fetchJson from "lib/fetchJson"
import { errorText, useT } from "lib/i18n"
import { FormEvent, useState } from "react"
import { toast } from "react-toastify"
import { ChangePasswordRequest } from "types/user"

const EMPTY: ChangePasswordRequest = {
  oldPassword: "",
  newPassword: "",
  confirmPassword: "",
}

const FIELDS: [keyof ChangePasswordRequest, string][] = [
  ["oldPassword", "current-password"],
  ["newPassword", "new-password"],
  ["confirmPassword", "new-password"],
]

const ChangePasswordForm = () => {
  const { password: t } = useT()

  const [body, setBody] = useState<ChangePasswordRequest>(EMPTY)
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setErrorMessage("")

    if (body.newPassword !== body.confirmPassword) {
      setErrorMessage(t.mismatch)
      return
    }

    setLoading(true)

    try {
      const res = await fetchJson<{ token: string }>("/api/auth/password", {
        method: "POST",
        body: JSON.stringify(body),
      })

      saveJWTToken(res.token)
      setBody(EMPTY)
      setShow(false)
      toast.success(t.changed)
    } catch (error) {
      setErrorMessage(errorText(error, t.error))
    }

    setLoading(false)
  }

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col w-full max-w-lg gap-4"
    >
      <h1 className="text-4xl font-bold">{t.heading}</h1>

      {errorMessage && (
        <div
          role="alert"
          className="p-2 text-lg font-bold text-error-light"
        >
          {errorMessage}
        </div>
      )}

      {FIELDS.map(([field, autoComplete]) => (
        <div
          key={field}
          className="flex flex-col w-full gap-1"
        >
          <label
            htmlFor={field}
            className="text-lg font-semibold"
          >
            {t[field]}
          </label>
          <input
            id={field}
            type={show ? "text" : "password"}
            autoComplete={autoComplete}
            required
            className="w-full px-4 py-2 text-lg bg-primary-light rounded-xl"
            value={body[field]}
            onChange={(e) =>
              setBody((prev) => ({ ...prev, [field]: e.target.value }))
            }
          />
          {field === "newPassword" && (
            <p className="text-sm text-gray-lighter">{t.hint}</p>
          )}
        </div>
      ))}

      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={show}
          onChange={(e) => setShow(e.target.checked)}
        />
        {t.show}
      </label>

      <button
        type="submit"
        disabled={loading}
        className="flex items-center justify-center w-full py-2 text-lg font-semibold transition bg-accent rounded-xl hover:bg-accent/80 disabled:bg-gray disabled:cursor-not-allowed"
      >
        {loading ? <LoadingIndicator /> : t.submit}
      </button>
    </form>
  )
}

export default ChangePasswordForm
