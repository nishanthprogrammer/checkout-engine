import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { promoConflicts } from "@/db/schema";

interface ConflictPayload {
  promoAId?: number;
  promoBId?: number;
  reason?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as ConflictPayload;
    const rawA = Number(body.promoAId);
    const rawB = Number(body.promoBId);

    if (
      !Number.isInteger(rawA) ||
      !Number.isInteger(rawB) ||
      rawA <= 0 ||
      rawB <= 0 ||
      rawA === rawB
    ) {
      return NextResponse.json(
        { error: "Two distinct valid promotion IDs are required." },
        { status: 400 }
      );
    }

    const promoAId = Math.min(rawA, rawB);
    const promoBId = Math.max(rawA, rawB);
    const reason =
      body.reason?.trim() || "Mutually exclusive promotion rule";

    const [edge] = await db
      .insert(promoConflicts)
      .values({ promoAId, promoBId, reason })
      .onConflictDoUpdate({
        target: [promoConflicts.promoAId, promoConflicts.promoBId],
        set: { reason },
      })
      .returning();

    return NextResponse.json({ ok: true, edge }, { status: 201 });
  } catch (error) {
    console.error("POST /api/conflicts error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to create conflict";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    let rawA = Number(searchParams.get("promoAId"));
    let rawB = Number(searchParams.get("promoBId"));

    if (!Number.isInteger(rawA) || !Number.isInteger(rawB)) {
      const body = (await request.json().catch(() => ({}))) as ConflictPayload;
      rawA = Number(body.promoAId);
      rawB = Number(body.promoBId);
    }

    if (
      !Number.isInteger(rawA) ||
      !Number.isInteger(rawB) ||
      rawA <= 0 ||
      rawB <= 0 ||
      rawA === rawB
    ) {
      return NextResponse.json(
        { error: "Two distinct valid promotion IDs are required." },
        { status: 400 }
      );
    }

    const promoAId = Math.min(rawA, rawB);
    const promoBId = Math.max(rawA, rawB);

    await db
      .delete(promoConflicts)
      .where(
        and(
          eq(promoConflicts.promoAId, promoAId),
          eq(promoConflicts.promoBId, promoBId)
        )
      );

    return NextResponse.json({ ok: true, promoAId, promoBId });
  } catch (error) {
    console.error("DELETE /api/conflicts error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to delete conflict";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
