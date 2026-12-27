/** Initial data for a newly created masjid */
import fs from "fs"
import path from "path"

export const DEFAULT_NEWS_TEXTS = {
  ms: [
    "Sila matikan telefon anda semasa solat",
    "Sila jaga kebersihan masjid",
    "Sila derma dengan murah hati",
    "Sila ikuti SOP",
    "Ingatlah, solat adalah tiang agama",
    "Sila patuhi arahan petugas masjid",
    "Jaga solat, jaga diri, jaga keluarga",
  ],
  id: [
    "Mohon matikan ponsel Anda saat salat",
    "Mohon jaga kebersihan masjid",
    "Mari berinfak dengan ikhlas",
    "Mohon ikuti tata tertib",
    "Ingatlah, salat adalah tiang agama",
    "Mohon patuhi arahan pengurus masjid",
    "Jaga salat, jaga diri, jaga keluarga",
  ],
}

export const DEFAULT_WORLD_CLOCKS = [
  { city: "Makkah", timezone: "Asia/Riyadh" },
  { city: "Madinah", timezone: "Asia/Riyadh" },
  { city: "Baitul Maqdis", timezone: "Asia/Jerusalem" },
  { city: "Jakarta", timezone: "Asia/Jakarta" },
  { city: "Dubai", timezone: "Asia/Dubai" },
  { city: "Istanbul", timezone: "Europe/Istanbul" },
  { city: "London", timezone: "Europe/London" },
]

export function createMasjidDirectories(masjidId: string): void {
  const masjidDir = path.join(process.env.ROOT_FILES_PATH, "masjid", masjidId)
  const worldClocksDir = path.join(masjidDir, "worldClocks")

  fs.mkdirSync(path.join(masjidDir, "carousels"), { recursive: true })
  fs.mkdirSync(worldClocksDir, { recursive: true })

  // copy demo world clocks to masjid world clocks directory, where available
  const demoDir = [
    path.join(__dirname, "../..", "_demo", "worldClocks"),
    path.join(process.cwd(), "app", "_demo", "worldClocks"),
  ].find((dir) => fs.existsSync(dir))

  if (!demoDir) {
    console.warn("Demo world clock files not found")
    return
  }

  fs.readdirSync(demoDir).forEach((file) => {
    fs.copyFileSync(path.join(demoDir, file), path.join(worldClocksDir, file))
  })
}
