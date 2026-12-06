import { NextRequest, NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { promotions, promoConflicts } from "@/db/schema";
import { seedDatabase } from "@/db/seed-data";
import type {
  DiscountType,
  PaymentMethod,
  ProductCategory,
} from "@/engine/types";

const VALID_DISCOUNT_TYPES: DiscountType[] = ["FLAT", "PERCENT", "BOGO"];
const VALID_CATEGORIES: ProductCategory[] = [
  "ELECTRONICS",
  "GROCERY",
  "FASHION",
  "SNACKS",
];
const VALID_PAYMENTS: PaymentMethod[] = [
  "UPI",
  "HDFC_CARD",
  "ICICI_CARD",
  "COD",
];

export async function GET() {
  try {
    await seedDatabase(false);

    const [promos, conflicts] = await Promise.all([
      db.select().from(promotions).orderBy(asc(promotions.id)),
      db.select().from(promoConflicts),
    ]);

    return NextResponse.json({ promos, conflicts });
  } catch (error) {
    console.error("GET /api/promos error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to load promotions";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

interface CreatePromoBody {
  code?: string;
  title?: string;
  description?: string;
  discountType?: DiscountType;
  discountValue?: number;
  maxCap?: number | null;
  minCartValue?: number;
  requiredCategory?: ProductCategory | null;
  requiredPayment?: PaymentMethod | null;
  isFirstOrderOnly?: boolean;
  isActive?: boolean;
  conflictWithIds?: number[];
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as CreatePromoBody;

    const code = body.code?.trim().toUpperCase();
    const title = body.title?.trim();
    const description = body.description?.trim() || title;

    if (!code || !title || !description) {
      return NextResponse.json(
        { error: "code, title, and description are required" },
        { status: 400 }
      );
    }

    if (
      !body.discountType ||
      !VALID_DISCOUNT_TYPES.includes(body.discountType)
    ) {
      return NextResponse.json(
        { error: "Invalid discountType. Must be FLAT, PERCENT, or BOGO." },
        { status: 400 }
      );
    }

    const discountValue = Number(body.discountValue ?? 0);
    if (!Number.isFinite(discountValue) || discountValue <= 0) {
      return NextResponse.json(
        { error: "discountValue must be a positive integer" },
        { status: 400 }
      );
    }

    const requiredCategory = body.requiredCategory ?? null;
    if (requiredCategory && !VALID_CATEGORIES.includes(requiredCategory)) {
      return NextResponse.json(
        { error: "Invalid requiredCategory" },
        { status: 400 }
      );
    }

    const requiredPayment = body.requiredPayment ?? null;
    if (requiredPayment && !VALID_PAYMENTS.includes(requiredPayment)) {
      return NextResponse.json(
        { error: "Invalid requiredPayment" },
        { status: 400 }
      );
    }

    const maxCap =
      body.maxCap !== null && body.maxCap !== undefined
        ? Math.max(1, Math.floor(Number(body.maxCap)))
        : null;
    const minCartValue = Math.max(0, Math.floor(Number(body.minCartValue ?? 0)));

    const [created] = await db
      .insert(promotions)
      .values({
        code,
        title,
        description,
        discountType: body.discountType,
        discountValue: Math.floor(discountValue),
        maxCap,
        minCartValue,
        requiredCategory,
        requiredPayment,
        isFirstOrderOnly: Boolean(body.isFirstOrderOnly),
        isActive: body.isActive ?? true,
      })
      .returning();

    const conflictIds = Array.isArray(body.conflictWithIds)
      ? body.conflictWithIds
          .map((id) => Number(id))
          .filter((id) => Number.isInteger(id) && id > 0 && id !== created.id)
      : [];

    if (conflictIds.length > 0) {
      const uniqueTargets = Array.from(new Set(conflictIds));
      await db
        .insert(promoConflicts)
        .values(
          uniqueTargets.map((targetId) => ({
            promoAId: Math.min(created.id, targetId),
            promoBId: Math.max(created.id, targetId),
            reason: `Mutually exclusive with ${created.code}`,
          }))
        )
        .onConflictDoNothing();
    }

    const allConflicts = await db.select().from(promoConflicts);

    return NextResponse.json(
      { promo: created, conflicts: allConflicts },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/promos error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to create promotion";
    const status = message.toLowerCase().includes("unique") ? 409 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
