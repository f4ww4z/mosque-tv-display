# Indonesia support: spec

## Goals
1. Bahasa Indonesia for the TV display, login and all admin pages. Marketing pages (home, about, contact, subscribe, privacy, public events/facilities) are out of scope.
2. Muhammadiyah (KHGT) prayer times next to JAKIM.
3. Superadmin CRUD for masjids/suraus/musholas, with one location autocomplete covering Malaysia and Indonesia.
4. Close the unauthenticated settings endpoint.

Existing Malaysian masjids must behave exactly as before. TVs stay open for months running OLD client code, so existing public GET endpoints keep their current params and response fields (only add).

## 1. Data model (Prisma, one additive migration)
- `MasjidType`: add `MUSHOLA`.
- `enum PrayerMethod { JAKIM MUHAMMADIYAH }`
- `Masjid`: `cityId`/`city` become optional; add `prayerMethod PrayerMethod @default(JAKIM)`, `locationName String?`, `latitude Float?`, `longitude Float?`, `timezone String @default("Asia/Kuala_Lumpur")`.
- Invariant, enforced in the API: JAKIM => cityId set, lat/lng/locationName null, country "Malaysia". MUHAMMADIYAH => lat/lng/locationName set, cityId null, country "Indonesia".
- `phone` and `email` stay non-null but may be `""` (not every mushola has them).
- Never run seed or migrations against the live DB (port 7002). Use a throwaway Postgres.

## 2. Muhammadiyah API (verified 2026-12-27)
Base `https://api-khgt.muhammadiyah.or.id/api/sholat`, overridable with env `KHGT_API_URL` (default in code). JSON POST, no key.
- `POST /search {"q":"Kalasan"}` -> `{success, data:[{id,name:"Kalasan, Sleman Regency, Special Region of Yogyakarta, 55571, Indonesia",lat:"-7.7698",lng:"110.4671"}]}`. Global results, strings for coordinates. Whole words only: "slem" does not find Sleman.
- `POST /schedule {lat,lng,date:"2027-02-01",mode:"monthly_masehi"}` -> `{success, data:{timezone:7,elevation:134,schedules:[{date:"2027-02-01",hijri:"24 Syaban 1448 H",imsak:"04:16",subuh,terbit,dhuha,dzuhur,ashar,maghrib,isya}]}}` (whole Gregorian month). `mode:"daily"` gives one day. An unknown mode silently returns one day, so validate the row count.
- timezone is 7/8/9 -> `Asia/Jakarta` / `Asia/Makassar` / `Asia/Jayapura`.
- Hijri names: Muharam, Safar, Rabiul Awal, Rabiul Akhir, Jumadil Awal, Jumadil Akhir, Rajab, Syaban, Ramadhan, Syawal, Zulkaidah, Zulhijah. Throw on an unknown name.
- Docs ask integrators to cache.

`lib/khgtApi.ts`: `getYearlyKhgtData(lat, lng, year)` fetches 12 months (at most 3 at once, with timeouts), plus 1 January of the next year so the 31 December "tomorrow" Hijri date is exact. Normalise to the existing `JAKIMPrayerTimesResponse` shape (`date` "DD-MMM-YYYY" English, `hijri` "YYYY-MM-DD", times "HH:mm:00", terbit->syuruk). Validate completeness before caching to `ROOT_FILES_PATH/prayer_times_khgt_{year}_{lat}_{lng}.json` (write temp file, then rename). Dedupe concurrent requests in-process. Failure -> `HttpError("PRAYER_SOURCE_DOWN", 503)`.

## 3. Prayer endpoints
- `GET /api/prayer/yearly?masjidId=&year=`: new form, both methods. `year` optional, must be within 1 of the current year; default is the current year in the masjid's timezone. Adds `method: "JAKIM"|"MUHAMMADIYAH"` to the payload.
- The old form `?city=&countryCode=MY` keeps working. `/api/prayer` likewise gains `masjidId`.
- Year bug to fix: the server uses the UTC year, so on 1 January there is no data until 07:00 WIB / 08:00 MYT. Compute the year in the masjid's timezone (old form: Asia/Kuala_Lumpur). Before caching JAKIM data, check that its rows are for the requested year.
- `getPrayerTimeFromYearlyData(yearly, date, {lang, timezone, method})` in `lib/prayerUtils.ts`; options default to today's behaviour. Hijri month names and the Gregorian date follow `lang`: id uses the KHGT names above and e.g. "Minggu, 27 Desember 2026".

