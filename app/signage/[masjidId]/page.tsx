import Signage from "components/Signage"
import { generateMetadata } from "lib/metadata"

export const metadata = generateMetadata({
  title: "Paparan Digital",
})

export default async function Page(props: {
  params: Promise<{ masjidId: string }>
}) {
  const params = await props.params
  return (
    <main>
      <Signage masjidId={params.masjidId} />
    </main>
  )
}
