"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { DEFAULT_CART_ITEMS } from "@/engine/catalog";
import type {
  CartContext,
  ConflictEdge,
  OptimizeResponse,
  PromoRule,
} from "@/engine/types";
import { TelemetryHeader } from "@/components/TelemetryHeader";
import { CartPanel } from "@/components/CartPanel";
import { ConflictGraphView } from "@/components/ConflictGraphView";
import { RuleManagerDrawer } from "@/components/RuleManagerDrawer";

const INITIAL_CART: CartContext = {
  items: DEFAULT_CART_ITEMS,
  paymentMethod: "HDFC_CARD",
  isFirstOrder: false,
};

export default function PromoGraphWorkbenchPage() {
  const [cart, setCart] = useState<CartContext>(INITIAL_CART);
  const [result, setResult] = useState<OptimizeResponse | null>(null);
  const [promos, setPromos] = useState<PromoRule[]>([]);
  const [conflicts, setConflicts] = useState<ConflictEdge[]>([]);
  const [isOptimizing, setIsOptimizing] = useState(true);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const fetchPromosAndConflicts = useCallback(async () => {
    const res = await fetch("/api/promos", { cache: "no-store" });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to load promotion rules");
    }
    setPromos(data.promos ?? []);
    setConflicts(data.conflicts ?? []);
  }, []);

  const runOptimize = useCallback(async (targetCart: CartContext) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsOptimizing(true);

    try {
      const res = await fetch("/api/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(targetCart),
        signal: controller.signal,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to optimize cart promotions");
      }
      setResult(data as OptimizeResponse);
      setErrorMessage(null);
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to connect to solver API"
      );
    } finally {
      if (!controller.signal.aborted) {
        setIsOptimizing(false);
      }
    }
  }, []);

  // Initial load: fetch promos/conflicts and solve default cart
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await fetchPromosAndConflicts();
        if (active) {
          await runOptimize(INITIAL_CART);
        }
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to initialize PromoGraph"
        );
        setIsOptimizing(false);
      }
    })();

    return () => {
      active = false;
      abortRef.current?.abort();
    };
  }, [fetchPromosAndConflicts, runOptimize]);

  // Debounced optimization whenever cart state changes after initial mount
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      void runOptimize(cart);
    }, 90);
    return () => clearTimeout(timer);
  }, [cart, runOptimize]);

  const handleResetSeed = async () => {
    setIsSeeding(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to reset demo dataset");
      }
      setCart(INITIAL_CART);
      await fetchPromosAndConflicts();
      await runOptimize(INITIAL_CART);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to reset demo data"
      );
    } finally {
      setIsSeeding(false);
    }
  };

  const handleToggleConflict = async (
    promoAId: number,
    promoBId: number,
    currentlyConflicting: boolean,
    reason?: string
  ) => {
    setErrorMessage(null);
    const res = await fetch("/api/conflicts", {
      method: currentlyConflicting ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        promoAId,
        promoBId,
        reason: reason || "Mutually exclusive promotion rule",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      const msg = data.error || "Failed to update conflict edge";
      setErrorMessage(msg);
      throw new Error(msg);
    }
    await fetchPromosAndConflicts();
    await runOptimize(cart);
  };

  const handleCreatedPromo = async () => {
    await fetchPromosAndConflicts();
    await runOptimize(cart);
  };

  // Compute live subtotal optimistically even before API returns
  const optimisticSubtotal = cart.items.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );
  const optimalSavings = result?.solver.optimalSavings ?? 0;
  const finalPayable = Math.max(0, optimisticSubtotal - optimalSavings);

  return (
    <div className="flex min-h-screen flex-col">
      <TelemetryHeader
        solver={result?.solver ?? null}
        isOptimizing={isOptimizing}
        isSeeding={isSeeding}
        onResetSeed={handleResetSeed}
        onOpenRuleManager={() => setIsDrawerOpen(true)}
      />

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-5 lg:px-6">
        {errorMessage && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              <div>
                <span className="font-semibold">Database / Solver Notice: </span>
                <span>{errorMessage}</span>
                {errorMessage.toLowerCase().includes("database_url") && (
                  <span className="ml-1 text-rose-300/90">
                    Set <code className="font-mono">DATABASE_URL</code> in{" "}
                    <code className="font-mono">.env.local</code> and run{" "}
                    <code className="font-mono">npx drizzle-kit push</code>.
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void runOptimize(cart)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/40 bg-rose-500/20 px-2.5 py-1 font-medium text-rose-100 hover:bg-rose-500/30"
            >
              <RefreshCw className="h-3 w-3" />
              Retry
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Panel: Interactive Checkout Cart */}
          <div className="lg:col-span-4">
            <CartPanel
              cart={cart}
              subtotal={optimisticSubtotal}
              optimalPromos={result?.solver.optimalPromos ?? []}
              optimalSavings={optimalSavings}
              finalPayable={finalPayable}
              onUpdateCart={setCart}
              onResetDefaultCart={() => setCart(INITIAL_CART)}
            />
          </div>

          {/* Center & Right Panel: Conflict Graph + Breakdown */}
          <div className="lg:col-span-8">
            <ConflictGraphView
              eligibleNodes={result?.eligibleNodes ?? []}
              ineligibleNodes={result?.ineligibleNodes ?? []}
              blockedByConflict={result?.blockedByConflict ?? []}
              solver={result?.solver ?? null}
              allConflicts={conflicts}
              onToggleConflict={handleToggleConflict}
            />
          </div>
        </div>
      </main>

      <RuleManagerDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        promos={promos}
        conflicts={conflicts}
        onCreatedPromo={handleCreatedPromo}
        onToggleConflict={handleToggleConflict}
      />
    </div>
  );
}
