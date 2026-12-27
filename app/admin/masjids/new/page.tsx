import MasjidForm from "components/Admin/MasjidForm"
import { generateMetadata } from "lib/metadata"

export const metadata = generateMetadata({
  title: "Tambah Masjid",
})

export default function Page() {
  return (
    <main className="flex flex-col items-center w-full px-2 pt-16 md:px-8 bg-primary-darker pb-28">
      <MasjidForm />
    </main>
  )
}
