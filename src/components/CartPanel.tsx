"use client";

import React from "react";
import {
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  UserCheck,
} from "lucide-react";
import { CATALOG_ITEMS } from "@/engine/catalog";
import type {
  CartContext,
  CartItem,
  EligiblePromoNode,
  PaymentMethod,
  ProductCategory,
} from "@/engine/types";

interface CartPanelProps {
  cart: CartContext;
  subtotal: number;
  optimalPromos: EligiblePromoNode[];
  optimalSavings: number;
  finalPayable: number;
  onUpdateCart: (next: CartContext) => void;
  onResetDefaultCart: () => void;
}

const PAYMENT_METHODS: Array<{
  id: PaymentMethod;
  label: string;
  hint: string;
}> = [
  { id: "HDFC_CARD", label: "HDFC Card", hint: "15% up to ₹300" },
  { id: "ICICI_CARD", label: "ICICI Card", hint: "15% up to ₹300" },
  { id: "UPI", label: "UPI", hint: "₹150 cashback" },
  { id: "COD", label: "COD", hint: "Cash on delivery" },
];

const CATEGORY_BADGE: Record<ProductCategory, string> = {
  ELECTRONICS: "border-cyan-500/30 bg-cyan-500/10 text-cyan-300",
  GROCERY: "border-lime-500/30 bg-lime-500/10 text-lime-300",
  SNACKS: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  FASHION: "border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-300",
};