## 4. API contract
```ts
type LocationValue =
  | { method: "JAKIM"; cityId: number; label: string }
  | { method: "MUHAMMADIYAH"; label: string; latitude: number; longitude: number }
interface LocationOption { value: string; label: string; location: LocationValue }
interface LocationGroup { label: string; options: LocationOption[] } // "Malaysia (JAKIM)", "Indonesia (Muhammadiyah)"
```
- `GET /api/locations?q=` (login required): Malaysian cities matching city, state or zone code (label "Kuala Nerus, Terengganu (TRG01)") and, for q of 3+ characters, KHGT results in Indonesia only (last name part is "Indonesia"), deduped. If KHGT fails, still return Malaysian results, with `khgtUnavailable: true`. Response `{groups, khgtUnavailable}`.
- Profile GET adds `location: LocationValue | null`, `timezone`, `prayerMethod`; `city` may be null; `zones` stays. Profile PUT accepts `location` (still accepts `city.id` for old clients). When a KHGT location changes, the server calls `/schedule` once to validate it and derive the timezone; it never trusts a client timezone.
- Settings GET adds `timezone`, `prayerMethod`, `locationKey` (stable string for client cache keys). `city` falls back to `locationName`.
- Settings PUT and PATCH require login. PATCH accepts only known settings fields.
- Superadmin, under `/api/admin` (already role-checked in `handleRequest`):
  - `GET /api/admin/masjids` list with location label, method, admins.
  - `POST /api/admin/masjids` creates masjid + settings (language `id` for Indonesia, `ms` for Malaysia) + world clocks like `/api/plan`, and optionally one admin login `{fullName,email,phoneNumber,password}`; 409 if the email is taken. No hardcoded extra admins.
  - `GET|PUT|DELETE /api/admin/masjids/[masjidId]`. DELETE needs `confirmName` equal to the masjid name, removes dependants in one transaction, MASJID_ADMIN users of that masjid included (never a SUPERADMIN: null their masjidId), then its files directory.
- Phone and email are optional for masjids but validated when given. Postcode is 5 digits.

## 5. i18n
- No new dependency. `lib/i18n/`: typed dictionaries, `ms` the source of truth, `id` checked for completeness by TypeScript. Signage strings also have `en`, since English is an existing TV language option.
- TV: `settings.language` (ms | en | id) drives every string, prayer name and date, including countdowns, azan announcement, overlays and the source-down screen (names JAKIM or Muhammadiyah as appropriate). Unknown language falls back to ms.
- Admin and login: Melayu/Indonesia switcher in the navbar and on the login page, stored in localStorage `ptm_ui_lang`, default ms. No hydration mismatch. `<html lang>` follows.
- API errors: `fetchJson` (and raw `fetch` calls in admin components) send `X-UI-Lang`; `handleRequest` translates known Malay messages with a map. `statusText` must stay valid in an HTTP header.
- Use natural Indonesian, not Malay with the spelling changed: Kata Sandi, Masuk/Keluar, Pengaturan, Dasbor, Simpan, Unggah, Hapus, Kode Pos, Nomor Telepon, Kegiatan, Musala/Mushola -> "Mushola", Subuh/Terbit/Dzuhur/Ashar/Maghrib/Isya.
- `MasjidSettings` gets the Indonesia language option. `PRAYER_NAME_MAP` gains dzuhur, ashar, isya, or is replaced by prayer keys.

## 6. TV client
- Clocks, countdowns, next/current prayer, day and year rollover and the Maghrib Hijri switch use the masjid's timezone, not UTC+8 or the browser's zone.
- Yearly cache keyed by `locationKey` + year. When the location changes, never show the old location's times.
- Zoom: when logged in, save to the server as now. Otherwise keep it in localStorage for that masjid, and drop the local override once the server's zoom value changes. No failing request, no error.
- Keep the user's uncommitted offline-indicator change in `components/Signage/index.tsx`.

## 7. Admin UI
- `/admin/masjids`: list with search, create, edit, delete (type the name to confirm), links to the TV display and to each masjid's pages. Reachable from superadmin navigation; `/admin/dashboard` goes there instead of the current broken carousel section (it calls a nonexistent `/api/carousel`).
- `components/LocationSelect.tsx`: `({value, onChange, inputId}: {value: LocationValue | null, onChange: (v: LocationValue | null) => void, inputId?: string})`, react-select Async, debounced, existing dark styling, used by both the superadmin form and `MasjidProfile`. Hint text suggests a full kecamatan or kabupaten name.
- Superadmins may open and edit any masjid's pages.

## 8. Mushola Jannatunna'im
Type MUSHOLA, name `Jannatunna'im`, Karang Kalasan, Kalasan, Sleman, DIY, 55571. KHGT location "Kalasan, Sleman Regency, ..." (-7.7698, 110.4671), language id. Added by the main session at rollout, not by implementers.

## Acceptance
- API output for Kalasan matches the PDFs: 2027-02-08 is 1 Ramadhan 1448, 04:19 04:29 05:38 11:54 15:10 18:07 19:18; 2026-12-27 is 18 Rajab 1448, 03:56 04:06 05:20 11:41 15:08 17:59 19:15.
- `npx tsc --noEmit`, `npm run lint` and `npm run build` pass.

## Passwords
- Any logged-in user (MASJID_ADMIN or SUPERADMIN) changes their own password at `/account/password` with the old password, the new one and a confirmation. No email is sent.
- A SUPERADMIN sets a new password for a MASJID_ADMIN from `/admin/masjids`, without the old one. Superadmin passwords cannot be reset this way.
- New passwords must pass `isAcceptablePassword` (at least 10 characters, not easily guessed).
- `POST /api/auth/password` `{oldPassword, newPassword, confirmPassword}` -> `{token}`, a fresh token so this device stays signed in. A wrong old password is 400. Attempts are rate limited separately from login, and counted before the password is checked so parallel guesses cannot pass the limit. A superadmin reset made during a change wins.
- `POST /api/admin/users/[userId]/password` `{newPassword}` -> `{success: true}`. 404 unknown user, 403 target is not a MASJID_ADMIN.
- Session tokens carry `pw`, a keyed fingerprint of the password hash (never the hash). Every authenticated request loads the user from the database, so changing or resetting a password ends that user's other sessions (401), and role and masjid are always current. Tokens issued without `pw` are rejected, so everyone signs in again once after this is deployed.
