"use client"

import ResetPasswordModal, {
  ResetPasswordTarget,
} from "components/Admin/ResetPasswordModal"
import LoadingIndicator from "components/LoadingIndicator"
import Modal from "components/Modal"
import fetchJson from "lib/fetchJson"
import adminMasjids from "lib/i18n/adminMasjids"
import { errorText } from "lib/i18n/errorText"
import { useT } from "lib/i18n/useT"
import { METHOD_SHORT_NAMES } from "lib/prayerMethods"
import Link from "next/link"
import { FormEvent, useEffect, useState } from "react"
import { toast } from "react-toastify"
import { AdminMasjidResponse } from "types/masjid"

const MasjidList = () => {
  const t = useT(adminMasjids)
  const { nav } = useT()

  const [loading, setLoading] = useState(true)
  const [masjids, setMasjids] = useState<AdminMasjidResponse[]>([])
  const [query, setQuery] = useState("")
  const [toDelete, setToDelete] = useState<AdminMasjidResponse | null>(null)
  const [confirmName, setConfirmName] = useState("")
  const [deleting, setDeleting] = useState(false)
  const [toReset, setToReset] = useState<ResetPasswordTarget | null>(null)

  const fetchData = async () => {
    setLoading(true)

    try {
      setMasjids(await fetchJson<AdminMasjidResponse[]>("/api/admin/masjids"))
    } catch (error) {
      toast.error(errorText(error.data ?? error, t.loadError))
    }

    setLoading(false)
  }

  useEffect(() => {
    fetchData()
  }, [])

  const closeModal = () => {
    setToDelete(null)
    setConfirmName("")
  }

  const handleDelete = async (e: FormEvent) => {
    e.preventDefault()
    setDeleting(true)

    try {
      await fetchJson(`/api/admin/masjids/${toDelete.id}`, {
        method: "DELETE",
        body: JSON.stringify({ confirmName }),
      })

      toast.success(t.deleted)
      closeModal()
      await fetchData()
    } catch (error) {
      toast.error(errorText(error.data ?? error, t.deleteError))
    }

    setDeleting(false)
  }

  const search = query.trim().toLowerCase()
  const filtered = masjids.filter((masjid) =>
    [
      masjid.name,
      masjid.locationLabel,
      ...masjid.admins.flatMap((admin) => [admin.fullName, admin.email]),
    ].some((value) => value?.toLowerCase().includes(search))
  )

  const pages = (id: string) => [
    { href: `/signage/${id}`, label: t.tvDisplay },
    { href: `/masjid/${id}/dashboard`, label: nav.dashboard },
    { href: `/masjid/${id}/profile`, label: nav.profile },
    { href: `/masjid/${id}/settings`, label: nav.settings },
    { href: `/masjid/${id}/world-clocks`, label: nav.worldClocks },
    { href: `/masjid/${id}/slideshow`, label: nav.slideshow },
    { href: `/masjid/${id}/azan-images`, label: nav.azanImages },
    { href: `/masjid/${id}/events`, label: nav.events },
  ]

  return (
    <div className="flex flex-col w-full max-w-4xl gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-bold">{t.heading}</h1>
        <Link
          href="/admin/masjids/new"
          className="px-4 py-2 text-lg font-semibold transition bg-accent-dark hover:bg-accent-dark/80 rounded-xl"
        >
          {t.create}
        </Link>
      </div>

      <input
        type="search"
        aria-label={t.search}
        placeholder={t.search}
        className="w-full px-4 py-2 text-lg bg-primary-light rounded-xl"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {loading ? (
        <LoadingIndicator />
      ) : filtered.length === 0 ? (
        <p className="text-lg text-center">{t.empty}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {filtered.map((masjid) => (
            <li
              key={masjid.id}
              className="flex flex-col gap-2 p-4 bg-primary-dark rounded-xl"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-2xl font-semibold">{masjid.name}</p>
                  <p className="text-gray-lighter">
                    {t.types[masjid.type]} &middot; {masjid.locationLabel}{" "}
                    &middot; {METHOD_SHORT_NAMES[masjid.prayerMethod]}
                  </p>
                  <div className="text-sm text-gray-lighter">
                    <p>
                      {t.admins}: {masjid.admins.length === 0 && t.noAdmins}
                    </p>
                    {masjid.admins.map((admin) => (
                      <p
                        key={admin.id}
                        className="flex flex-wrap items-center gap-2 mt-1"
                      >
                        <span>
                          {admin.fullName} ({admin.email})
                        </span>
                        {admin.role === "MASJID_ADMIN" && (
                          <button
                            type="button"
                            onClick={() =>
                              setToReset({ admin, masjidName: masjid.name })
                            }
                            className="px-3 py-1 text-sm font-semibold text-white transition bg-primary-lighter hover:bg-primary-lighter/80 rounded-xl"
                          >
                            {t.resetPassword}
                          </button>
                        )}
                      </p>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Link
                    href={`/admin/masjids/${masjid.id}`}
                    className="px-4 py-2 font-semibold transition bg-primary-lighter hover:bg-primary-lighter/80 rounded-xl"
                  >
                    {t.edit}
                  </Link>
                  <button
                    type="button"
                    onClick={() => setToDelete(masjid)}
                    className="px-4 py-2 font-semibold transition bg-error hover:bg-error/80 rounded-xl"
                  >
                    {t.delete}
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {pages(masjid.id).map((page) => (
                  <Link
                    key={page.href}
                    href={page.href}
                    className="underline hover:text-accent"
                  >
                    {page.label}
                  </Link>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        show={!!toDelete}
        onClose={closeModal}
      >
        {toDelete && (
          <form
            onSubmit={handleDelete}
            className="flex flex-col w-screen max-w-md gap-4 p-6 pt-12"
          >
            <p className="text-2xl font-bold">{t.deleteHeading}</p>
            <p>{t.deleteWarning}</p>
            <label htmlFor="confirmName">
              {t.deleteConfirm(toDelete.name)}
            </label>
            <input
              id="confirmName"
              type="text"
              autoComplete="off"
              className="w-full px-4 py-2 text-lg bg-primary-light rounded-xl"
              value={confirmName}
              onChange={(e) => setConfirmName(e.target.value)}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={closeModal}
                className="w-full py-2 font-semibold transition bg-gray/20 hover:bg-gray/50 rounded-xl"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={deleting || confirmName !== toDelete.name}
                className="flex items-center justify-center w-full py-2 font-semibold transition bg-error rounded-xl disabled:bg-gray"
              >
                {deleting ? <LoadingIndicator /> : t.delete}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ResetPasswordModal
        target={toReset}
        onClose={() => setToReset(null)}
      />
    </div>
  )
}

export default MasjidList
