import fs from "fs"
import { getContentType } from "lib/metadata"
import { handleRequest } from "lib/requests"
import { safeSegment, storagePath } from "lib/storage"
import { NextRequest, NextResponse } from "next/server"
import path from "path"

export async function GET(
  req: NextRequest,
  props: {
    params: Promise<{ filename: string; masjidId: string; facilityId: string }>
  }
) {
  const params = await props.params
  return handleRequest(
    req,
    async () => {
      const facilityDir = storagePath(
        "masjid",
        params.masjidId,
        "facilities",
        params.facilityId
      )

      const file = fs.readFileSync(
        path.join(facilityDir, safeSegment(params.filename))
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
