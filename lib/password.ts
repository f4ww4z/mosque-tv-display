/** Easy-to-remember passwords. Works in the browser and in Node. */

export const MIN_PASSWORD_LENGTH = 10

// Short, everyday words that are spelled the same way they sound
const WORDS = (
  "angin anggur arnab awan ayam bakul bangku baju batik batu bawang bayam belon " +
  "beras biru bola buah buku bulan bunga burung cawan cendol cermin cili dahan daun " +
  "delima dulang durian embun gajah gelas getah gitar gula guli gunung halia harimau " +
  "hijau hujan hutan ikan itik jagung jala jambu jam jambatan kabus kaca kacang kain " +
  "kapal kapas kasut katak kayu kebun kelapa kereta kerusi ketam kijang kipas kolam " +
  "kopi kotak kucing kuda kuih kunci kuning lada lampu langit laut lebah lembu lilin " +
  "limau lori madu mangga manggis meja merah merak merpati minyak nanas nasi nila " +
  "padi pagar pantai pasir payung pelangi pensel perahu petai pinggan pintu pisang " +
  "pokok pulau pulut rama rambutan roti rumah rumput rusa sabun sagu sampan sarung " +
  "sawah semut senduk singa siput sirap sotong sudu sungai susu tali tangga tasik tebu " +
  "teh telur tembikai tikar tilam timun tingkap topi tudung ubi udang unta wau zirafah"
).split(" ")

function randomInt(max: number): number {
  const limit = Math.floor(0x100000000 / max) * max
  const buffer = new Uint32Array(1)
  do {
    globalThis.crypto.getRandomValues(buffer)
  } while (buffer[0] >= limit)
  return buffer[0] % max
}

/**
 * e.g. "AlBukhari-unta-payung-472". The name makes it familiar; the random
 * words and number are what stop somebody from guessing it.
 */
export function suggestPassword(name: string, words = 2): string {
  const prefix = name
    .normalize("NFKD")
    .replace(/[\u0027\u2018\u2019`]/g, "") // Jannatunna'im -> Jannatunnaim
    .split(/[^a-zA-Z]+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join("")
    .slice(0, 20)

  const picked = Array.from(
    { length: words },
    () => WORDS[randomInt(WORDS.length)]
  )

  return [prefix || "Masjid", ...picked, 100 + randomInt(900)].join("-")
}

const COMMON =
  /^(admin|password|masjid|surau|musholla?|qwerty|kata ?laluan)?[\d\W]*$/i

export function isAcceptablePassword(password: string): boolean {
  return password.length >= MIN_PASSWORD_LENGTH && !COMMON.test(password)
}
