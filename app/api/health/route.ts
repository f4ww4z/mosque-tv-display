import { NextResponse } from "next/server"
import prisma from "lib/prisma"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    // Check database connection
    await prisma.$queryRaw`SELECT 1`

    return NextResponse.json({
      status: "healthy",
      timestamp: new Date().toISOString(),
      service: "masjid-signage-web",
      database: "connected",
    })
  } catch (error) {
    console.log(error)
    return NextResponse.json(
      {
        status: "unhealthy",
        timestamp: new Date().toISOString(),
        service: "masjid-signage-web",
        database: "disconnected",
      },
      { status: 503 }
    )
  }
}
