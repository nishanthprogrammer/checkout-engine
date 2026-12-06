import { NextRequest, NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { promotions, promoConflicts } from "@/db/schema";
import { seedDatabase } from "@/db/seed-data";
import { evaluateCartPromos } from "@/engine/evaluator";
import { solveMWIS } from "@/engine/mwis-solver";
import type { CartContext, OptimizeResponse, PromoRule } from "@/engine/types";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<CartContext>;

    const cart: CartContext = {
      items: Array.isArray(body.items) ? body.items : [],
      paymentMethod: body.paymentMethod ?? "HDFC_CARD",
      isFirstOrder: Boolean(body.isFirstOrder),
    };

    // Auto-seed on first load if promotions table is empty
    await seedDatabase(false);

    const [promoRows, conflictRows] = await Promise.all([
      db.select().from(promotions).orderBy(asc(promotions.id)),
      db.select().from(promoConflicts),
    ]);

    const rules: PromoRule[] = promoRows.map((row) => ({
      id: row.id,
      code: row.code,
      title: row.title,
      description: row.description,
      discountType: row.discountType,
      discountValue: row.discountValue,
      maxCap: row.maxCap,
      minCartValue: row.minCartValue,
      requiredCategory: row.requiredCategory,
      requiredPayment: row.requiredPayment,
      isFirstOrderOnly: row.isFirstOrderOnly,
      isActive: row.isActive,
      createdAt: row.createdAt,
    }));

    const { subtotal, eligibleNodes, ineligibleNodes } = evaluateCartPromos(
      cart,
      rules
    );

    const { solver, sortedNodes, blockedByConflict } = solveMWIS(
      eligibleNodes,
      conflictRows
    );

    const finalPayable = Math.max(0, subtotal - solver.optimalSavings);

    const response: OptimizeResponse = {
      subtotal,
      finalPayable,
      eligibleNodes: sortedNodes,
      ineligibleNodes,
      blockedByConflict,
      solver,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("POST /api/optimize error:", error);
    const message =
      error instanceof Error ? error.message : "Optimization failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
