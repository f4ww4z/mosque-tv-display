import ChangePasswordForm from "components/ChangePasswordForm"
import { generateMetadata } from "lib/metadata"

export const metadata = generateMetadata({
  title: "Tukar Kata Laluan",
})

export default function Page() {
  return (
    <main className="flex flex-col items-center w-full px-2 pt-16 md:px-8 bg-primary-darker pb-28">
      <ChangePasswordForm />
    </main>
  )
}
