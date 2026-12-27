import path from "path"
import { HttpError } from "./requests"

/**
 * Validates a single path segment taken from a URL. Route params arrive
 * decoded, so "..%2f..%2fetc" would otherwise escape the storage folder.
 */
export function safeSegment(segment: string): string {
  if (
    !segment ||
    segment === "." ||
    segment === ".." ||
    /[/\\\0]/.test(segment)
  ) {
    throw new HttpError("Fail tidak ditemukan.", 404)
  }

  return segment
}

/** Joins segments onto ROOT_FILES_PATH, refusing anything that escapes it. */
export function storagePath(...segments: string[]): string {
  return path.join(process.env.ROOT_FILES_PATH, ...segments.map(safeSegment))
}
