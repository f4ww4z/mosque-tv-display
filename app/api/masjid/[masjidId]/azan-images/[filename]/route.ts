import fs from "fs"
import { sanitizeFilename } from "lib/azanUtils"
import { getContentType } from "lib/metadata"
import { storagePath } from "lib/storage"
import { NextRequest, NextResponse } from "next/server"

export const dynamic = "force-dynamic"

export async function GET(
  req: NextRequest,
  props: { params: Promise<{ masjidId: string; filename: string }> }
) {
  const params = await props.params
  // Sanitize filename to prevent path traversal attacks
  const sanitizedFilename = sanitizeFilename(params.filename)

  const filePath = storagePath(
    "masjid",
    params.masjidId,
    "azan-images",
    sanitizedFilename
  )

  if (!fs.existsSync(filePath)) {
    return NextResponse.json(
      { error: "Fail tidak ditemukan." },
      { status: 404 }
    )
  }

  const fileBuffer = fs.readFileSync(filePath)

  // Get content type based on file extension
  const contentType = getContentType(sanitizedFilename)

  return new NextResponse(fileBuffer, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  })
}
