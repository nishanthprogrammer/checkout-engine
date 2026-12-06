"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  GitFork,
  Link2,
  Link2Off,
  Network,
  Scale,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import type {
  BlockedPromoNode,
  ConflictEdge,
  EligiblePromoNode,
  IneligiblePromoNode,
  SolverResult,
} from "@/engine/types";

interface ConflictGraphViewProps {
  eligibleNodes: EligiblePromoNode[];
  ineligibleNodes: IneligiblePromoNode[];
  blockedByConflict: BlockedPromoNode[];
  solver: SolverResult | null;
  allConflicts: ConflictEdge[];
  onToggleConflict: (
    promoAId: number,
    promoBId: number,
    currentlyConflicting: boolean
  ) => Promise<void>;
}

type BreakdownTab = "optimal" | "blocked" | "greedy" | "ineligible";

const SVG_W = 720;
const SVG_H = 400;
const CENTER_X = SVG_W / 2;
const CENTER_Y = SVG_H / 2;

export function ConflictGraphView({
  eligibleNodes,
  ineligibleNodes,
  blockedByConflict,
  solver,
  allConflicts,
  onToggleConflict,
}: ConflictGraphViewProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<BreakdownTab>("optimal");
  const [togglingPair, setTogglingPair] = useState<string | null>(null);

  const optimalIds = useMemo(
    () => new Set((solver?.optimalPromos ?? []).map((p) => p.id)),
    [solver]
  );

  const greedyIds = useMemo(
    () => new Set((solver?.greedyPromos ?? []).map((p) => p.id)),
    [solver]
  );

  const activeNodeId = hoveredNodeId ?? selectedNodeId;

  const conflictPairSet = useMemo(() => {
    const set = new Set<string>();
    for (const edge of allConflicts) {
      const a = Math.min(edge.promoAId, edge.promoBId);
      const b = Math.max(edge.promoAId, edge.promoBId);
      set.add(`${a}-${b}`);
    }
    return set;
  }, [allConflicts]);

  const hasConflict = (idA: number, idB: number) => {
    const a = Math.min(idA, idB);
    const b = Math.max(idA, idB);
    return conflictPairSet.has(`${a}-${b}`);
  };

  // Circular layout coordinates inside 720x400 SVG viewBox
  const nodePositions = useMemo(() => {
    const n = eligibleNodes.length;
    const map = new Map<number, { x: number; y: number }>();
    if (n === 0) return map;
    if (n === 1) {
      map.set(eligibleNodes[0].id, { x: CENTER_X, y: CENTER_Y });
      return map;
    }

    const rx = n <= 4 ? 190 : 245;
    const ry = n <= 4 ? 120 : 142;

    eligibleNodes.forEach((node, idx) => {
      const angle = (2 * Math.PI * idx) / n - Math.PI / 2;
      map.set(node.id, {
        x: CENTER_X + rx * Math.cos(angle),
        y: CENTER_Y + ry * Math.sin(angle),
      });
    });

    return map;
  }, [eligibleNodes]);

  const selectedNode = useMemo(
    () => eligibleNodes.find((n) => n.id === selectedNodeId) ?? null,
    [eligibleNodes, selectedNodeId]
  );

  const handleToggleEdge = async (promoAId: number, promoBId: number) => {
    const a = Math.min(promoAId, promoBId);
    const b = Math.max(promoAId, promoBId);
    const key = `${a}-${b}`;
    setTogglingPair(key);
    try {
      await onToggleConflict(a, b, conflictPairSet.has(key));
    } finally {
      setTogglingPair(null);
    }
  };

  const visibleConflicts = solver?.conflictPairsInEligible ?? [];

  return (
    <section className="flex flex-col gap-4">
      {/* Interactive SVG Conflict Graph Card */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-4 shadow-xl">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Network className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-semibold tracking-tight text-white">
                Eligible Promotion Conflict Graph
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Vertices = eligible promos weighted by exact ₹ savings. Dashed
              edges = mutual exclusions. Click any node to inspect or toggle
              conflicts live.
            </p>
          </div>

          {/* Graph Legend */}
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />
              MWIS Optimal
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400/90" />
              Conflict-Blocked
            </span>
            <span className="inline-flex items-center gap-1.5 text-rose-300">
              <span className="w-4 border-t-2 border-dashed border-rose-400/80" />
              Exclusion Edge
            </span>
          </div>
        </div>

        {/* SVG Graph Canvas */}
        <div className="relative overflow-hidden rounded-xl border border-slate-800/80 bg-[#060a14]">
          {eligibleNodes.length === 0 ? (
            <div className="flex h-[320px] flex-col items-center justify-center gap-2 text-center text-sm text-slate-500">
              <AlertTriangle className="h-6 w-6 text-amber-400/70" />
              <p>No promotions are eligible for the current cart configuration.</p>
              <p className="text-xs text-slate-600">
                Add items or change payment method to construct the conflict
                graph.
              </p>
            </div>
          ) : (
            <svg
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              className="h-[340px] w-full select-none sm:h-[380px]"
            >
              <defs>
                <pattern
                  id="pg-grid"
                  width="24"
                  height="24"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 24 0 L 0 0 0 24"
                    fill="none"
                    stroke="rgba(30,41,59,0.45)"
                    strokeWidth="1"
                  />
                </pattern>
                <filter id="emerald-glow" x="-30%" y="-30%" width="160%" height="160%">
                  <feDropShadow
                    dx="0"
                    dy="0"
                    stdDeviation="4"
                    floodColor="#10b981"
                    floodOpacity="0.45"
                  />
                </filter>
              </defs>

              <rect width={SVG_W} height={SVG_H} fill="url(#pg-grid)" />

              {/* Conflict Edges */}
              {visibleConflicts.map((edge) => {
                const posA = nodePositions.get(edge.promoAId);
                const posB = nodePositions.get(edge.promoBId);
                if (!posA || !posB) return null;

                const isHighlighted =
                  activeNodeId !== null &&
                  (edge.promoAId === activeNodeId ||
                    edge.promoBId === activeNodeId);

                const isDimmed = activeNodeId !== null && !isHighlighted;

                return (
                  <g
                    key={`${edge.promoAId}-${edge.promoBId}`}
                    className="cursor-pointer"
                    onClick={() =>
                      handleToggleEdge(edge.promoAId, edge.promoBId)
                    }
                  >
                    {/* Wide invisible hit target for easy edge clicking */}
                    <line
                      x1={posA.x}
                      y1={posA.y}
                      x2={posB.x}
                      y2={posB.y}
                      stroke="transparent"
                      strokeWidth="14"
                    />
                    <line
                      x1={posA.x}
                      y1={posA.y}
                      x2={posB.x}
                      y2={posB.y}
                      stroke={isHighlighted ? "#fb7185" : "#f43f5e"}
                      strokeOpacity={isDimmed ? 0.16 : isHighlighted ? 0.95 : 0.48}
                      strokeWidth={isHighlighted ? 2.6 : 1.7}
                      strokeDasharray="6 5"
                    />
                    <title>
                      {`${edge.reason} (Click edge to remove conflict)`}
                    </title>
                  </g>
                );
              })}

              {/* Promo Vertices */}
              {eligibleNodes.map((node) => {
                const pos = nodePositions.get(node.id);
                if (!pos) return null;

                const isOptimal = optimalIds.has(node.id);
                const isSelected = selectedNodeId === node.id;
                const isNeighborOfActive =
                  activeNodeId !== null &&
                  activeNodeId !== node.id &&
                  hasConflict(activeNodeId, node.id);

                const isDimmed =
                  activeNodeId !== null &&
                  activeNodeId !== node.id &&
                  !isNeighborOfActive;

                const cardW = 128;
                const cardH = 54;

                return (
                  <g
                    key={node.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onClick={() =>
                      setSelectedNodeId((prev) =>
                        prev === node.id ? null : node.id
                      )
                    }
                    onMouseEnter={() => setHoveredNodeId(node.id)}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    className="cursor-pointer transition-opacity duration-150"
                    style={{ opacity: isDimmed ? 0.35 : 1 }}
                    filter={isOptimal ? "url(#emerald-glow)" : undefined}
                  >
                    <rect
                      x={-cardW / 2}
                      y={-cardH / 2}
                      width={cardW}
                      height={cardH}
                      rx={12}
                      fill={
                        isOptimal
                          ? "#062c22"
                          : isNeighborOfActive
                            ? "#2c0f1b"
                            : "#17141f"
                      }
                      stroke={
                        isSelected
                          ? "#38bdf8"
                          : isNeighborOfActive
                            ? "#fb7185"
                            : isOptimal
                              ? "#10b981"
                              : "#f59e0b"
                      }
                      strokeWidth={isSelected || isNeighborOfActive ? 2.4 : 1.6}
                    />

                    {/* Status indicator dot */}
                    <circle
                      cx={-cardW / 2 + 12}
                      cy={-11}
                      r={4}
                      fill={isOptimal ? "#34d399" : "#fbbf24"}
                    />

                    {/* Promo Code */}
                    <text
                      x={-cardW / 2 + 22}
                      y={-7}
                      fill={isOptimal ? "#ecfdf5" : "#fef3c7"}
                      fontSize="11"
                      fontWeight="700"
                      fontFamily="var(--font-geist-mono), monospace"
                    >
                      {node.code.length > 11
                        ? `${node.code.slice(0, 10)}…`
                        : node.code}
                    </text>

                    {/* Weight (Computed ₹ Savings) */}
                    <text
                      x={0}
                      y={14}
                      textAnchor="middle"
                      fill={isOptimal ? "#6ee7b7" : "#fcd34d"}
                      fontSize="14"
                      fontWeight="700"
                      fontFamily="var(--font-geist-mono), monospace"
                    >
                      ₹{node.computedSavings.toLocaleString("en-IN")}
                    </text>

                    {/* Greedy marker badge if Greedy picked this node */}
                    {greedyIds.has(node.id) && (
                      <g transform={`translate(${cardW / 2 - 14}, ${-cardH / 2 + 11})`}>
                        <rect
                          x={-11}
                          y={-7}
                          width={22}
                          height={13}
                          rx={4}
                          fill="#1e293b"
                          stroke="#64748b"
                          strokeWidth="0.8"
                        />
                        <text
                          x={0}
                          y={2.5}
                          textAnchor="middle"
                          fill="#cbd5e1"
                          fontSize="8"
                          fontWeight="700"
                          fontFamily="var(--font-geist-mono), monospace"
                        >
                          GRD
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          )}
        </div>

        {/* Interactive Node Conflict Editor Bar */}
        {selectedNode ? (
          <div className="mt-3 rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-cyan-500/20 px-2 py-0.5 font-mono text-xs font-bold text-cyan-300">
                  {selectedNode.code}
                </span>
                <span className="text-xs font-medium text-slate-200">
                  {selectedNode.title} (Weight: ₹
                  {selectedNode.computedSavings.toLocaleString("en-IN")})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNodeId(null)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Clear selection
              </button>
            </div>
            <div className="mt-2.5 text-[11px] text-slate-400">
              Click any promotion pill below to add or remove a mutual-exclusion
              edge with{" "}
              <span className="font-mono font-semibold text-cyan-300">
                {selectedNode.code}
              </span>
              :
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {eligibleNodes
                .filter((other) => other.id !== selectedNode.id)
                .map((other) => {
                  const conflicting = hasConflict(selectedNode.id, other.id);
                  const pairKey = `${Math.min(selectedNode.id, other.id)}-${Math.max(selectedNode.id, other.id)}`;
                  const busy = togglingPair === pairKey;

                  return (
                    <button
                      key={other.id}
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleToggleEdge(selectedNode.id, other.id)
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-medium transition disabled:opacity-50 ${
                        conflicting
                          ? "border-rose-500/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25"
                          : "border-slate-700 bg-slate-900/80 text-slate-300 hover:border-emerald-500/40 hover:text-emerald-200"
                      }`}
                    >
                      {conflicting ? (
                        <Link2Off className="h-3 w-3 text-rose-400" />
                      ) : (
                        <Link2 className="h-3 w-3 text-slate-400" />
                      )}
                      {other.code}
                      <span className="text-[10px] opacity-75">
                        {conflicting ? "(Conflict)" : "(Stackable)"}
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>
        ) : (
          <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
            <span>
              Tip: Click a node to edit its conflict edges, or click any dashed
              red edge to remove that exclusion.
            </span>
            <span className="font-mono text-slate-400">
              {eligibleNodes.length} vertices · {visibleConflicts.length} edges
            </span>
          </div>
        )}
      </div>

      {/* Detailed Coupon Breakdown Tabs */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-4 shadow-xl">
        <div className="flex flex-wrap gap-1.5 border-b border-slate-800 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab("optimal")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === "optimal"
                ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/40"
                : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Optimal Stack (Selected)
            <span className="rounded-full bg-slate-800 px-1.5 py-0.5 font-mono text-[10px]">
              {solver?.optimalPromos.length ?? 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("blocked")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === "blocked"
                ? "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/40"
                : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Blocked by Conflict
            <span className="rounded-full bg-slate-800 px-1.5 py-0.5 font-mono text-[10px]">
              {blockedByConflict.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("greedy")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === "greedy"
                ? "bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/40"
                : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
            }`}
          >
            <Scale className="h-3.5 w-3.5" />
            Greedy Comparison
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("ineligible")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === "ineligible"
                ? "bg-slate-700/50 text-slate-200 ring-1 ring-slate-600"
                : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
            }`}
          >
            <Ban className="h-3.5 w-3.5" />
            Ineligible Rules
            <span className="rounded-full bg-slate-800 px-1.5 py-0.5 font-mono text-[10px]">
              {ineligibleNodes.length}
            </span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="mt-3">
          {activeTab === "optimal" && (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {(solver?.optimalPromos ?? []).length === 0 ? (
                <div className="col-span-full py-6 text-center text-xs text-slate-500">
                  No optimal promotions available for this cart.
                </div>
              ) : (
                solver?.optimalPromos.map((promo) => (
                  <div
                    key={promo.id}
                    className="flex flex-col justify-between rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-emerald-300">
                            {promo.code}
                          </span>
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                            {promo.discountType}
                          </span>
                        </div>
                        <div className="mt-1 text-xs font-medium text-white">
                          {promo.title}
                        </div>
                      </div>
                      <span className="font-mono text-sm font-bold tabular-nums text-emerald-400">
                        -₹{promo.computedSavings.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <p className="mt-2 text-[11px] text-slate-400">
                      {promo.description}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "blocked" && (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {blockedByConflict.length === 0 ? (
                <div className="col-span-full py-6 text-center text-xs text-slate-500">
                  All eligible promotions were compatible and stacked!
                </div>
              ) : (
                blockedByConflict.map((promo) => (
                  <div
                    key={promo.id}
                    className="flex flex-col justify-between rounded-xl border border-amber-500/30 bg-amber-950/15 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-amber-300">
                          {promo.code}
                        </span>
                        <div className="mt-1 text-xs font-medium text-slate-200">
                          {promo.title}
                        </div>
                      </div>
                      <span className="font-mono text-xs font-semibold tabular-nums text-amber-300/80 line-through">
                        ₹{promo.computedSavings.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-rose-300">
                      <GitFork className="h-3.5 w-3.5 shrink-0" />
                      {promo.blockedBy.length > 0 ? (
                        <span>
                          Blocked by higher-value stack:{" "}
                          <strong className="font-mono">
                            {promo.blockedBy.join(", ")}
                          </strong>
                        </span>
                      ) : (
                        <span>Excluded in optimal independent set</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "greedy" && (
            <div className="grid gap-3 md:grid-cols-2">
              {/* MWIS Optimal Column */}
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/15 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    MWIS Optimal (Branch &amp; Bound)
                  </span>
                  <span className="font-mono text-base font-bold text-emerald-400">
                    ₹{(solver?.optimalSavings ?? 0).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="mt-2.5 space-y-1.5">
                  {(solver?.optimalPromos ?? []).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-lg bg-slate-950/60 px-2.5 py-1.5 text-xs"
                    >
                      <span className="font-mono font-semibold text-emerald-200">
                        {p.code}
                      </span>
                      <span className="font-mono text-emerald-400">
                        ₹{p.computedSavings.toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Greedy Baseline Column */}
              <div className="rounded-xl border border-slate-700/80 bg-slate-900/50 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Greedy Heuristic (Highest First)
                  </span>
                  <span className="font-mono text-base font-bold text-slate-200">
                    ₹{(solver?.greedySavings ?? 0).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="mt-2.5 space-y-1.5">
                  {(solver?.greedyPromos ?? []).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-lg bg-slate-950/60 px-2.5 py-1.5 text-xs"
                    >
                      <span className="font-mono font-semibold text-slate-300">
                        {p.code}
                      </span>
                      <span className="font-mono text-slate-300">
                        ₹{p.computedSavings.toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
                {(solver?.extraSavingsOverGreedy ?? 0) > 0 && (
                  <p className="mt-2.5 text-[11px] text-amber-300/90">
                    Greedy locked in a high-weight single rule early, blocking
                    compatible rules worth{" "}
                    <strong className="font-mono">
                      +₹
                      {solver?.extraSavingsOverGreedy.toLocaleString("en-IN")}
                    </strong>{" "}
                    more in total.
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === "ineligible" && (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {ineligibleNodes.length === 0 ? (
                <div className="col-span-full py-6 text-center text-xs text-slate-500">
                  Every rule in the database is eligible for this cart!
                </div>
              ) : (
                ineligibleNodes.map((promo) => (
                  <div
                    key={promo.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/40 p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-slate-300">
                        {promo.code}
                      </span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                        {promo.discountType}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-400">
                      {promo.title}
                    </div>
                    <div className="mt-2 rounded-md border border-slate-800 bg-slate-950/80 px-2 py-1 text-[11px] text-slate-300">
                      {promo.reason}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
