import MasjidWorldClockSettings from "components/MasjidDashboard/MasjidWorldClockSettings"
import { generateMetadata } from "lib/metadata"

export const metadata = generateMetadata({
  title: "Tetapan Jam Antarabangsa",
})

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const params = await props.params
  return (
    <main className="flex flex-col items-center w-full px-2 pt-16 md:px-8 bg-primary-darker pb-28">
      <MasjidWorldClockSettings id={params.id} />
    </main>
  )
}
