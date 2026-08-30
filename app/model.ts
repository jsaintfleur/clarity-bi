// ---------------------------------------------------------------------------
// VenturePath financial engine.
//
// Everything the plan view reports about money is computed here, from the
// assumptions the founder actually entered. Three rules hold throughout:
//
//   1. No figure is a constant dressed up as a result. If it cannot be derived
//      from an input, it is not returned, and the UI shows nothing.
//   2. Capital committed to launch is not runway. The cash schedule spends it
//      on a timetable, and runway is read off the resulting curve.
//   3. Operating break-even and cumulative break-even are different questions.
//      Both are answered.
// ---------------------------------------------------------------------------

export type ScenarioKey = "conservative" | "base" | "upside";

export type Levers = { price: number; volume: number; variable: number; fixed: number };

export type ModelInputs = {
  price: number;
  variable: number;
  fixed: number;
  /** Steady-state monthly ORDERS the ramp climbs toward. Volume is the primitive,
   *  not revenue: if revenue were fixed, raising the price would silently sell
   *  fewer units for the same money, and "what if I charge more" — the question
   *  founders actually ask — would return no change. */
  targetUnits: number;
  investment: number;
  allocation: readonly number[]; // [build, brand, legal, tests, reserve] as percentages
  /** Multiplier on the scenario ramp exponent. Values above 1 reach steady state
   *  more slowly; values below 1 reach it faster. */
  rampSpeed?: number;
  horizon?: number;
  scenario?: ScenarioKey;
  levers?: Partial<Levers>;
};

export type MonthRow = {
  m: number; units: number; revenue: number; variable: number; cogs: number;
  gross: number; fixed: number; expenses: number; ebitda: number; dna: number;
  ebit: number; tax: number; net: number; launchOut: number; cash: number;
  cumEbitda: number; ocf: number;
};

export type Model = ReturnType<typeof buildModel>;

export const SCENARIOS: Record<ScenarioKey, {
  label: string; volume: number; speed: number; price: number; variable: number; fixed: number;
}> = {
  conservative: { label: "Conservative", volume: 0.70, speed: 1.45, price: 1.00, variable: 1.08, fixed: 1.05 },
  base:         { label: "Base",         volume: 1.00, speed: 1.00, price: 1.00, variable: 1.00, fixed: 1.00 },
  upside:       { label: "Upside",       volume: 1.30, speed: 0.75, price: 1.05, variable: 0.97, fixed: 1.02 },
};

// Share of steady-state volume reached in each of the first twelve months.
const RAMP = [0.12, 0.20, 0.31, 0.44, 0.58, 0.72, 0.84, 0.93, 1.0, 1.05, 1.1, 1.15];
const POST_GROWTH = 0.02;      // monthly growth past month 12
const DEP_MONTHS = 60;         // equipment, straight line
const TAX_RATE = 0.21;
const BUFFER_MONTHS = 1;       // reserve the funding gap must also restore

/** Launch money leaves on a schedule. Dropping it all in month zero flatters
 *  early cash; pretending it never leaves flatters runway. Neither is true. */
function launchSchedule(alloc: readonly number[], investment: number, horizon: number) {
  const [buildPct = 0, brandPct = 0, legalPct = 0, testsPct = 0] = alloc;
  const p = (n: number) => (investment * n) / 100;
  const s = new Array(horizon + 1).fill(0);
  s[0] = p(buildPct) + p(legalPct) + p(brandPct) * 0.5;
  s[1] = p(brandPct) * 0.25 + p(testsPct) / 3;
  s[2] = p(brandPct) * 0.25 + p(testsPct) / 3;
  if (horizon >= 3) s[3] = p(testsPct) / 3;
  return s;
}

