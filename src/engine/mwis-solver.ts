import type {
  BlockedPromoNode,
  ConflictEdge,
  EligiblePromoNode,
  SolverResult,
} from "./types";

/**
 * Step 2: Bitmask Conflict Graph + Greedy baseline + Branch-and-Bound MWIS solver.
 *
 * Models eligible promotions as weighted vertices in an undirected conflict graph,
 * using BigInt bitmask adjacency lists for O(1) conflict checking and suffix-sum
 * upper-bound pruning to find the Maximum Weight Independent Set (MWIS).
 */
export function solveMWIS(
  eligibleNodes: EligiblePromoNode[],
  allConflicts: ConflictEdge[]
): {
  solver: SolverResult;
  sortedNodes: EligiblePromoNode[];
  blockedByConflict: BlockedPromoNode[];
} {
  const startTime = performance.now();

  // Sort eligible nodes descending by computedSavings so Greedy and BnB find strong lower bounds early
  const nodes = [...eligibleNodes].sort((a, b) => {
    if (b.computedSavings !== a.computedSavings) {
      return b.computedSavings - a.computedSavings;
    }
    return a.id - b.id;
  });

  const n = nodes.length;
  const idToIndex = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    idToIndex.set(nodes[i].id, i);
  }

  // Build BigInt bitmask adjacency array for O(1) bitwise conflict checks
  const adjMask: bigint[] = Array.from({ length: n }, () => 0n);
  const conflictPairsInEligible: ConflictEdge[] = [];
  const seenEdges = new Set<string>();

  for (const edge of allConflicts) {
    const idxA = idToIndex.get(edge.promoAId);
    const idxB = idToIndex.get(edge.promoBId);
    if (idxA === undefined || idxB === undefined || idxA === idxB) {
      continue;
    }

    const minId = Math.min(edge.promoAId, edge.promoBId);
    const maxId = Math.max(edge.promoAId, edge.promoBId);
    const edgeKey = `${minId}-${maxId}`;
    if (seenEdges.has(edgeKey)) continue;
    seenEdges.add(edgeKey);

    adjMask[idxA] |= 1n << BigInt(idxB);
    adjMask[idxB] |= 1n << BigInt(idxA);
    conflictPairsInEligible.push({
      promoAId: minId,
      promoBId: maxId,
      reason: edge.reason,
    });
  }

  // Baseline Greedy Solver: pick highest-weight compatible promotions sequentially
  let greedyMask = 0n;
  let greedySavings = 0;
  const greedyPromos: EligiblePromoNode[] = [];

  for (let i = 0; i < n; i++) {
    if ((greedyMask & adjMask[i]) === 0n) {
      greedyMask |= 1n << BigInt(i);
      greedySavings += nodes[i].computedSavings;
      greedyPromos.push(nodes[i]);
    }
  }

  // Precompute suffix sums for upper-bound pruning:
  // suffixSum[i] = maximum remaining weight obtainable from indices [i .. n-1]
  const suffixSum: number[] = new Array(n + 1).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    suffixSum[i] = suffixSum[i + 1] + nodes[i].computedSavings;
  }

  // Initialize best solution with Greedy baseline as strong initial lower bound
  let bestWeight = greedySavings;
  let bestMask = greedyMask;
  let nodesExplored = 0;
  let prunedBranches = 0;

  function branchAndBound(
    idx: number,
    currentWeight: number,
    chosenMask: bigint
  ): void {
    nodesExplored++;

    if (idx === n) {
      if (currentWeight > bestWeight) {
        bestWeight = currentWeight;
        bestMask = chosenMask;
      }
      return;
    }

    // Upper-bound pruning: even if all remaining promos could be taken, can we beat bestWeight?
    if (currentWeight + suffixSum[idx] <= bestWeight) {
      prunedBranches++;
      return;
    }

    // Include branch: only valid if no conflict with already chosen promotions
    if ((chosenMask & adjMask[idx]) === 0n) {
      branchAndBound(
        idx + 1,
        currentWeight + nodes[idx].computedSavings,
        chosenMask | (1n << BigInt(idx))
      );
    }

    // Exclude branch
    branchAndBound(idx + 1, currentWeight, chosenMask);
  }

  if (n > 0) {
    branchAndBound(0, 0, 0n);
  }

  const optimalPromos: EligiblePromoNode[] = [];
  const optimalSet = new Set<number>();

  for (let i = 0; i < n; i++) {
    if ((bestMask & (1n << BigInt(i))) !== 0n) {
      optimalPromos.push(nodes[i]);
      optimalSet.add(nodes[i].id);
    }
  }

  // Identify eligible promos that were excluded because they conflict with the optimal stack
  const blockedByConflict: BlockedPromoNode[] = [];
  for (let i = 0; i < n; i++) {
    const node = nodes[i];
    if (optimalSet.has(node.id)) continue;

    const blockedBy: string[] = [];
    for (let j = 0; j < n; j++) {
      if (
        optimalSet.has(nodes[j].id) &&
        (adjMask[i] & (1n << BigInt(j))) !== 0n
      ) {
        blockedBy.push(nodes[j].code);
      }
    }

    blockedByConflict.push({
      ...node,
      blockedBy,
    });
  }

  const executionTimeMs = Number((performance.now() - startTime).toFixed(3));

  return {
    solver: {
      optimalPromos,
      optimalSavings: bestWeight,
      greedyPromos,
      greedySavings,
      extraSavingsOverGreedy: Math.max(0, bestWeight - greedySavings),
      nodesExplored,
      prunedBranches,
      executionTimeMs,
      conflictPairsInEligible,
    },
    sortedNodes: nodes,
    blockedByConflict,
  };
}
