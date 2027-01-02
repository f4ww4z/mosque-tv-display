/**
 * Messages of the superadmin masjid pages and the location picker.
 */

const ms = {
  location: {
    placeholder: {
      JAKIM: "Cari bandar, negeri atau zon...",
      KEMENAG: "Cari kabupaten/kota...",
      MUHAMMADIYAH: "Cari kecamatan atau kabupaten...",
    },
    hint: {
      JAKIM: "Cari mengikut bandar, negeri atau kod zon JAKIM.",
      KEMENAG: "Jadual Kementerian Agama adalah mengikut kabupaten/kota.",
      MUHAMMADIYAH:
        "Taip nama penuh kecamatan atau kabupaten (sekurang-kurangnya 3 aksara).",
    },
    loading: "Mencari...",
    noResults: "Tiada lokasi ditemui.",
    loadError: "Error berlaku semasa mencari lokasi.",
    khgtUnavailable:
      "Carian lokasi Muhammadiyah tidak tersedia buat masa ini. Sila cuba lagi.",
    kemenagUnavailable:
      "Carian lokasi Kemenag tidak tersedia buat masa ini. Sila cuba lagi.",
  },
  heading: "Urus Masjid",
  createHeading: "Tambah Masjid",
  editHeading: "Kemaskini Masjid",
  create: "Tambah Masjid",
  save: "Simpan",
  edit: "Kemaskini",
  delete: "Padam",
  cancel: "Batal",
  back: "Kembali",
  search: "Cari nama, lokasi atau pentadbir...",
  empty: "Tiada masjid ditemui.",
  loadError: "Error berlaku semasa mengambil data masjid.",
  saveError: "Error berlaku semasa menyimpan masjid.",
  deleteError: "Error berlaku semasa memadam masjid.",
  created: "Masjid berjaya ditambah.",
  updated: "Masjid berjaya dikemaskini.",
  deleted: "Masjid berjaya dipadam.",
  noAdmins: "Tiada pentadbir",
  admins: "Pentadbir",
  tvDisplay: "Paparan TV",
  deleteHeading: "Padam Masjid",
  deleteWarning:
    "Semua data masjid ini termasuk akaun pentadbirnya akan dipadam. Tindakan ini tidak dapat dibatalkan.",
  deleteConfirm: (name: string) => `Taip "${name}" untuk mengesahkan.`,
  type: "Jenis",
  types: { MASJID: "Masjid", SURAU: "Surau", MUSHOLA: "Mushola" },
  name: "Nama",
  registrationNumber: "No. Pendaftaran / Kod Masjid",
  email: "E-mel",
  phone: "No. Telefon",
  address: "Alamat",
  country: "Negara",
  postalCode: "Poskod",
  addAdmin: "Cipta akaun pentadbir",
  adminName: "Nama Penuh Pentadbir",
  adminEmail: "E-mel Pentadbir",
  adminPhone: "No. Telefon Pentadbir",
  adminPassword: "Kata Laluan",
  suggestPassword: "Cadangkan kata laluan",
  passwordHint:
    "Sekurang-kurangnya 10 aksara. Catat dan serahkan kepada pentadbir sebelum menyimpan.",
  resetPassword: "Reset kata laluan",
  resetPasswordFor: (name: string, email: string) => `Untuk ${name} (${email})`,
  newPassword: "Kata Laluan Baharu",
  resetPasswordHint:
    "Sekurang-kurangnya 10 aksara. Catat kata laluan ini dan serahkan kepada pentadbir. Pentadbir akan dilog keluar daripada semua peranti.",
  passwordReset: "Kata laluan berjaya direset.",
  resetPasswordError: "Error berlaku semasa mereset kata laluan.",
}

const id: typeof ms = {
  location: {
    placeholder: {
      JAKIM: "Cari kota, negara bagian, atau zona...",
      KEMENAG: "Cari kabupaten/kota...",
      MUHAMMADIYAH: "Cari kecamatan atau kabupaten...",
    },
    hint: {
      JAKIM: "Cari berdasarkan kota, negara bagian, atau kode zona JAKIM.",
      KEMENAG: "Jadwal Kementerian Agama tersedia per kabupaten/kota.",
      MUHAMMADIYAH:
        "Ketik nama lengkap kecamatan atau kabupaten (minimal 3 karakter).",
    },
    loading: "Mencari...",
    noResults: "Lokasi tidak ditemukan.",
    loadError: "Terjadi kesalahan saat mencari lokasi.",
    khgtUnavailable:
      "Pencarian lokasi Muhammadiyah sedang tidak tersedia. Silakan coba lagi.",
    kemenagUnavailable:
      "Pencarian lokasi Kemenag sedang tidak tersedia. Silakan coba lagi.",
  },
  heading: "Kelola Masjid",
  createHeading: "Tambah Masjid",
  editHeading: "Ubah Masjid",
  create: "Tambah Masjid",
  save: "Simpan",
  edit: "Ubah",
  delete: "Hapus",
  cancel: "Batal",
  back: "Kembali",
  search: "Cari nama, lokasi, atau admin...",
  empty: "Masjid tidak ditemukan.",
  loadError: "Terjadi kesalahan saat mengambil data masjid.",
  saveError: "Terjadi kesalahan saat menyimpan masjid.",
  deleteError: "Terjadi kesalahan saat menghapus masjid.",
  created: "Masjid berhasil ditambahkan.",
  updated: "Masjid berhasil diperbarui.",
  deleted: "Masjid berhasil dihapus.",
  noAdmins: "Belum ada admin",
  admins: "Admin",
  tvDisplay: "Tampilan TV",
  deleteHeading: "Hapus Masjid",
  deleteWarning:
    "Semua data masjid ini beserta akun adminnya akan dihapus. Tindakan ini tidak dapat dibatalkan.",
  deleteConfirm: (name: string) => `Ketik "${name}" untuk mengonfirmasi.`,
  type: "Jenis",
  types: { MASJID: "Masjid", SURAU: "Surau", MUSHOLA: "Mushola" },
  name: "Nama",
  registrationNumber: "No. Registrasi / Kode Masjid",
  email: "Email",
  phone: "Nomor Telepon",
  address: "Alamat",
  country: "Negara",
  postalCode: "Kode Pos",
  addAdmin: "Buat akun admin",
  adminName: "Nama Lengkap Admin",
  adminEmail: "Email Admin",
  adminPhone: "Nomor Telepon Admin",
  adminPassword: "Kata Sandi",
  suggestPassword: "Sarankan kata sandi",
  passwordHint:
    "Minimal 10 karakter. Catat dan berikan kepada admin sebelum menyimpan.",
  resetPassword: "Reset kata sandi",
  resetPasswordFor: (name: string, email: string) => `Untuk ${name} (${email})`,
  newPassword: "Kata Sandi Baru",
  resetPasswordHint:
    "Minimal 10 karakter. Catat kata sandi ini dan berikan kepada admin. Admin akan dikeluarkan dari semua perangkat.",
  passwordReset: "Kata sandi berhasil direset.",
  resetPasswordError: "Terjadi kesalahan saat mereset kata sandi.",
}

const adminMasjids = { ms, id }

export default adminMasjids
