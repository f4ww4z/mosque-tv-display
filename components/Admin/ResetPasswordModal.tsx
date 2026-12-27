"use client"

import LoadingIndicator from "components/LoadingIndicator"
import Modal from "components/Modal"
import fetchJson from "lib/fetchJson"
import adminMasjids from "lib/i18n/adminMasjids"
import { errorText } from "lib/i18n/errorText"
import { useT } from "lib/i18n/useT"
import { suggestPassword } from "lib/password"
import { FormEvent, useState } from "react"
import { toast } from "react-toastify"
import { AdminMasjidAdmin } from "types/masjid"

export interface ResetPasswordTarget {
  admin: AdminMasjidAdmin
  masjidName: string
}

const ResetPasswordModal = ({
  target,
  onClose,
}: {
  target: ResetPasswordTarget | null
  onClose: () => void
}) => {
  const t = useT(adminMasjids)

  const [newPassword, setNewPassword] = useState("")
  const [saving, setSaving] = useState(false)

  const close = () => {
    setNewPassword("")
    onClose()
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      await fetchJson(`/api/admin/users/${target.admin.id}/password`, {
        method: "POST",
        body: JSON.stringify({ newPassword }),
      })

      toast.success(t.passwordReset)
      close()
    } catch (error) {
      toast.error(errorText(error.data ?? error, t.resetPasswordError))
    }

    setSaving(false)
  }

  return (
    <Modal
      show={!!target}
      onClose={close}
    >
      {target && (
        <form
          onSubmit={handleSubmit}
          // keyboard "clicks" have no position, so Modal would take them for
          // clicks outside and close
          onClick={(e) => e.stopPropagation()}
          className="flex flex-col w-screen max-w-md gap-4 p-6 pt-12"
        >
          <p className="text-2xl font-bold">{t.resetPassword}</p>
          <p>{t.resetPasswordFor(target.admin.fullName, target.admin.email)}</p>
          <label htmlFor="resetPassword">{t.newPassword}</label>
          <input
            id="resetPassword"
            type="text"
            autoComplete="off"
            className="w-full px-4 py-2 text-lg bg-primary-light rounded-xl"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setNewPassword(suggestPassword(target.masjidName))}
            className="self-start underline hover:text-accent"
          >
            {t.suggestPassword}
          </button>
          <p className="text-sm">{t.resetPasswordHint}</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={close}
              className="w-full py-2 font-semibold transition bg-gray/20 hover:bg-gray/50 rounded-xl"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving || !newPassword}
              className="flex items-center justify-center w-full py-2 font-semibold transition bg-error rounded-xl disabled:bg-gray"
            >
              {saving ? <LoadingIndicator /> : t.resetPassword}
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}

export default ResetPasswordModal
