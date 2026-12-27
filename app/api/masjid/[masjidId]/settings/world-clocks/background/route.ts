import fs from "fs"
import { getContentType } from "lib/metadata"
import { handleRequest } from "lib/requests"
import { storagePath } from "lib/storage"
import { NextRequest, NextResponse } from "next/server"
import path from "path"

export async function GET(
  req: NextRequest,
  props: { params: Promise<{ filename: string; masjidId: string }> }
) {
  const params = await props.params
  return handleRequest(
    req,
    async () => {
      const worldClocksDir = storagePath(
        "masjid",
        params.masjidId,
        "worldClocks"
      )

      let filename: string
      let file: Buffer

      fs.readdirSync(worldClocksDir).forEach((f) => {
        filename = f
        file = fs.readFileSync(path.join(worldClocksDir, f))
      })

      return new NextResponse(file, {
        headers: {
          "Content-Type": getContentType(filename),
          "Content-Disposition": `attachment; filename=${filename}`,
        },
      })
    },
    false
  )
}
