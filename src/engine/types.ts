export type ProductCategory = "ELECTRONICS" | "GROCERY" | "FASHION" | "SNACKS";

export type PaymentMethod = "UPI" | "HDFC_CARD" | "ICICI_CARD" | "COD";

export type DiscountType = "FLAT" | "PERCENT" | "BOGO";

export interface CartItem {
  id: string;
  name: string;
  category: ProductCategory;
  price: number;
  qty: number;
}

export interface CartContext {
  items: CartItem[];
  paymentMethod: PaymentMethod;
  isFirstOrder: boolean;
}

export interface PromoRule {
  id: number;
  code: string;
  title: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  maxCap: number | null;
  minCartValue: number;
  requiredCategory: ProductCategory | null;
  requiredPayment: PaymentMethod | null;
  isFirstOrderOnly: boolean;
  isActive: boolean;
  createdAt?: Date | string;
}

export interface ConflictEdge {
  promoAId: number;
  promoBId: number;
  reason: string;
}

export interface EligiblePromoNode extends PromoRule {
  computedSavings: number;
  applicableSubtotal: number;
}

export interface IneligiblePromoNode extends PromoRule {
  reason: string;
}

export interface BlockedPromoNode extends EligiblePromoNode {
  blockedBy: string[];
}

export interface SolverResult {
  optimalPromos: EligiblePromoNode[];
  optimalSavings: number;
  greedyPromos: EligiblePromoNode[];
  greedySavings: number;
  extraSavingsOverGreedy: number;
  nodesExplored: number;
  prunedBranches: number;
  executionTimeMs: number;
  conflictPairsInEligible: ConflictEdge[];
}

export interface OptimizeResponse {
  subtotal: number;
  finalPayable: number;
  eligibleNodes: EligiblePromoNode[];
  ineligibleNodes: IneligiblePromoNode[];
  blockedByConflict: BlockedPromoNode[];
  solver: SolverResult;
}