export function buildModel(input: ModelInputs) {
  const horizon = input.horizon ?? 12;
  const sc = SCENARIOS[input.scenario ?? "base"];
  const lv = { price: 1, volume: 1, variable: 1, fixed: 1, ...(input.levers ?? {}) };

  const price = input.price * sc.price * lv.price;
  const varUnit = input.variable * sc.variable * lv.variable;
  const fixed = input.fixed * sc.fixed * lv.fixed;
  const targetUnits = input.targetUnits * sc.volume * lv.volume;
  const targetRevenue = targetUnits * price;

  const contribution = price - varUnit;
  const cmPct = price > 0 ? contribution / price : 0;
  const beUnits = contribution > 0 ? Math.ceil(fixed / contribution) : Infinity;
  const beRevenue = Number.isFinite(beUnits) ? beUnits * price : Infinity;

  const reservePct = input.allocation[4] ?? 0;
  const launchTotal = (input.investment * (100 - reservePct)) / 100;
  const reserve = input.investment - launchTotal;
  const equipment = (input.investment * (input.allocation[0] ?? 0)) / 100;
  const dna = equipment / DEP_MONTHS;
  const launch = launchSchedule(input.allocation, input.investment, horizon);

  const months: MonthRow[] = [];
  let cash = input.investment - launch[0];
  const openingCash = cash;
  let cumEbitda = 0, cumPreTax = 0;

  for (let i = 1; i <= horizon; i++) {
    const speed = sc.speed * (input.rampSpeed ?? 1);
    const f = i <= 12
      ? Math.pow(RAMP[i - 1], speed)
      : Math.pow(RAMP[11], speed) * Math.pow(1 + POST_GROWTH, i - 12);
    const units = targetUnits * f;
    const revenue = units * price;
    const variable = units * varUnit;
    // Without a decomposed cost structure the whole variable cost is treated as
    // cost of sales. When intake collects the split, pass it through instead.
    const cogs = variable;
    const gross = revenue - cogs;
    const ebitda = revenue - variable - fixed;
    const ebit = ebitda - dna;
    cumPreTax += ebit;
    const taxable = cumPreTax > 0 ? Math.min(ebit, cumPreTax) : 0;
    const tax = taxable > 0 ? taxable * TAX_RATE : 0;
    const launchOut = launch[i] ?? 0;
    cash += ebitda - launchOut - tax;   // depreciation is not a cash cost
    cumEbitda += ebitda;
    months.push({ m: i, units, revenue, variable, cogs, gross, fixed,
      expenses: variable + fixed, ebitda, dna, ebit, tax, net: ebit - tax,
      launchOut, cash, cumEbitda, ocf: ebitda - tax });
  }

  const firstNegative = months.find(x => x.cash < 0) ?? null;
  const trough = months.reduce((lo, x) => (x.cash < lo.cash ? x : lo), months[0]);
  const beMonth = months.find(x => x.revenue >= beRevenue) ?? null;
  const cumBreakEven = months.find(x => x.cumEbitda >= 0) ?? null;
  const y1 = months.slice(0, Math.min(12, horizon));
  const total = (f: (x: MonthRow) => number) => y1.reduce((a, x) => a + f(x), 0);
  const burnMonths = months.filter(x => x.ocf < 0);
  const shortfall = Math.max(0, -trough.cash);

  return {
    scenario: sc.label, scenarioKey: input.scenario ?? "base", horizon,
    price, varUnit, contribution, cmPct, fixed, targetRevenue, targetUnits,
    beUnits, beRevenue, beMonth, cumBreakEven,
    months, openingCash, investment: input.investment, launchTotal, reserve, dna,
    y1Revenue: total(x => x.revenue),
    y1Gross: total(x => x.gross),
    y1Ebitda: total(x => x.ebitda),
    y1Net: total(x => x.net),
    y1GrossMargin: total(x => x.revenue) ? total(x => x.gross) / total(x => x.revenue) : 0,
    exitRunRate: months[Math.min(11, months.length - 1)].revenue,
    growth: months[0].revenue ? months[Math.min(11, months.length - 1)].revenue / months[0].revenue - 1 : 0,
    minCash: trough.cash, minCashMonth: trough.m,
    firstNegativeMonth: firstNegative ? firstNegative.m : null,
    /** Months before ending cash first goes below zero — read off the curve,
     *  not capital divided by a burn rate that ignores the launch schedule. */
    runway: firstNegative ? firstNegative.m - 1 : horizon,
    shortfall,
    fundingGap: shortfall > 0 ? shortfall + fixed * BUFFER_MONTHS : 0,
    operatingLosses: Math.max(0, -burnMonths.reduce((a, x) => a + x.ocf, 0)),
    peakBurn: burnMonths.length ? Math.min(...burnMonths.map(x => x.ocf)) : 0,
    avgBurn: burnMonths.length ? burnMonths.reduce((a, x) => a + x.ocf, 0) / burnMonths.length : 0,
  };
}

/** Applies market evidence before the financial engine runs. Demand changes the
 * steady-state volume; local pricing power changes price. Both remain explicit
 * planning indices supplied by the selected geography, never hidden constants. */
export function applyMarketLens<T extends Pick<ModelInputs, "price" | "targetUnits">>(
  input: T, demandIndex: number, priceLiftPct: number,
): T {
  return {
    ...input,
    price: input.price * (1 + priceLiftPct / 100),
    targetUnits: input.targetUnits * (demandIndex / 100),
  };
}

/** Ranks assumptions by how far a ±10% change moves year-one EBITDA. */
export function sensitivity(input: ModelInputs) {
  const base = buildModel(input);
  const keys: (keyof Levers)[] = ["price", "volume", "variable", "fixed"];
  const labels: Record<keyof Levers, string> = {
    price: "Selling price", volume: "Customer volume",
    variable: "Variable cost", fixed: "Fixed costs",
  };
  return keys.map(k => {
    const at = (mult: number) => buildModel({
      ...input, levers: { ...(input.levers ?? {}), [k]: ((input.levers?.[k]) ?? 1) * mult },
    }).y1Ebitda - base.y1Ebitda;
    const up = at(1.1), down = at(0.9);
    return { key: k, label: labels[k], up, down, swing: Math.abs(up) + Math.abs(down) };
  }).sort((a, b) => b.swing - a.swing);
}

export const fmtMoney = (n: number, dp = 0) =>
  (n < 0 ? "−" : "") + "$" + Math.abs(n).toLocaleString("en-US",
    { minimumFractionDigits: dp, maximumFractionDigits: dp });

export const fmtCompact = (n: number) => {
  const v = Math.abs(n), s = n < 0 ? "−" : "";
  return v >= 1000 ? s + "$" + (v / 1000).toFixed(v >= 10000 ? 0 : 1) + "k" : s + "$" + Math.round(v);
};

export const fmtPct = (n: number, dp = 0) => (n * 100).toFixed(dp) + "%";
