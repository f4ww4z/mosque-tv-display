/**
 * Indonesian translations of the messages returned by app/api/**.
 * Server-safe: no React, no browser APIs.
 */

const prayerNames: Record<string, string> = {
  fajr: "Subuh",
  dhuhr: "Dzuhur",
  asr: "Ashar",
  maghrib: "Maghrib",
  isha: "Isya",
}

const exact: Record<string, string> = {
  // auth
  "Sila log masuk untuk pergi ke laman ini.":
    "Silakan masuk untuk membuka halaman ini.",
  "Sila log masuk untuk meneruskan request ini.":
    "Silakan masuk untuk melanjutkan permintaan ini.",
  "Anda tidak dibenarkan mengakses halaman ini.":
    "Anda tidak diizinkan mengakses halaman ini.",
  "Anda tidak dibenarkan mengedit masjid ini.":
    "Anda tidak diizinkan mengubah masjid ini.",
  "jwt expired": "Sesi Anda telah berakhir. Silakan masuk lagi.",
  "jwt malformed": "Sesi tidak valid. Silakan masuk lagi.",
  "invalid token": "Sesi tidak valid. Silakan masuk lagi.",
  "invalid signature": "Sesi tidak valid. Silakan masuk lagi.",
  "Emel diperlukan.": "Email wajib diisi.",
  "Kata Laluan diperlukan.": "Kata Sandi wajib diisi.",
  "Pengguna tidak ditemukan.": "Pengguna tidak ditemukan.",
  "Kata laluan tidak sah.": "Kata sandi salah.",
  "Sesi anda telah tamat. Sila log masuk semula.":
    "Sesi Anda telah berakhir. Silakan masuk lagi.",
  "Kata laluan lama diperlukan.": "Kata sandi lama wajib diisi.",
  "Kata laluan baharu diperlukan.": "Kata sandi baru wajib diisi.",
  "Pengesahan kata laluan diperlukan.": "Konfirmasi kata sandi wajib diisi.",
  "Pengesahan kata laluan tidak sepadan.": "Konfirmasi kata sandi tidak cocok.",
  "Kata laluan baharu mestilah berbeza daripada kata laluan lama.":
    "Kata sandi baru harus berbeda dari kata sandi lama.",
  "Kata laluan lama tidak sah.": "Kata sandi lama salah.",
  "Kata laluan akaun ini tidak boleh direset.":
    "Kata sandi akun ini tidak dapat direset.",
  "Emel atau kata laluan tidak sah.": "Email atau kata sandi salah.",
  "Terlalu banyak percubaan. Sila cuba lagi sebentar lagi.":
    "Terlalu banyak percobaan. Silakan coba lagi beberapa saat lagi.",
  "Kata laluan terlalu mudah diteka. Gunakan sekurang-kurangnya 10 aksara.":
    "Kata sandi terlalu mudah ditebak. Gunakan minimal 10 karakter.",
  "Error yang tidak diketahui berlaku": "Terjadi kesalahan yang tidak dikenal",

  // masjid profile and registration
  "Sila pilih jenis masjid.": "Silakan pilih jenis masjid.",
  "Nombor pendaftaran ini telah wujud.": "Nomor registrasi ini sudah ada.",
  "Sila masukkan nama masjid.": "Silakan masukkan nama masjid.",
  "Sila masukkan email masjid.": "Silakan masukkan email masjid.",
  "Email ini telah wujud.": "Email ini sudah terdaftar.",
  "Sila masukkan alamat masjid.": "Silakan masukkan alamat masjid.",
  "Sila pilih kawasan masjid.": "Silakan pilih lokasi masjid.",
  "Sila masukkan poskod masjid.": "Silakan masukkan kode pos masjid.",
  "Poskod masjid tidak sah.": "Kode pos masjid tidak valid.",
  "Sila masukkan negara masjid.": "Silakan masukkan negara masjid.",
  "Email pentadbir 1 dan pentadbir 2 tidak boleh sama.":
    "Email admin 1 dan admin 2 tidak boleh sama.",
  "Nombor telefon pentadbir 1 dan pentadbir 2 tidak boleh sama.":
    "Nomor telepon admin 1 dan admin 2 tidak boleh sama.",
  "Masjid tidak ditemukan": "Masjid tidak ditemukan",
  "Demo Masjid tidak ditemukan": "Masjid demo tidak ditemukan",

  "Jenis masjid tidak sah.": "Jenis masjid tidak valid.",
  "Email masjid tidak sah.": "Email masjid tidak valid.",
  "Nombor telefon masjid tidak sah.": "Nomor telepon masjid tidak valid.",
  "Kawasan tidak sah.": "Lokasi tidak valid.",
  "Sumber waktu solat tidak sah.": "Sumber jadwal salat tidak valid.",
  "Lokasi mestilah berada di Indonesia.": "Lokasi harus berada di Indonesia.",

  // superadmin
  "Nama pengesahan tidak sepadan.": "Nama konfirmasi tidak cocok.",
  "Sila masukkan nama pentadbir.": "Silakan masukkan nama admin.",
  "Email pentadbir tidak sah.": "Email admin tidak valid.",
  "Nombor telefon pentadbir tidak sah.": "Nomor telepon admin tidak valid.",
  "Sila masukkan kata laluan pentadbir.": "Silakan masukkan kata sandi admin.",
  "Email pentadbir ini telah wujud.": "Email admin ini sudah terdaftar.",

  // files
  "Fail tidak ditemukan.": "File tidak ditemukan.",
  "Jenis fail tidak sah. Hanya gambar yang dibenarkan.":
    "Jenis file tidak valid. Hanya gambar yang diizinkan.",
  "Jenis fail tidak sah. Hanya gambar dan video yang dibenarkan.":
    "Jenis file tidak valid. Hanya gambar dan video yang diizinkan.",
  "Nama waktu solat tidak sah.": "Nama waktu salat tidak valid.",
  "Logo berjaya dimuat naik.": "Logo berhasil diunggah.",
  "Logo tidak ditemukan.": "Logo tidak ditemukan.",
  "Logo berjaya dipadam.": "Logo berhasil dihapus.",

  // world clocks
  "Maksimum 7 jam dunia sahaja dibenarkan.":
    "Maksimal hanya 7 jam dunia yang diizinkan.",

  // events
  "Aktiviti-aktiviti tidak dijumpai": "Kegiatan tidak ditemukan",
  "Aktiviti tidak dijumpai": "Kegiatan tidak ditemukan",
  "Sila masukkan tajuk aktiviti.": "Silakan masukkan judul kegiatan.",
  "Sila masukkan penerangan aktiviti.": "Silakan masukkan deskripsi kegiatan.",
  "Sila masukkan tempat aktiviti.": "Silakan masukkan tempat kegiatan.",
  "Sila masukkan tarikh mula aktiviti.":
    "Silakan masukkan tanggal mulai kegiatan.",
  "Sila masukkan tarikh tamat aktiviti.":
    "Silakan masukkan tanggal selesai kegiatan.",
  "Gambar aktiviti tidak dijumpai.": "Gambar kegiatan tidak ditemukan.",
  "Gambar aktiviti berjaya dipadam.": "Gambar kegiatan berhasil dihapus.",

  // facilities
  "Belum ada fasiliti yang didaftarkan.": "Belum ada fasilitas yang terdaftar.",
  "Fasiliti tidak dijumpai": "Fasilitas tidak ditemukan",
  "Sila masukkan nama fasiliti.": "Silakan masukkan nama fasilitas.",
  "Sila masukkan penerangan fasiliti.": "Silakan masukkan deskripsi fasilitas.",
  "Sila masukkan kapasiti maksimum fasiliti.":
    "Silakan masukkan kapasitas maksimum fasilitas.",
  "Sila masukkan harga sewa fasiliti.":
    "Silakan masukkan harga sewa fasilitas.",
  "Sila masukkan unit harga sewa fasiliti.":
    "Silakan masukkan satuan harga sewa fasilitas.",
  "Sila masukkan nama PIC fasiliti.":
    "Silakan masukkan nama penanggung jawab fasilitas.",
  "Sila masukkan nombor telefon PIC fasiliti.":
    "Silakan masukkan nomor telepon penanggung jawab fasilitas.",
  "Gambar fasiliti tidak dijumpai.": "Gambar fasilitas tidak ditemukan.",
  "Gambar fasiliti berjaya dipadam.": "Gambar fasilitas berhasil dihapus.",

  // prayer times
  "countryCode is required": "countryCode wajib diisi",
  "city is required": "city wajib diisi",
  "Yearly prayer data is only supported for MY":
    "Data waktu salat tahunan hanya tersedia untuk MY",
  "Tahun tidak sah.": "Tahun tidak valid.",
  JAKIM_DOWN: "JAKIM tidak dapat diakses. Silakan coba lagi nanti.",
  PRAYER_SOURCE_DOWN:
    "Sumber waktu salat tidak dapat diakses. Silakan coba lagi nanti.",
}

