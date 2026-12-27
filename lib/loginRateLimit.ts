import { HttpError } from "./requests"

interface Bucket {
  failures: number
  resetAt: number
}

const MAX_BUCKETS = 10_000

/** Failed attempts allowed per window. In memory: the app is one process. */
const LIMITS = {
  // one person mistyping, or one attacker on one account
  "ip+email": { max: 8, windowMs: 15 * 60 * 1000 },
  // one attacker trying many accounts
  ip: { max: 30, windowMs: 15 * 60 * 1000 },
  // many attackers on one account
  email: { max: 20, windowMs: 60 * 60 * 1000 },
}

const buckets = new Map<string, Bucket>()

function entries(ip: string, email: string) {
  const e = email.trim().toLowerCase()
  return [
    { key: `ip+email:${ip}:${e}`, ...LIMITS["ip+email"] },
    { key: `ip:${ip}`, ...LIMITS.ip },
    { key: `email:${e}`, ...LIMITS.email },
  ]
}

/**
 * Counts the attempt before the password is checked, so that many guesses sent
 * at once can't all get in. Call `clearLoginAttempt` when it turns out right.
 */
export function countLoginAttempt(ip: string, email: string) {
  const now = Date.now()

  for (const { key, max } of entries(ip, email)) {
    const bucket = buckets.get(key)
    if (bucket && bucket.resetAt > now && bucket.failures >= max) {
      throw new HttpError(
        "Terlalu banyak percubaan. Sila cuba lagi sebentar lagi.",
        429
      )
    }
  }

  if (buckets.size > MAX_BUCKETS) {
    buckets.forEach((bucket, key) => {
      if (bucket.resetAt <= now) buckets.delete(key)
    })
  }

  for (const { key, windowMs } of entries(ip, email)) {
    const bucket = buckets.get(key)
    if (bucket && bucket.resetAt > now) {
      bucket.failures++
    } else {
      buckets.set(key, { failures: 1, resetAt: now + windowMs })
    }
  }
}

export function clearLoginAttempt(ip: string, email: string) {
  const [own, ...shared] = entries(ip, email)
  buckets.delete(own.key)

  // take back only this attempt: the others' failures still count
  for (const { key } of shared) {
    const bucket = buckets.get(key)
    if (bucket && bucket.failures > 0) bucket.failures--
  }
}
