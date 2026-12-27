import EventsList from "components/EventsList"
import { generateMetadata } from "lib/metadata"

export const metadata = generateMetadata({
  title: "Aktiviti-Aktiviti Masjid",
})

export default async function Page(props: {
  params: Promise<{ masjidId: string }>
}) {
  const params = await props.params
  return (
    <main className="flex justify-center w-full px-2 pt-4">
      <EventsList masjidId={params.masjidId} />
    </main>
  )
}
