// Tests for the financial engine.
//
// These exist because of a specific failure this codebase already had: figures
// that looked computed and were not. An investor scorecard hardcoded in JSX, a
// runway number derived from a formula that ignored where the capital had gone,
// and a revenue target pinned to a constant so geography moved costs but never
// demand. Arithmetic tests alone would not have caught any of that — every one
// of those numbers was internally consistent. So alongside the arithmetic, the
// last section asserts that outputs actually MOVE when inputs move.

import assert from "node:assert/strict";
import test from "node:test";
import { applyMarketLens, buildModel, sensitivity } from "../app/model.ts";

const FOOD = {
  price: 18, variable: 6.8, fixed: 14800, targetUnits: 42000 / 18,
  investment: 75000, allocation: [34, 18, 16, 8, 24],
};
const near = (a, b, tol = 1) => assert.ok(Math.abs(a - b) <= tol,
  `expected ${b} ± ${tol}, got ${a}`);

test("unit economics", () => {
  const m = buildModel(FOOD);
  near(m.contribution, 11.2, 0.001);
  near(m.cmPct, 0.6222, 0.001);
});

test("break-even is fixed costs over contribution, rounded up to whole units", () => {
  const m = buildModel(FOOD);
  assert.equal(m.beUnits, Math.ceil(14800 / 11.2));
  assert.equal(m.beUnits, 1322);
  near(m.beRevenue, 1322 * 18);
});

test("reproduces the year-one revenue the product publishes", () => {
  near(buildModel(FOOD).y1Revenue, 354480, 5);
});

test("capital splits into launch spend and reserve per the allocation", () => {
  const m = buildModel(FOOD);
  near(m.launchTotal, 57000);
  near(m.reserve, 18000);
  near(m.launchTotal + m.reserve, FOOD.investment);
});

test("runway is read off the cash curve, not capital divided by burn", () => {
  const m = buildModel(FOOD);
  assert.equal(m.firstNegativeMonth, 2);
  assert.equal(m.runway, 1);
  // The figure this replaced. Capital over a burn rate ignores that 76% of the
  // capital is committed to launch, and reports roughly four times the runway.
  const naive = FOOD.investment / FOOD.fixed;
  assert.ok(m.runway < naive / 3,
    `runway ${m.runway} should be far below the naive ${naive.toFixed(1)}`);
});

test("cash trough and funding gap", () => {
  const m = buildModel(FOOD);
  assert.equal(m.minCashMonth, 4);
  near(m.minCash, -13237, 5);
  // Cover the deepest deficit and restore one month of fixed costs.
  near(m.fundingGap, Math.abs(m.minCash) + m.fixed, 5);
  near(m.fundingGap, 28037, 5);
});

test("operating and cumulative break-even are different questions", () => {
  const m = buildModel(FOOD);
  assert.equal(m.beMonth.m, 5);
  assert.equal(m.cumBreakEven.m, 9);
  assert.ok(m.cumBreakEven.m > m.beMonth.m,
    "cumulative break-even must not be reported as if it were operating break-even");
  // Still underwater at operating break-even.
  assert.ok(m.months[m.beMonth.m - 1].cumEbitda < 0);
});

test("scenarios are ordered and distinct", () => {
  const [c, b, u] = ["conservative", "base", "upside"]
    .map(s => buildModel({ ...FOOD, scenario: s }));
  assert.ok(c.y1Revenue < b.y1Revenue, "conservative must trail base");
  assert.ok(b.y1Revenue < u.y1Revenue, "upside must exceed base");
  assert.notEqual(c.fundingGap, u.fundingGap);
});

test("every month is a finite number", () => {
  for (const h of [12, 24, 36]) {
    for (const row of buildModel({ ...FOOD, horizon: h }).months) {
      for (const [k, v] of Object.entries(row)) {
        assert.ok(Number.isFinite(v), `${k} in month ${row.m} is ${v}`);
      }
    }
  }
});

test("sensitivity ranks levers by their effect and price leads here", () => {
  const levers = sensitivity(FOOD);
  assert.equal(levers.length, 4);
  for (let i = 1; i < levers.length; i++) {
    assert.ok(levers[i - 1].swing >= levers[i].swing, "must be sorted by swing");
  }
  assert.equal(levers[0].key, "price");
});

// ---------------------------------------------------------------------------
// The regression these tests exist for: outputs must respond to inputs.
// ---------------------------------------------------------------------------

test("more capital buys more runway and shrinks the gap", () => {
  const low = buildModel({ ...FOOD, investment: 75000 });
  const high = buildModel({ ...FOOD, investment: 150000 });
  assert.ok(high.runway > low.runway, "runway must respond to capital");
  assert.ok(high.fundingGap < low.fundingGap, "funding gap must respond to capital");
});

test("price, volume and cost structure each move the model", () => {
  const base = buildModel(FOOD);
  const dearer = buildModel({ ...FOOD, price: 20 });
  assert.ok(dearer.y1Revenue > base.y1Revenue, "price must move revenue");
  assert.ok(dearer.beUnits < base.beUnits, "a higher price must lower break-even volume");

  const costlier = buildModel({ ...FOOD, variable: 9 });
  assert.ok(costlier.contribution < base.contribution);
  assert.ok(costlier.beUnits > base.beUnits, "worse unit economics must raise break-even");

  const leaner = buildModel({ ...FOOD, fixed: 10000 });
  assert.ok(leaner.beRevenue < base.beRevenue, "lower fixed costs must lower break-even");
  assert.ok(leaner.fundingGap < base.fundingGap);
});

test("a business that cannot fund its ramp is not reported as fully funded", () => {
  const broke = buildModel({ ...FOOD, investment: 5000 });
  assert.ok(broke.fundingGap > 0, "an underfunded plan must report a gap");
  assert.ok(broke.minCash < 0);
});

test("allocation drives the split rather than a constant", () => {
  const heavyReserve = buildModel({ ...FOOD, allocation: [20, 10, 10, 10, 50] });
  near(heavyReserve.reserve, 37500);
  assert.ok(heavyReserve.runway > buildModel(FOOD).runway,
    "holding back more reserve must extend runway");
});

test("a rural market produces less revenue than a gateway market", () => {
  const gateway = buildModel(applyMarketLens(FOOD, 92, 12));
  const rural = buildModel(applyMarketLens(FOOD, 55, -10));
  assert.ok(rural.y1Revenue < gateway.y1Revenue,
    "market demand and pricing power must reach the revenue model");
});

test("founder commitment changes ramp speed without changing steady-state volume", () => {
  const fullTime = buildModel({ ...FOOD, rampSpeed: 1 });
  const partTime = buildModel({ ...FOOD, rampSpeed: 1.35 });
  assert.ok(partTime.months[0].revenue < fullTime.months[0].revenue,
    "a part-time launch must ramp more slowly");
  near(partTime.targetUnits, fullTime.targetUnits, 0.001);
});
