import { NextResponse } from "next/server";
import { seedDatabase } from "@/db/seed-data";

export async function POST() {
  try {
    const result = await seedDatabase(true);
    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (error) {
    console.error("POST /api/seed error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to seed database";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
