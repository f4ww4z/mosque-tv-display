"use client"

import { ZoomAndFade } from "components/Animations"
import Asterisk from "components/Asterisk"
import LoadingIndicator from "components/LoadingIndicator"
import LocationSelect from "components/LocationSelect"
import fetchJson from "lib/fetchJson"
import { errorText, useT } from "lib/i18n"
import { toSentenceCase } from "lib/string"
import { FormEvent, useEffect, useState } from "react"
import PhoneInput, { isValidPhoneNumber } from "react-phone-number-input"
import { toast } from "react-toastify"
import { MasjidProfileResponse, MasjidProfileUpdateRequest } from "types/masjid"

const MasjidProfile = ({ id }: { id: string }) => {
  const t = useT()
  const [loading, setLoading] = useState<boolean>(true)
  const [loadingSubmit, setLoadingSubmit] = useState<boolean>(false)
  const [errorMessage, setErrorMessage] = useState<string>("")
  const [loadedProfile, setLoadedProfile] = useState<MasjidProfileResponse>()
  const [profile, setProfile] =
    useState<MasjidProfileUpdateRequest>(loadedProfile)

  const fetchData = async () => {
    setLoading(true)

    if (!id) {
      return
    }

    try {
      const data = await fetchJson<MasjidProfileResponse>(
        `/api/masjid/${id}/profile`
      )

      setLoadedProfile(data)
      setProfile(data)
    } catch (error) {
      toast.error(errorText(error, t.profile.loadError))
    }

    setLoading(false)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMessage("")
    setLoadingSubmit(true)

    try {
      if (profile?.phone && !isValidPhoneNumber(profile.phone)) {
        throw new Error(t.profile.invalidPhone)
      }

      if (!profile?.location) {
        throw new Error(t.profile.locationRequired)
      }

      const body: MasjidProfileUpdateRequest = {
        type: profile.type,
        name: profile.name,
        registrationNumber: profile.registrationNumber,
        email: profile.email ?? "",
        phone: profile.phone ?? "",
        address: profile.address,
        postalCode: profile.postalCode,
        location: profile.location,
      }

      await fetchJson(`/api/masjid/${id}/profile`, {
        method: "PUT",
        body: JSON.stringify(body),
      })

      toast.success(t.profile.updated)
      await fetchData()
    } catch (error) {
      toast.error(errorText(error, t.profile.updateError))
      setErrorMessage(errorText(error, t.profile.updateError))
    }

    setLoadingSubmit(false)
  }

  useEffect(() => {
    fetchData()
  }, [])

  return (
    <div className="flex flex-col w-full lg:max-w-xl">
      {loading ? (
        <div className="w-full h-screen">
          <LoadingIndicator />
        </div>
      ) : (
        <>
          <ZoomAndFade
            triggerOnce
            className="w-full"
          >
            <p className="mb-6 text-4xl font-bold">
              {t.profile.heading}&nbsp;
              {toSentenceCase(`${loadedProfile?.type}`)}
              &nbsp;{loadedProfile?.name}
            </p>
          </ZoomAndFade>
          <ZoomAndFade
            triggerOnce
            className="w-full lg:max-w-xl"
          >
            <form
              onSubmit={handleSubmit}
              className="flex flex-col w-full gap-3 py-4 border-white rounded-lg drop-shadow-lg"
            >
              {errorMessage && (
                <div className="w-full my-4 text-lg font-bold text-center text-error-light rounded-xl">
                  {errorMessage}
                </div>
              )}

              <div className="flex flex-col w-full gap-1">
                <label
                  htmlFor="masjidType"
                  className="text-lg font-semibold"
                >
                  {t.profile.type}&nbsp;
                  <Asterisk />
                </label>

                <div className="flex flex-wrap w-full gap-4">
                  <div className="flex items-center gap-2 flex-nowrap">
                    <input
                      type="radio"
                      className="w-5 h-5"
                      name="masjidType"
                      id="bSurau"
                      checked={profile?.type === "SURAU"}
                      onChange={() =>
                        setProfile({
                          ...profile,
                          type: "SURAU",
                        })
                      }
                    />
                    <label htmlFor="bSurau">Surau</label>
                  </div>
                  <div className="flex items-center gap-2 flex-nowrap">
                    <input
                      type="radio"
                      className="w-5 h-5"
                      name="masjidType"
                      id="bMasjid"
                      checked={profile?.type === "MASJID"}
                      onChange={() =>
                        setProfile({
                          ...profile,
                          type: "MASJID",
                        })
                      }
                    />
                    <label htmlFor="bMasjid">Masjid</label>
                  </div>
                  <div className="flex items-center gap-2 flex-nowrap">
                    <input
                      type="radio"
                      className="w-5 h-5"
                      name="masjidType"
                      id="bMushola"
                      checked={profile?.type === "MUSHOLA"}
                      onChange={() =>
                        setProfile({
                          ...profile,
                          type: "MUSHOLA",
                        })
                      }
                    />
                    <label htmlFor="bMushola">Mushola</label>
                  </div>
                </div>
              </div>

              <div className="flex flex-col w-full gap-1">
                <label
                  htmlFor="masjidName"
                  className="text-lg font-semibold"
                >
                  {t.profile.name}&nbsp;
                  <Asterisk />
                </label>

                <input
                  id="masjidName"
                  type="text"
                  placeholder={t.profile.namePlaceholder}
                  className="w-full px-4 py-2 text-lg bg-primary-light rounded-xl"
                  value={profile?.name}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      name: e.target.value,
                    })
                  }
                />
              </div>

              <div className="flex flex-col w-full gap-1">
                <label
                  htmlFor="registrationNo"
                  className="text-lg font-semibold"
                >
                  {t.profile.registrationNumber}
                </label>

                <input
                  id="registrationNo"
                  type="text"
                  placeholder={t.profile.registrationNumberPlaceholder}
                  className="w-full px-4 py-2 text-lg bg-primary-light rounded-xl"
                  value={profile?.registrationNumber}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      registrationNumber: e.target.value,
                    })
                  }
                />
              </div>

              <div className="flex flex-col w-full gap-1">
                <label
                  htmlFor="email"
                  className="text-lg font-semibold"
                >
                  {t.profile.email}
                </label>

                <input
                  id="email"
                  type="email"
                  placeholder={t.profile.emailPlaceholder}
                  className="w-full px-4 py-2 text-lg bg-primary-light rounded-xl"
                  value={profile?.email}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      email: e.target.value,
                    })
                  }
                />
              </div>

              <div className="flex flex-col w-full gap-1">
                <label
                  htmlFor="phone"
                  className="text-lg font-semibold"
                >
                  {t.profile.phone}
                </label>

                <PhoneInput
                  id="phone"
                  defaultCountry={
                    profile?.location && profile.location.method !== "JAKIM"
                      ? "ID"
                      : "MY"
                  }
                  international
                  countryCallingCodeEditable={false}
                  className="w-full px-4 py-2 text-lg bg-primary-light rounded-xl"
                  placeholder={t.profile.phonePlaceholder}
                  value={profile?.phone || undefined}
                  onChange={(value) =>
                    setProfile({
                      ...profile,
                      phone: value,
                    })
                  }
                />
              </div>

              <div className="flex flex-col w-full gap-1">
                <label
                  htmlFor="address"
                  className="text-lg font-semibold"
                >
                  {t.profile.address}&nbsp;
                  <Asterisk />
                </label>

                <textarea
                  id="address"
                  placeholder={t.profile.addressPlaceholder}
                  className="w-full px-4 py-2 text-lg bg-primary-light rounded-xl"
                  value={profile?.address}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      address: e.target.value,
                    })
                  }
                />
              </div>

              <div className="flex flex-col w-full max-w-md gap-1">
                <label
                  htmlFor="location"
                  className="text-lg font-semibold"
                >
                  {t.profile.location}&nbsp;
                  <Asterisk />
                </label>

                <LocationSelect
                  inputId="location"
                  value={profile?.location ?? null}
                  onChange={(location) =>
                    setProfile({
                      ...profile,
                      location,
                    })
                  }
                />
              </div>

              <div className="flex flex-col w-full gap-1">
                <label
                  htmlFor="postalCode"
                  className="text-lg font-semibold"
                >
                  {t.profile.postalCode}
                </label>

                <input
                  id="postalCode"
                  type="text"
                  placeholder={t.profile.postalCodePlaceholder}
                  className="w-full px-4 py-2 text-lg bg-primary-light rounded-xl"
                  value={profile?.postalCode}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      postalCode: e.target.value,
                    })
                  }
                  maxLength={5}
                />
              </div>

              <div className="flex gap-2 flex-nowrap">
                <button
                  type="button"
                  onClick={() => fetchData()}
                  className="flex items-center justify-center w-full py-2 text-lg font-semibold text-white transition bg-gray/20 hover:bg-gray/50 rounded-xl"
                  disabled={loadingSubmit}
                >
                  {t.profile.reset}
                </button>
                <button
                  type="submit"
                  className="flex items-center justify-center w-full py-2 text-lg font-semibold text-white transition bg-accent-dark hover:bg-accent-dark/80 rounded-xl disabled:bg-gray"
                  disabled={loadingSubmit}
                >
                  {loadingSubmit ? <LoadingIndicator /> : t.profile.submit}
                </button>
              </div>
            </form>
          </ZoomAndFade>
        </>
      )}
    </div>
  )
}

export default MasjidProfile
