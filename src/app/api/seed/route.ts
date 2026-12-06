import { NextResponse } from "next/server";
import { formatDbError } from "@/db";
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
    const message = formatDbError(error, "Failed to seed database");
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
