import MasjidList from "components/Admin/MasjidList"
import { generateMetadata } from "lib/metadata"

export const metadata = generateMetadata({
  title: "Urus Masjid",
})

export default function Page() {
  return (
    <main className="flex flex-col items-center w-full px-2 pt-16 md:px-8 bg-primary-darker pb-28">
      <MasjidList />
    </main>
  )
}
