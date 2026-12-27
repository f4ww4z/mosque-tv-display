import fs from "fs"
import { getContentType } from "lib/metadata"
import { handleRequest } from "lib/requests"
import { safeSegment, storagePath } from "lib/storage"
import { NextRequest, NextResponse } from "next/server"
import path from "path"

export async function GET(
  req: NextRequest,
  props: {
    params: Promise<{ filename: string; masjidId: string; eventId: string }>
  }
) {
  const params = await props.params
  return handleRequest(
    req,
    async () => {
      const eventDir = storagePath(
        "masjid",
        params.masjidId,
        "events",
        params.eventId
      )

      const file = fs.readFileSync(
        path.join(eventDir, safeSegment(params.filename))
      )

      return new NextResponse(file, {
        headers: {
          "Content-Type": getContentType(params.filename),
          "Content-Disposition": `attachment; filename=${params.filename}`,
        },
      })
    },
    false
  )
}