export function CartPanel({
  cart,
  subtotal,
  optimalPromos,
  optimalSavings,
  finalPayable,
  onUpdateCart,
  onResetDefaultCart,
}: CartPanelProps) {
  const handleQtyChange = (itemId: string, delta: number) => {
    const nextItems = cart.items
      .map((item) =>
        item.id === itemId ? { ...item, qty: item.qty + delta } : item
      )
      .filter((item) => item.qty > 0);
    onUpdateCart({ ...cart, items: nextItems });
  };

  const handleRemoveItem = (itemId: string) => {
    onUpdateCart({
      ...cart,
      items: cart.items.filter((item) => item.id !== itemId),
    });
  };

  const handleQuickAdd = (catalogItem: Omit<CartItem, "qty">) => {
    const existing = cart.items.find((i) => i.id === catalogItem.id);
    if (existing) {
      handleQtyChange(catalogItem.id, 1);
      return;
    }
    onUpdateCart({
      ...cart,
      items: [...cart.items, { ...catalogItem, qty: 1 }],
    });
  };

  return (
    <aside className="flex flex-col gap-4 rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-4 shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-4 w-4 text-emerald-400" />
          <h2 className="text-sm font-semibold tracking-tight text-white">
            Checkout Cart Simulator
          </h2>
        </div>
        <button
          type="button"
          onClick={onResetDefaultCart}
          className="text-[11px] font-medium text-slate-400 underline-offset-4 transition hover:text-emerald-300 hover:underline"
        >
          Restore Demo Cart
        </button>
      </div>

      {/* Quick-Add Preset Catalog */}
      <div className="space-y-2">
        <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Quick-Add Catalog Items
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {CATALOG_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleQuickAdd(item)}
              className="group flex flex-col items-start rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 text-left transition hover:border-emerald-500/40 hover:bg-slate-800/80"
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className="truncate text-[11px] font-medium text-slate-200 group-hover:text-white">
                  {item.name}
                </span>
                <Plus className="h-3 w-3 shrink-0 text-slate-500 group-hover:text-emerald-400" />
              </div>
              <div className="mt-0.5 flex w-full items-center justify-between text-[10px]">
                <span className="text-slate-400">{item.category}</span>
                <span className="font-mono font-semibold text-slate-300">
                  ₹{item.price.toLocaleString("en-IN")}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Active Cart Items */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-slate-400">
          <span>Active Items ({cart.items.length})</span>
          <span className="font-mono text-slate-300">
            Subtotal ₹{subtotal.toLocaleString("en-IN")}
          </span>
        </div>

        {cart.items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/50 p-6 text-center text-xs text-slate-500">
            Your cart is empty. Add items from the catalog above to evaluate
            promotions.
          </div>
        ) : (
          <div className="max-h-[260px] space-y-2 overflow-y-auto pr-1">
            {cart.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-900/60 p-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-slate-100">
                    {item.name}
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <span
                      className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase ${CATEGORY_BADGE[item.category]}`}
                    >
                      {item.category}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">
                      ₹{item.price.toLocaleString("en-IN")} each
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="flex items-center rounded-lg border border-slate-700/80 bg-slate-950">
                    <button
                      type="button"
                      onClick={() => handleQtyChange(item.id, -1)}
                      className="p-1.5 text-slate-400 transition hover:text-white"
                      aria-label={`Decrease ${item.name} quantity`}
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="min-w-[24px] text-center font-mono text-xs font-semibold tabular-nums text-white">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleQtyChange(item.id, 1)}
                      className="p-1.5 text-slate-400 transition hover:text-white"
                      aria-label={`Increase ${item.name} quantity`}
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(item.id)}
                    className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-400"
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Payment Method Pills */}
      <div className="space-y-2 border-t border-slate-800/80 pt-3">
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
          <CreditCard className="h-3.5 w-3.5 text-cyan-400" />
          Payment Instrument
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {PAYMENT_METHODS.map((pm) => {
            const active = cart.paymentMethod === pm.id;
            return (
              <button
                key={pm.id}
                type="button"
                onClick={() => onUpdateCart({ ...cart, paymentMethod: pm.id })}
                className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition ${
                  active
                    ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.12)]"
                    : "border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700"
                }`}
              >
                <span className="text-xs font-semibold">{pm.label}</span>
                <span className="text-[10px] text-slate-400">{pm.hint}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* First-Time Customer Toggle */}
      <button
        type="button"
        onClick={() =>
          onUpdateCart({ ...cart, isFirstOrder: !cart.isFirstOrder })
        }
        className={`flex items-center justify-between rounded-xl border px-3 py-2.5 transition ${
          cart.isFirstOrder
            ? "border-violet-500/50 bg-violet-500/10 text-violet-200"
            : "border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700"
        }`}
      >
        <div className="flex items-center gap-2">
          <UserCheck
            className={`h-4 w-4 ${
              cart.isFirstOrder ? "text-violet-400" : "text-slate-500"
            }`}
          />
          <div className="text-left">
            <div className="text-xs font-semibold">First-Time Customer</div>
            <div className="text-[10px] text-slate-400">
              Unlocks new-user welcome offers (FIRST250)
            </div>
          </div>
        </div>
        <div
          className={`flex h-5 w-9 items-center rounded-full p-0.5 transition ${
            cart.isFirstOrder ? "bg-violet-500 justify-end" : "bg-slate-700 justify-start"
          }`}
        >
          <span className="h-4 w-4 rounded-full bg-white shadow-sm" />
        </div>
      </button>

      {/* Order Summary Breakdown */}
      <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Cart Subtotal</span>
          <span className="font-mono font-medium tabular-nums text-slate-200">
            ₹{subtotal.toLocaleString("en-IN")}
          </span>
        </div>

        {/* Applied Optimal Coupons */}
        <div className="space-y-1.5 border-y border-slate-800/80 py-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
            <Sparkles className="h-3.5 w-3.5" />
            Applied Optimal MWIS Stack ({optimalPromos.length})
          </div>
          {optimalPromos.length === 0 ? (
            <div className="text-xs text-slate-500">
              No eligible promotions applied.
            </div>
          ) : (
            optimalPromos.map((promo) => (
              <div
                key={promo.id}
                className="flex items-center justify-between text-xs"
              >
                <span className="inline-flex items-center gap-1.5 text-slate-200">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="font-mono font-semibold text-emerald-300">
                    {promo.code}
                  </span>
                </span>
                <span className="font-mono font-semibold tabular-nums text-emerald-400">
                  -₹{promo.computedSavings.toLocaleString("en-IN")}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1 text-emerald-300">
            <Tag className="h-3.5 w-3.5" />
            Total Discount
          </span>
          <span className="font-mono font-bold tabular-nums text-emerald-400">
            -₹{optimalSavings.toLocaleString("en-IN")}
          </span>
        </div>

        <div className="flex items-baseline justify-between border-t border-slate-800 pt-2">
          <span className="text-sm font-semibold text-white">
            Final Payable
          </span>
          <span className="font-mono text-xl font-bold tabular-nums text-white">
            ₹{finalPayable.toLocaleString("en-IN")}
          </span>
        </div>
      </div>
    </aside>
  );
}
