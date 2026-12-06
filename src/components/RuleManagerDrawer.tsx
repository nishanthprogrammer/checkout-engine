"use client";

import React, { useState } from "react";
import {
  Link2,
  Plus,
  ShieldX,
  Trash2,
  X,
} from "lucide-react";
import type {
  ConflictEdge,
  DiscountType,
  PaymentMethod,
  ProductCategory,
  PromoRule,
} from "@/engine/types";

interface RuleManagerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  promos: PromoRule[];
  conflicts: ConflictEdge[];
  onCreatedPromo: () => Promise<void>;
  onToggleConflict: (
    promoAId: number,
    promoBId: number,
    currentlyConflicting: boolean,
    reason?: string
  ) => Promise<void>;
}

export function RuleManagerDrawer({
  isOpen,
  onClose,
  promos,
  conflicts,
  onCreatedPromo,
  onToggleConflict,
}: RuleManagerDrawerProps) {
  const [tab, setTab] = useState<"create" | "conflicts">("create");

  // Create promo form state
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<DiscountType>("FLAT");
  const [discountValue, setDiscountValue] = useState("200");
  const [maxCap, setMaxCap] = useState("");
  const [minCartValue, setMinCartValue] = useState("0");
  const [requiredCategory, setRequiredCategory] = useState<string>("");
  const [requiredPayment, setRequiredPayment] = useState<string>("");
  const [isFirstOrderOnly, setIsFirstOrderOnly] = useState(false);
  const [conflictWithIds, setConflictWithIds] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Add conflict edge form state
  const [edgePromoA, setEdgePromoA] = useState<string>("");
  const [edgePromoB, setEdgePromoB] = useState<string>("");
  const [edgeReason, setEdgeReason] = useState("Mutually exclusive promotion");
  const [edgeBusy, setEdgeBusy] = useState(false);

  if (!isOpen) return null;

  const promoById = new Map(promos.map((p) => [p.id, p]));

  const handleToggleConflictTarget = (id: number) => {
    setConflictWithIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/promos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          title: title.trim(),
          description: description.trim() || title.trim(),
          discountType,
          discountValue: Number(discountValue),
          maxCap:
            discountType === "PERCENT" && maxCap.trim()
              ? Number(maxCap)
              : null,
          minCartValue: Number(minCartValue || 0),
          requiredCategory: (requiredCategory || null) as ProductCategory | null,
          requiredPayment: (requiredPayment || null) as PaymentMethod | null,
          isFirstOrderOnly,
          isActive: true,
          conflictWithIds,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create promotion");
      }

      setCode("");
      setTitle("");
      setDescription("");
      setDiscountValue("200");
      setMaxCap("");
      setMinCartValue("0");
      setRequiredCategory("");
      setRequiredPayment("");
      setIsFirstOrderOnly(false);
      setConflictWithIds([]);

      await onCreatedPromo();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save rule");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddConflictEdge = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const idA = Number(edgePromoA);
    const idB = Number(edgePromoB);
    if (!idA || !idB || idA === idB) {
      setErrorMsg("Select two distinct promotions to link.");
      return;
    }

    setEdgeBusy(true);
    try {
      await onToggleConflict(idA, idB, false, edgeReason);
      setEdgePromoA("");
      setEdgePromoB("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to add conflict edge"
      );
    } finally {
      setEdgeBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-slate-800 bg-[#080d1a] shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-white">
              Promotion &amp; Conflict Manager
            </h2>
            <p className="text-xs text-slate-400">
              Changes persist to Neon PostgreSQL and re-solve the graph live.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="Close drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer Tabs */}
        <div className="flex gap-2 border-b border-slate-800 px-5 py-2.5">
          <button
            type="button"
            onClick={() => {
              setTab("create");
              setErrorMsg(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              tab === "create"
                ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/40"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            New Promo Rule
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("conflicts");
              setErrorMsg(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              tab === "conflicts"
                ? "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/40"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <ShieldX className="h-3.5 w-3.5" />
            Conflict Edges ({conflicts.length})
          </button>
        </div>

        {errorMsg && (
          <div className="mx-5 mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === "create" ? (
            <form onSubmit={handleCreatePromo} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Promo Code *
                  </label>
                  <input
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="e.g. DIWALI250"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Discount Type *
                  </label>
                  <select
                    value={discountType}
                    onChange={(e) =>
                      setDiscountType(e.target.value as DiscountType)
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="FLAT">FLAT (₹ Off)</option>
                    <option value="PERCENT">PERCENT (% Off)</option>
                    <option value="BOGO">BOGO (Buy 1 Get 1)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Title *
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Diwali Special ₹250 Off"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Description
                </label>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional user-facing rule details"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    {discountType === "PERCENT" ? "Percent (%)" : "Value (₹)"} *
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Max Cap (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    disabled={discountType !== "PERCENT"}
                    value={maxCap}
                    onChange={(e) => setMaxCap(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-white disabled:opacity-40 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Min Cart (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={minCartValue}
                    onChange={(e) => setMinCartValue(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Required Category
                  </label>
                  <select
                    value={requiredCategory}
                    onChange={(e) => setRequiredCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="">Any Category</option>
                    <option value="ELECTRONICS">ELECTRONICS</option>
                    <option value="GROCERY">GROCERY</option>
                    <option value="SNACKS">SNACKS</option>
                    <option value="FASHION">FASHION</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Required Payment
                  </label>
                  <select
                    value={requiredPayment}
                    onChange={(e) => setRequiredPayment(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="">Any Payment Method</option>
                    <option value="HDFC_CARD">HDFC_CARD</option>
                    <option value="ICICI_CARD">ICICI_CARD</option>
                    <option value="UPI">UPI</option>
                    <option value="COD">COD</option>
                  </select>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={isFirstOrderOnly}
                  onChange={(e) => setIsFirstOrderOnly(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-800 text-emerald-500"
                />
                First-time order only
              </label>

              <div>
                <div className="mb-1.5 text-xs font-medium text-slate-300">
                  Conflicts With Existing Promos
                </div>
                <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
                  {promos.map((p) => {
                    const checked = conflictWithIds.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleToggleConflictTarget(p.id)}
                        className={`rounded-md border px-2 py-1 font-mono text-[11px] transition ${
                          checked
                            ? "border-rose-500/60 bg-rose-500/20 text-rose-200"
                            : "border-slate-700 bg-slate-900 text-slate-400 hover:text-white"
                        }`}
                      >
                        {p.code}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
              >
                {submitting ? "Saving to Neon PostgreSQL..." : "Create Promotion Rule"}
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              {/* Add New Conflict Edge */}
              <form
                onSubmit={handleAddConflictEdge}
                className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/50 p-3.5"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Link2 className="h-3.5 w-3.5 text-rose-400" />
                  Add Mutual-Exclusion Edge
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={edgePromoA}
                    onChange={(e) => setEdgePromoA(e.target.value)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 font-mono text-xs text-white"
                  >
                    <option value="">Select Promo A</option>
                    {promos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code}
                      </option>
                    ))}
                  </select>
                  <select
                    value={edgePromoB}
                    onChange={(e) => setEdgePromoB(e.target.value)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 font-mono text-xs text-white"
                  >
                    <option value="">Select Promo B</option>
                    {promos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  value={edgeReason}
                  onChange={(e) => setEdgeReason(e.target.value)}
                  placeholder="Conflict reason"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={edgeBusy}
                  className="w-full rounded-lg bg-rose-500/90 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
                >
                  {edgeBusy ? "Adding Edge..." : "Add Conflict Edge"}
                </button>
              </form>

              {/* Existing Conflict Edges List */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Active Conflict Constraints ({conflicts.length})
                </div>
                {conflicts.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
                    No conflict edges defined. All promotions can stack freely!
                  </div>
                ) : (
                  conflicts.map((edge) => {
                    const promoA = promoById.get(edge.promoAId);
                    const promoB = promoById.get(edge.promoBId);
                    return (
                      <div
                        key={`${edge.promoAId}-${edge.promoBId}`}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-rose-300">
                            <span>{promoA?.code ?? `#${edge.promoAId}`}</span>
                            <span className="text-slate-500">↔</span>
                            <span>{promoB?.code ?? `#${edge.promoBId}`}</span>
                          </div>
                          <div className="mt-0.5 truncate text-[11px] text-slate-400">
                            {edge.reason}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onToggleConflict(edge.promoAId, edge.promoBId, true)
                          }
                          className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
                          title="Remove conflict edge"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
