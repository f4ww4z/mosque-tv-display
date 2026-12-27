/**
 * Messages of the TV display (settings.language). `ms` is the source of truth.
 */
import { SignageLang } from "./core"

const ms = {
  prayers: {
    fajr: "Subuh",
    syuruk: "Syuruk",
    dhuhr: "Zohor",
    asr: "Asar",
    maghrib: "Maghrib",
    isha: "Isyak",
  },
  azan: (prayer: string) => `AZAN ${prayer.toUpperCase()}`,
  iqamah: (prayer: string) => `IQAMAH ${prayer.toUpperCase()}`,
  pageTitle: (type: string, name: string) => `Paparan ${type} ${name} | PTM`,
  sourceDownTitle: (source: string) => `${source} Tidak Dapat Dicapai`,
  sourceDownNoData: "Tiada data waktu solat untuk tahun ini.",
  sourceDownAction: "Sila semak sambungan internet atau hubungi pentadbir.",
  // Several of these were already English on Malay displays; kept as they were
  masjidError: "An error occurred while fetching masjid profile.",
  profileError: "Error berlaku semasa mengakses profil masjid.",
  settingsError: "An error occurred while fetching settings.",
  carouselError: "An error occurred while fetching carousels.",
  noCarousels: "No carousels found. Default displays are provided.",
  zoomIn: "Zoom In",
  zoomOut: "Zoom Out",
  fullscreen: "Fullscreen",
  exitFullscreen: "Exit Fullscreen",
  azanImageAlt: "Azan Announcement",
  doNotDisturbAlt: "Do Not Disturb",
}

export type SignageMessages = typeof ms

const en: SignageMessages = {
  prayers: {
    fajr: "Fajr",
    syuruk: "Syuruk",
    dhuhr: "Dhuhr",
    asr: "Asr",
    maghrib: "Maghrib",
    isha: "Isha",
  },
  azan: (prayer) => `AZAN ${prayer.toUpperCase()}`,
  iqamah: (prayer) => `IQAMAH ${prayer.toUpperCase()}`,
  pageTitle: (type, name) => `${type} ${name} Display | PTM`,
  sourceDownTitle: (source) => `${source} Unreachable`,
  sourceDownNoData: "No prayer time data for this year.",
  sourceDownAction:
    "Please check the internet connection or contact the administrator.",
  masjidError: "An error occurred while fetching masjid profile.",
  profileError: "An error occurred while fetching masjid profile.",
  settingsError: "An error occurred while fetching settings.",
  carouselError: "An error occurred while fetching carousels.",
  noCarousels: "No carousels found. Default displays are provided.",
  zoomIn: "Zoom In",
  zoomOut: "Zoom Out",
  fullscreen: "Fullscreen",
  exitFullscreen: "Exit Fullscreen",
  azanImageAlt: "Azan Announcement",
  doNotDisturbAlt: "Do Not Disturb",
}

const id: SignageMessages = {
  prayers: {
    fajr: "Subuh",
    syuruk: "Terbit",
    dhuhr: "Dzuhur",
    asr: "Ashar",
    maghrib: "Maghrib",
    isha: "Isya",
  },
  azan: (prayer) => `AZAN ${prayer.toUpperCase()}`,
  iqamah: (prayer) => `IQAMAH ${prayer.toUpperCase()}`,
  pageTitle: (type, name) => `Layar ${type} ${name} | PTM`,
  sourceDownTitle: (source) => `${source} Tidak Dapat Diakses`,
  sourceDownNoData: "Tidak ada data waktu salat untuk tahun ini.",
  sourceDownAction: "Periksa sambungan internet atau hubungi admin.",
  masjidError: "Terjadi kesalahan saat mengambil profil masjid.",
  profileError: "Terjadi kesalahan saat mengambil profil masjid.",
  settingsError: "Terjadi kesalahan saat mengambil pengaturan.",
  carouselError: "Terjadi kesalahan saat mengambil slide.",
  noCarousels: "Belum ada slide. Tampilan bawaan digunakan.",
  zoomIn: "Perbesar",
  zoomOut: "Perkecil",
  fullscreen: "Layar Penuh",
  exitFullscreen: "Keluar Layar Penuh",
  azanImageAlt: "Pengumuman Azan",
  doNotDisturbAlt: "Mohon Tidak Mengganggu",
}

const signage: Record<SignageLang, SignageMessages> = { ms, en, id }

export default signage
