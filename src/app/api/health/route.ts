import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const timestamp = new Date().toISOString();

  if (!process.env.DATABASE_URL) {
    return NextResponse.json({
      status: "ok",
      database: "not_configured",
      timestamp,
    });
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      status: "ok",
      database: "connected",
      timestamp,
    });
  } catch (error) {
    console.error("Healthcheck DB error:", error);
    return NextResponse.json(
      {
        status: "degraded",
        database: "unreachable",
        timestamp,
      },
      { status: 503 }
    );
  }
}
