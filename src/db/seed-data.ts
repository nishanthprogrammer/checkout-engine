import { count, sql } from "drizzle-orm";
import { db } from "./index";
import { promotions, promoConflicts, type NewPromotionRow } from "./schema";
export { DEFAULT_CART_ITEMS, CATALOG_ITEMS } from "@/engine/catalog";

export const SEED_PROMOTIONS: NewPromotionRow[] = [
  {
    code: "MEGA400",
    title: "Mega Cart Flat ₹400 Off",
    description: "Flat ₹400 instant discount on total orders above ₹2,000.",
    discountType: "FLAT",
    discountValue: 400,
    maxCap: null,
    minCartValue: 2000,
    requiredCategory: null,
    requiredPayment: null,
    isFirstOrderOnly: false,
    isActive: true,
  },
  {
    code: "HDFC15",
    title: "HDFC Bank Card 15% Off",
    description: "15% instant discount on HDFC Credit/Debit cards up to ₹300.",
    discountType: "PERCENT",
    discountValue: 15,
    maxCap: 300,
    minCartValue: 0,
    requiredCategory: null,
    requiredPayment: "HDFC_CARD",
    isFirstOrderOnly: false,
    isActive: true,
  },
  {
    code: "GROCERY20",
    title: "Fresh Grocery 20% Saver",
    description: "20% off on Grocery items up to ₹250.",
    discountType: "PERCENT",
    discountValue: 20,
    maxCap: 250,
    minCartValue: 0,
    requiredCategory: "GROCERY",
    requiredPayment: null,
    isFirstOrderOnly: false,
    isActive: true,
  },
  {
    code: "ELEC12",
    title: "Electronics Festival 12%",
    description: "12% off on Electronics items up to ₹350.",
    discountType: "PERCENT",
    discountValue: 12,
    maxCap: 350,
    minCartValue: 0,
    requiredCategory: "ELECTRONICS",
    requiredPayment: null,
    isFirstOrderOnly: false,
    isActive: true,
  },
  {
    code: "BOGO_SNACKS",
    title: "Snacks Buy 1 Get 1 Free",
    description: "Buy 1 Get 1 Free on all Snacks items (every 2nd unit free).",
    discountType: "BOGO",
    discountValue: 100,
    maxCap: null,
    minCartValue: 0,
    requiredCategory: "SNACKS",
    requiredPayment: null,
    isFirstOrderOnly: false,
    isActive: true,
  },
  {
    code: "UPI150",
    title: "UPI Instant ₹150 Cashback",
    description: "Flat ₹150 instant cashback on UPI orders above ₹1,000.",
    discountType: "FLAT",
    discountValue: 150,
    maxCap: null,
    minCartValue: 1000,
    requiredCategory: null,
    requiredPayment: "UPI",
    isFirstOrderOnly: false,
    isActive: true,
  },
  {
    code: "ICICI15",
    title: "ICICI Card 15% Instant Off",
    description: "15% instant discount on ICICI Bank cards up to ₹300.",
    discountType: "PERCENT",
    discountValue: 15,
    maxCap: 300,
    minCartValue: 0,
    requiredCategory: null,
    requiredPayment: "ICICI_CARD",
    isFirstOrderOnly: false,
    isActive: true,
  },
  {
    code: "FIRST250",
    title: "Welcome First Order ₹250",
    description: "₹250 flat off for first-time customers on orders above ₹1,200.",
    discountType: "FLAT",
    discountValue: 250,
    maxCap: null,
    minCartValue: 1200,
    requiredCategory: null,
    requiredPayment: null,
    isFirstOrderOnly: true,
    isActive: true,
  },
  {
    code: "SUPER_SAVER",
    title: "Super Saver ₹350 Flat",
    description: "₹350 flat discount on high-value carts above ₹2,500.",
    discountType: "FLAT",
    discountValue: 350,
    maxCap: null,
    minCartValue: 2500,
    requiredCategory: null,
    requiredPayment: null,
    isFirstOrderOnly: false,
    isActive: true,
  },
  {
    code: "FASHION100",
    title: "Fashion Wardrobe ₹100 Off",
    description: "Flat ₹100 off on Fashion items (stackable with most offers).",
    discountType: "FLAT",
    discountValue: 100,
    maxCap: null,
    minCartValue: 600,
    requiredCategory: "FASHION",
    requiredPayment: null,
    isFirstOrderOnly: false,
    isActive: true,
  },
];

