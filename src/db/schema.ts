import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  primaryKey,
} from "drizzle-orm/pg-core";
import type {
  DiscountType,
  PaymentMethod,
  ProductCategory,
} from "@/engine/types";

export const promotions = pgTable("promotions", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  discountType: text("discount_type").$type<DiscountType>().notNull(),
  discountValue: integer("discount_value").notNull(),
  maxCap: integer("max_cap"),
  minCartValue: integer("min_cart_value").default(0).notNull(),
  requiredCategory: text("required_category").$type<ProductCategory | null>(),
  requiredPayment: text("required_payment").$type<PaymentMethod | null>(),
  isFirstOrderOnly: boolean("is_first_order_only").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const promoConflicts = pgTable(
  "promo_conflicts",
  {
    promoAId: integer("promo_a_id")
      .notNull()
      .references(() => promotions.id, { onDelete: "cascade" }),
    promoBId: integer("promo_b_id")
      .notNull()
      .references(() => promotions.id, { onDelete: "cascade" }),
    reason: text("reason").default("Mutually exclusive promotion").notNull(),
  },
  (table) => [primaryKey({ columns: [table.promoAId, table.promoBId] })]
);

export type PromotionRow = typeof promotions.$inferSelect;
export type NewPromotionRow = typeof promotions.$inferInsert;
export type PromoConflictRow = typeof promoConflicts.$inferSelect;
export type NewPromoConflictRow = typeof promoConflicts.$inferInsert;
