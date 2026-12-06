# PromoGraph — Checkout Promotion & Dynamic Discount Conflict Resolver

PromoGraph is a full-stack Next.js (App Router), TypeScript, Tailwind CSS, Drizzle ORM, and Neon PostgreSQL application that solves the multi-promotion stacking problem in e-commerce checkouts using **Maximum Weight Independent Set (MWIS)** optimization over an undirected conflict graph.

---

## Why Greedy & Brute Force Fail

Modern checkout engines evaluate 15–30 promotional rules simultaneously (flat discounts, percentage caps, BOGO deals, bank card offers, category coupons, and first-order rewards) with pairwise mutual-exclusion constraints:

- **Greedy heuristics fail** when a high-value single coupon (e.g., `MEGA400` saving ₹400) blocks multiple smaller compatible promotions (e.g., `HDFC15` ₹300 + `ELEC12` ₹204 + `BOGO_SNACKS` ₹180 + `GROCERY20` ₹150 = **₹834**).
- **Naive brute force fails** at scale because checking all $2^N$ subsets and scanning conflict lists for each subset scales poorly.

---

## Conflict Graph Formulation & Complexity

1. **Eligibility & Weight Evaluation (`src/engine/evaluator.ts`)**
   - Filters active promotions by `minCartValue`, `requiredPayment`, `isFirstOrderOnly`, and `requiredCategory`.
   - Computes exact rupee savings (`FLAT`, capped `PERCENT`, and `BOGO`) to assign each eligible promotion a positive vertex weight $w_i$.
2. **Bitmask Conflict Graph (`src/engine/mwis-solver.ts`)**
   - Eligible promotions form vertices $V$ ($|V| = N$), sorted descending by weight $w_i$.
   - Mutual-exclusion rules from `promo_conflicts` form undirected edges $E$, encoded into a `BigInt` adjacency bitmask array `adjMask[i]`.
   - Compatibility check for candidate vertex $i$ against chosen set `chosenMask` runs in **$O(1)$** bitwise time:
     ```ts
     (chosenMask & adjMask[i]) === 0n
     ```
3. **Branch-and-Bound MWIS Solver**
   - Initializes the lower bound `bestWeight` from a fast $O(N)$ Greedy pass over the weight-sorted vertices.
   - Precomputes suffix sums `suffixSum[i]` representing the maximum possible remaining weight from index $i$ to $N-1$.
   - Prunes any search branch immediately whenever:
     $$\text{currentWeight} + \text{suffixSum}[i] \le \text{bestWeight}$$
   - **Time Complexity:** $O(2^N)$ worst-case on an edgeless graph with zero pruning, reduced dramatically in practice by descending weight ordering, Greedy lower-bound seeding, suffix-sum upper-bound pruning, and $O(1)$ `BigInt` bitmask checks.
   - **Space Complexity:** $O(N)$ recursion depth, `adjMask`, and `suffixSum` arrays.

---

## Architecture & Project Structure

```text
src/
├── db/
│   ├── index.ts                # Neon HTTP Drizzle client
│   ├── schema.ts               # promotions & promo_conflicts tables
│   └── seed-data.ts            # Indian checkout promo dataset & conflict edges
├── engine/
│   ├── types.ts                # Shared TypeScript interfaces
│   ├── evaluator.ts            # Cart eligibility & exact ₹ savings evaluator
│   └── mwis-solver.ts          # BigInt bitmask graph + Greedy + BnB MWIS solver
├── app/
│   ├── api/
│   │   ├── optimize/route.ts   # POST: Evaluates cart & returns MWIS vs Greedy telemetry
│   │   ├── promos/route.ts     # GET promos/conflicts, POST new promo rule
│   │   ├── conflicts/route.ts  # POST/DELETE mutual-exclusion conflict edges
│   │   └── seed/route.ts       # POST: Resets DB & seeds default Indian checkout dataset
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                # 3-Panel Interactive Checkout & Conflict Graph Workbench
└── components/
    ├── TelemetryHeader.tsx     # Optimal vs Greedy ₹ saved, latency (ms), pruned branches
    ├── CartPanel.tsx           # Cart items (+/- qty, quick-add), payment method, first-order toggle
    ├── ConflictGraphView.tsx   # Interactive SVG Conflict Graph & 4-tab promo breakdown
    └── RuleManagerDrawer.tsx   # Create new promo rules & manage conflict edges live
```

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure Neon PostgreSQL:**
   Copy `.env.example` to `.env.local` and set your Neon connection string:
   ```bash
   cp .env.example .env.local
   ```
   ```env
   DATABASE_URL="postgresql://user:password@ep-example.us-east-2.aws.neon.tech/neondb?sslmode=require"
   ```

3. **Push Drizzle schema to Neon:**
   ```bash
   npx drizzle-kit push
   ```

4. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000). On first load, `/api/promos` and `/api/optimize` automatically seed the 10 Indian e-commerce promotions and conflict edges if the `promotions` table is empty.

---

## Deploying to Vercel + Neon

1. Provision a PostgreSQL database in [Neon](https://neon.tech) and copy the pooled or direct HTTP `DATABASE_URL`.
2. Push your schema to the production Neon database:
   ```bash
   npx drizzle-kit push
   ```
3. Import this repository into [Vercel](https://vercel.com), add `DATABASE_URL` to **Project Settings → Environment Variables**, and deploy.
4. Click **Reset & Seed Demo Data** in the header anytime to restore the default Indian checkout benchmark dataset.
