import type {
  CartContext,
  EligiblePromoNode,
  IneligiblePromoNode,
  PromoRule,
} from "./types";

export interface EvaluationOutput {
  subtotal: number;
  eligibleNodes: EligiblePromoNode[];
  ineligibleNodes: IneligiblePromoNode[];
}

/**
 * Step 1: Evaluates rule eligibility & exact ₹ savings for the current cart.
 */
export function evaluateCartPromos(
  cart: CartContext,
  rules: PromoRule[]
): EvaluationOutput {
  const subtotal = cart.items.reduce(
    (sum, item) => sum + Math.max(0, item.price) * Math.max(0, item.qty),
    0
  );

  const eligibleNodes: EligiblePromoNode[] = [];
  const ineligibleNodes: IneligiblePromoNode[] = [];

  for (const rule of rules) {
    if (!rule.isActive) {
      ineligibleNodes.push({
        ...rule,
        reason: "Promotion is currently inactive",
      });
      continue;
    }

    if (rule.isFirstOrderOnly && !cart.isFirstOrder) {
      ineligibleNodes.push({
        ...rule,
        reason: "Valid for first-time customers only",
      });
      continue;
    }

    if (rule.requiredPayment && rule.requiredPayment !== cart.paymentMethod) {
      ineligibleNodes.push({
        ...rule,
        reason: `Requires ${rule.requiredPayment}`,
      });
      continue;
    }

    if (subtotal < rule.minCartValue) {
      const shortfall = rule.minCartValue - subtotal;
      ineligibleNodes.push({
        ...rule,
        reason: `Requires ₹${shortfall.toLocaleString("en-IN")} more in cart`,
      });
      continue;
    }

    const applicableItems = rule.requiredCategory
      ? cart.items.filter(
          (item) => item.category === rule.requiredCategory && item.qty > 0
        )
      : cart.items.filter((item) => item.qty > 0);

    const applicableSubtotal = applicableItems.reduce(
      (sum, item) => sum + item.price * item.qty,
      0
    );

    if (applicableItems.length === 0 || applicableSubtotal <= 0) {
      ineligibleNodes.push({
        ...rule,
        reason: rule.requiredCategory
          ? `Requires ${rule.requiredCategory} items in cart`
          : "Cart is empty",
      });
      continue;
    }

    let computedSavings = 0;

    if (rule.discountType === "FLAT") {
      computedSavings = Math.min(rule.discountValue, applicableSubtotal);
    } else if (rule.discountType === "PERCENT") {
      const rawDiscount = Math.floor(
        (applicableSubtotal * rule.discountValue) / 100
      );
      computedSavings =
        rule.maxCap !== null && rule.maxCap !== undefined
          ? Math.min(rawDiscount, rule.maxCap)
          : rawDiscount;
    } else if (rule.discountType === "BOGO") {
      computedSavings = applicableItems.reduce(
        (sum, item) => sum + Math.floor(item.qty / 2) * item.price,
        0
      );
    }

    if (computedSavings <= 0) {
      ineligibleNodes.push({
        ...rule,
        reason:
          rule.discountType === "BOGO"
            ? "Requires quantity 2+ of an eligible item for BOGO"
            : "No applicable savings for current cart",
      });
      continue;
    }

    eligibleNodes.push({
      ...rule,
      computedSavings,
      applicableSubtotal,
    });
  }

  return {
    subtotal,
    eligibleNodes,
    ineligibleNodes,
  };
}