const patterns: [RegExp, (...groups: string[]) => string][] = [
  [
    /^Sila masukkan nama pentadbir (\d+)\.$/,
    (i) => `Silakan masukkan nama admin ${i}.`,
  ],
  [
    /^Sila pastikan nombor telefon pentadbir (\d+) adalah benar\.$/,
    (i) => `Pastikan nomor telepon admin ${i} sudah benar.`,
  ],
  [
    /^Sila masukkan email pentadbir (\d+)\.$/,
    (i) => `Silakan masukkan email admin ${i}.`,
  ],
  [
    /^Email pentadbir (\d+) tidak boleh sama dengan email masjid\.$/,
    (i) => `Email admin ${i} tidak boleh sama dengan email masjid.`,
  ],
  [
    /^Email pentadbir (\d+) ini telah wujud\.$/,
    (i) => `Email admin ${i} ini sudah terdaftar.`,
  ],
  [
    /^Sila masukkan kata laluan pentadbir (\d+)\.$/,
    (i) => `Silakan masukkan kata sandi admin ${i}.`,
  ],
  [
    /^Saiz (fail|gambar) terlalu besar\. Saiz maksimum fail ialah (\d+) MB\.$/,
    (kind, size) =>
      `Ukuran ${kind === "gambar" ? "gambar" : "file"} terlalu besar. Ukuran maksimum file adalah ${size} MB.`,
  ],
  [
    /^Imej azan untuk (\w+) berjaya dimuat naik!$/,
    (p) => `Gambar azan untuk ${prayerNames[p] ?? p} berhasil diunggah!`,
  ],
  [
    /^Imej azan untuk (\w+) berjaya dipadam\.$/,
    (p) => `Gambar azan untuk ${prayerNames[p] ?? p} berhasil dihapus.`,
  ],
  [
    /^Berjaya menukar slaid "([\s\S]*)" dengan "([\s\S]*)"\.$/,
    (a, b) => `Berhasil menukar slide "${a}" dengan "${b}".`,
  ],
  [
    /^Slaid "([\s\S]*)" berjaya dipadam\.$/,
    (title) => `Slide "${title}" berhasil dihapus.`,
  ],
  [
    /^Slaid "([\s\S]*)" berjaya (dikemukakan|disembunyikan)\.$/,
    (title, action) =>
      `Slide "${title}" berhasil ${action === "dikemukakan" ? "ditampilkan" : "disembunyikan"}.`,
  ],
]

/**
 * Translate a message from the API. Returns it unchanged when it is unknown or
 * when `lang` is not "id".
 */
export function translateApiError(message: string, lang: string): string {
  if (lang !== "id" || !message) return message

  if (Object.prototype.hasOwnProperty.call(exact, message)) {
    return exact[message]
  }

  for (const [pattern, translate] of patterns) {
    const match = message.match(pattern)
    if (match) return translate(...match.slice(1))
  }

  return message
}
