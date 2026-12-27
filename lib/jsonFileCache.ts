import * as fs from "fs"
import * as path from "path"

/**
 * Returns the parsed content of a cache file, or null if it is missing or corrupt.
 */
export function readJsonCache<T>(filePath: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T
  } catch {
    return null
  }
}

/**
 * Writes to a temporary file first, then renames, so readers never see a
 * partially written cache file.
 */
export function writeJsonCache(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`
  fs.writeFileSync(tmpPath, JSON.stringify(data), "utf-8")
  fs.renameSync(tmpPath, filePath)
}
