import LoadingIndicator from "components/LoadingIndicator"
import { useT } from "lib/i18n"
import Link from "next/link"
import { FaInfoCircle } from "react-icons/fa"
import { FaClock } from "react-icons/fa6"
import { FaMosque } from "react-icons/fa"
import { ImExit } from "react-icons/im"
import { IoMdSettings } from "react-icons/io"
import {
  MdEvent,
  MdKey,
  MdOutlineViewCarousel,
  MdSpaceDashboard,
} from "react-icons/md"
import { RiImageAddFill } from "react-icons/ri"

const MasjidAdmiSidebar = ({
  isLoading,
  open,
  masjidId,
  isSuperAdmin,
  onLogout,
}: {
  isLoading: boolean
  open: boolean
  masjidId?: string // the masjid being viewed
  isSuperAdmin?: boolean
  onLogout: () => void
}) => {
  const t = useT()

  return (
    <nav
      className={`absolute z-10 pt-3 flex flex-col h-auto text-white w-64 bg-dark transition duration-500 ease-out ${!open && "-translate-x-64"}`}
    >
      {isLoading ? (
        <LoadingIndicator />
      ) : (
        <>
          {isSuperAdmin && (
            <Link
              className="flex items-center w-full px-4 py-3 transition flex-nowrap hover:bg-teal-700 hover:cursor-pointer hover:bg-primary-dark"
              href="/admin/masjids"
            >
              <span className="mr-2 text-4xl">
                <FaMosque />
              </span>
              <span className="text-md">{t.nav.manageMasjids}</span>
            </Link>
          )}
          {masjidId && (
            <>
              <Link
                className="flex items-center w-full px-4 py-3 transition flex-nowrap hover:bg-teal-700 hover:cursor-pointer hover:bg-primary-dark"
                href={`/masjid/${masjidId}/dashboard`}
              >
                <span className="mr-2 text-4xl">
                  <MdSpaceDashboard />
                </span>
                <span className="text-md">{t.nav.dashboard}</span>
              </Link>
              <Link
                className="flex items-center w-full px-4 py-3 transition flex-nowrap hover:bg-teal-700 hover:cursor-pointer hover:bg-primary-dark"
                href={`/masjid/${masjidId}/profile`}
              >
                <span className="mr-2 text-4xl">
                  <FaInfoCircle />
                </span>
                <span className="text-md">{t.nav.profile}</span>
              </Link>
              <Link
                className="flex items-center w-full px-4 py-3 transition flex-nowrap hover:bg-teal-700 hover:cursor-pointer hover:bg-primary-dark"
                href={`/masjid/${masjidId}/world-clocks`}
              >
                <span className="ml-1 mr-3 text-3xl">
                  <FaClock />
                </span>
                <span className="text-md">{t.nav.worldClocks}</span>
              </Link>
              <Link
                className="flex items-center w-full px-4 py-3 transition flex-nowrap hover:bg-teal-700 hover:cursor-pointer hover:bg-primary-dark"
                href={`/masjid/${masjidId}/slideshow`}
              >
                <span className="mr-2 text-4xl">
                  <MdOutlineViewCarousel />
                </span>
                <span className="text-md">{t.nav.slideshow}</span>
              </Link>
              <Link
                className="flex items-center w-full px-4 py-3 transition flex-nowrap hover:bg-teal-700 hover:cursor-pointer hover:bg-primary-dark"
                href={`/masjid/${masjidId}/azan-images`}
              >
                <span className="mr-2 text-4xl">
                  <RiImageAddFill />
                </span>
                <span className="text-md">{t.nav.azanImages}</span>
              </Link>
              {/* <Link
            className="flex items-center w-full px-4 py-3 transition flex-nowrap hover:bg-teal-700 hover:cursor-pointer hover:bg-primary-dark"
            href={`/masjid/${masjidId}/facilities`}
          >
            <span className="mr-2 text-4xl">
              <MdRoomPreferences />
            </span>
            <span className="text-md">Fasiliti</span>
          </Link> */}
              <Link
                className="flex items-center w-full px-4 py-3 transition flex-nowrap hover:bg-teal-700 hover:cursor-pointer hover:bg-primary-dark"
                href={`/masjid/${masjidId}/events`}
              >
                <span className="mr-2 text-4xl">
                  <MdEvent />
                </span>
                <span className="text-md">{t.nav.events}</span>
              </Link>
              <Link
                className="flex items-center w-full px-4 py-3 transition flex-nowrap hover:bg-teal-700 hover:cursor-pointer hover:bg-primary-dark"
                href={`/masjid/${masjidId}/settings`}
              >
                <span className="mr-2 text-4xl">
                  <IoMdSettings />
                </span>
                <span className="text-md">{t.nav.settings}</span>
              </Link>
            </>
          )}
          <Link
            className="flex items-center w-full px-4 py-3 transition flex-nowrap hover:bg-teal-700 hover:cursor-pointer hover:bg-primary-dark"
            href="/account/password"
          >
            <span className="mr-2 text-4xl">
              <MdKey />
            </span>
            <span className="text-md">{t.nav.changePassword}</span>
          </Link>
          <button
            className="flex items-center w-full px-4 py-3 transition flex-nowrap hover:bg-teal-700 hover:cursor-pointer hover:bg-primary-dark"
            onClick={onLogout}
          >
            <span className="ml-1 mr-2 text-3xl">
              <ImExit />
            </span>
            <span className="text-md">{t.nav.logout}</span>
          </button>
        </>
      )}
    </nav>
  )
}

export default MasjidAdmiSidebar
