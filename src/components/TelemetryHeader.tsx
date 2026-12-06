"use client";

import React from "react";
import {
  Activity,
  Cpu,
  GitBranch,
  Plus,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { SolverResult } from "@/engine/types";

interface TelemetryHeaderProps {
  solver: SolverResult | null;
  isOptimizing: boolean;
  isSeeding: boolean;
  onResetSeed: () => void;
  onOpenRuleManager: () => void;
}

export function TelemetryHeader({
  solver,
  isOptimizing,
  isSeeding,
  onResetSeed,
  onOpenRuleManager,
}: TelemetryHeaderProps) {
  const optimalSavings = solver?.optimalSavings ?? 0;
  const greedySavings = solver?.greedySavings ?? 0;
  const extraSaved = solver?.extraSavingsOverGreedy ?? 0;
  const executionTimeMs = solver?.executionTimeMs ?? 0;
  const prunedBranches = solver?.prunedBranches ?? 0;
  const nodesExplored = solver?.nodesExplored ?? 0;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070b16]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center lg:justify-between lg:px-6">
        {/* Brand & Engine Status */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.15)]">
              <GitBranch className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-white sm:text-lg">
                  PromoGraph
                </h1>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                  MWIS Engine
                </span>
                {isOptimizing && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-300">
                    <Activity className="h-3 w-3 animate-pulse" />
                    Solving
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Checkout Promotion &amp; Dynamic Discount Conflict Resolver
              </p>
            </div>
          </div>

          {/* Mobile Actions */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={onResetSeed}
              disabled={isSeeding}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800 disabled:opacity-50"
            >
              <RotateCcw
                className={`h-3.5 w-3.5 ${isSeeding ? "animate-spin" : ""}`}
              />
              Seed
            </button>
            <button
              type="button"
              onClick={onOpenRuleManager}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              <Plus className="h-3.5 w-3.5" />
              Rules
            </button>
          </div>
        </div>

        {/* Live Telemetry Metrics */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:flex lg:items-center lg:gap-3">
          {/* Optimal vs Greedy */}
          <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/75 px-3.5 py-2">
            <div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                Optimal (MWIS)
              </div>
              <div className="font-mono text-lg font-bold tabular-nums text-emerald-400">
                ₹{optimalSavings.toLocaleString("en-IN")}
              </div>
            </div>
            <div className="h-7 w-px bg-slate-800" />
            <div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Greedy
              </div>
              <div className="font-mono text-sm font-semibold tabular-nums text-slate-300">
                ₹{greedySavings.toLocaleString("en-IN")}
              </div>
            </div>
          </div>

          {/* Extra Saved Badge */}
          <div
            className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 ${
              extraSaved > 0
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300 shadow-[0_0_24px_rgba(16,185,129,0.12)]"
                : "border-slate-800 bg-slate-900/75 text-slate-300"
            }`}
          >
            {extraSaved > 0 ? (
              <TrendingUp className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <Sparkles className="h-4 w-4 shrink-0 text-slate-400" />
            )}
            <div>
              <div className="text-[10px] font-medium uppercase tracking-wider opacity-80">
                MWIS Advantage
              </div>
              <div className="font-mono text-xs font-bold tabular-nums sm:text-sm">
                {extraSaved > 0
                  ? `+₹${extraSaved.toLocaleString("en-IN")} Extra Saved over Greedy`
                  : "Matches Greedy Baseline"}
              </div>
            </div>
          </div>

          {/* Solver Latency */}
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-900/75 px-3.5 py-2">
            <Cpu className="h-4 w-4 shrink-0 text-cyan-400" />
            <div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                Solver Latency
              </div>
              <div className="font-mono text-sm font-semibold tabular-nums text-cyan-300">
                {executionTimeMs.toFixed(2)} ms
              </div>
            </div>
          </div>

          {/* Branch and Bound Efficiency */}
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-900/75 px-3.5 py-2">
            <Activity className="h-4 w-4 shrink-0 text-violet-400" />
            <div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                BnB Pruning
              </div>
              <div className="font-mono text-xs font-semibold tabular-nums text-slate-200">
                <span className="text-violet-300">{prunedBranches}</span> pruned /{" "}
                <span className="text-slate-300">{nodesExplored}</span> states
              </div>
            </div>
          </div>
        </div>

        {/* Desktop Action Buttons */}
        <div className="hidden items-center gap-2 lg:flex">
          <button
            type="button"
            onClick={onResetSeed}
            disabled={isSeeding}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800 disabled:opacity-50"
          >
            <RotateCcw
              className={`h-3.5 w-3.5 text-slate-400 ${isSeeding ? "animate-spin" : ""}`}
            />
            {isSeeding ? "Seeding..." : "Reset & Seed Demo Data"}
          </button>
          <button
            type="button"
            onClick={onOpenRuleManager}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-400"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Promo / Conflict
          </button>
        </div>
      </div>
    </header>
  );
}