export const SEED_CONFLICT_SPECS: Array<{
  codeA: string;
  codeB: string;
  reason: string;
}> = [
  // MEGA400 conflicts with: HDFC15, GROCERY20, ELEC12, UPI150, FIRST250
  {
    codeA: "MEGA400",
    codeB: "HDFC15",
    reason: "Sitewide mega coupon cannot stack with HDFC bank instant discount",
  },
  {
    codeA: "MEGA400",
    codeB: "GROCERY20",
    reason: "Sitewide mega coupon excludes category-level Grocery percentage offer",
  },
  {
    codeA: "MEGA400",
    codeB: "ELEC12",
    reason: "Sitewide mega coupon excludes category-level Electronics offer",
  },
  {
    codeA: "MEGA400",
    codeB: "UPI150",
    reason: "Sitewide mega coupon cannot combine with UPI cashback",
  },
  {
    codeA: "MEGA400",
    codeB: "FIRST250",
    reason: "First-order welcome coupon cannot stack with Mega400",
  },

  // HDFC15 conflicts with: ICICI15, UPI150 (plus MEGA400 above)
  {
    codeA: "HDFC15",
    codeB: "ICICI15",
    reason: "Only one bank card discount can apply per checkout",
  },
  {
    codeA: "HDFC15",
    codeB: "UPI150",
    reason: "Bank card offer cannot stack with UPI payment cashback",
  },

  // ICICI15 conflicts with: UPI150 (plus HDFC15 above)
  {
    codeA: "ICICI15",
    codeB: "UPI150",
    reason: "ICICI card offer cannot stack with UPI payment cashback",
  },

  // SUPER_SAVER conflicts with: GROCERY20, ELEC12, BOGO_SNACKS, FIRST250
  {
    codeA: "SUPER_SAVER",
    codeB: "GROCERY20",
    reason: "Super Saver flat offer excludes Grocery category coupon",
  },
  {
    codeA: "SUPER_SAVER",
    codeB: "ELEC12",
    reason: "Super Saver flat offer excludes Electronics category coupon",
  },
  {
    codeA: "SUPER_SAVER",
    codeB: "BOGO_SNACKS",
    reason: "Super Saver flat offer cannot combine with Snacks BOGO",
  },
  {
    codeA: "SUPER_SAVER",
    codeB: "FIRST250",
    reason: "Super Saver flat offer cannot combine with First Order coupon",
  },
];

async function ensureTablesExist(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "promotions" (
      "id" serial PRIMARY KEY NOT NULL,
      "code" text NOT NULL UNIQUE,
      "title" text NOT NULL,
      "description" text NOT NULL,
      "discount_type" text NOT NULL,
      "discount_value" integer NOT NULL,
      "max_cap" integer,
      "min_cart_value" integer DEFAULT 0 NOT NULL,
      "required_category" text,
      "required_payment" text,
      "is_first_order_only" boolean DEFAULT false NOT NULL,
      "is_active" boolean DEFAULT true NOT NULL,
      "created_at" timestamp DEFAULT now() NOT NULL
    )
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "promo_conflicts" (
      "promo_a_id" integer NOT NULL REFERENCES "promotions"("id") ON DELETE CASCADE,
      "promo_b_id" integer NOT NULL REFERENCES "promotions"("id") ON DELETE CASCADE,
      "reason" text DEFAULT 'Mutually exclusive promotion' NOT NULL,
      CONSTRAINT "promo_conflicts_promo_a_id_promo_b_id_pk" PRIMARY KEY("promo_a_id", "promo_b_id")
    )
  `);
}

/**
 * Seeds the database with the 10 realistic Indian checkout promotions and
 * mutual-exclusion conflict edges.
 * If reset=true, wipes existing rows and inserts fresh seed data.
 * If reset=false, only seeds when the promotions table is empty.
 */
export async function seedDatabase(reset = false): Promise<{
  seeded: boolean;
  promotionsCount: number;
  conflictsCount: number;
}> {
  await ensureTablesExist();

  if (!reset) {
    const [{ total }] = await db
      .select({ total: count() })
      .from(promotions);
    if (Number(total) > 0) {
      const [{ conflictsTotal }] = await db
        .select({ conflictsTotal: count() })
        .from(promoConflicts);
      return {
        seeded: false,
        promotionsCount: Number(total),
        conflictsCount: Number(conflictsTotal),
      };
    }
  } else {
    await db.delete(promoConflicts);
    await db.delete(promotions);
  }

  const insertedPromos = await db
    .insert(promotions)
    .values(SEED_PROMOTIONS)
    .returning();

  const codeToId = new Map<string, number>();
  for (const promo of insertedPromos) {
    codeToId.set(promo.code, promo.id);
  }

  const conflictRows: Array<{
    promoAId: number;
    promoBId: number;
    reason: string;
  }> = [];
  const seenPairs = new Set<string>();

  for (const spec of SEED_CONFLICT_SPECS) {
    const idA = codeToId.get(spec.codeA);
    const idB = codeToId.get(spec.codeB);
    if (!idA || !idB || idA === idB) continue;

    const promoAId = Math.min(idA, idB);
    const promoBId = Math.max(idA, idB);
    const key = `${promoAId}-${promoBId}`;
    if (seenPairs.has(key)) continue;
    seenPairs.add(key);

    conflictRows.push({
      promoAId,
      promoBId,
      reason: spec.reason,
    });
  }

  if (conflictRows.length > 0) {
    await db.insert(promoConflicts).values(conflictRows);
  }

  return {
    seeded: true,
    promotionsCount: insertedPromos.length,
    conflictsCount: conflictRows.length,
  };
}
