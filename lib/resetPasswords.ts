/**
 * Gives accounts a new easy-to-remember password based on their masjid's name.
 *
 *   DATABASE_URL=... npm run resetPasswords -- <output file> <email...|--all>
 *
 * The passwords are only written to the output file (readable by you alone).
 */
import { PrismaClient } from "@prisma/client"
import bcrypt from "bcrypt"
import fs from "fs"
import { suggestPassword } from "./password"

const prisma = new PrismaClient()

async function main() {
  const [outputFile, ...emails] = process.argv.slice(2)
  if (!outputFile || emails.length === 0) {
    throw new Error("Usage: resetPasswords <output file> <email...|--all>")
  }

  const users = await prisma.user.findMany({
    where: emails.includes("--all") ? {} : { email: { in: emails } },
    select: {
      id: true,
      email: true,
      role: true,
      masjid: { select: { name: true } },
    },
    orderBy: { createdAt: "asc" },
  })

  if (users.length === 0) throw new Error("No matching accounts.")

  const accounts = await Promise.all(
    users.map(async (user) => {
      const password =
        user.role === "SUPERADMIN"
          ? suggestPassword("Masjid", 4)
          : suggestPassword(user.masjid?.name ?? "Masjid")
      return { ...user, password, hash: await bcrypt.hash(password, 10) }
    })
  )

  // Save first, so a failure can never leave accounts with unknown passwords.
  // "wx" refuses to overwrite an earlier list.
  fs.writeFileSync(
    outputFile,
    accounts
      .map((a) => `${a.masjid?.name ?? a.role}\t${a.email}\t${a.password}\n`)
      .join(""),
    { mode: 0o600, flag: "wx" }
  )

  await prisma.$transaction(
    accounts.map((a) =>
      prisma.user.update({ where: { id: a.id }, data: { password: a.hash } })
    )
  )

  console.log(`${accounts.length} passwords changed. See ${outputFile}`)
}

main()
  .catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
