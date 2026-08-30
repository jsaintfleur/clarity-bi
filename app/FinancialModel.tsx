"use client";

import { useMemo, useState } from "react";
import { buildModel, sensitivity, fmtMoney, fmtCompact, fmtPct,
  type ModelInputs, type ScenarioKey } from "./model";
import { LineChart, AllocationBar } from "./charts";
import { Statements, CustomerEconomics, DebtCapacity } from "./FinancialDetail";

const S1 = "var(--vp-s1)", S2 = "var(--vp-s2)", S3 = "var(--vp-s3)";
const CRIT = "var(--vp-crit)", MUTED = "var(--vp-muted)";
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

/** Readiness is scored only on dimensions the model can actually measure.
 *  Founder-market fit and market evidence are deliberately absent: nothing in
 *  the intake speaks to either, and a number with no input behind it is worse
 *  than a blank. Each rule below is shown to the reader. */
function readiness(m: ReturnType<typeof buildModel>) {
  const rows = [
    { label: "Unit economics", score: clamp((m.cmPct / 0.8) * 100),
      basis: `${fmtPct(m.cmPct, 1)} contribution margin` },
    { label: "Speed to break-even", score: clamp(m.beMonth ? 110 - m.beMonth.m * 10 : 0),
      basis: m.beMonth ? `operating break-even month ${m.beMonth.m}` : "not reached in horizon" },
    { label: "Liquidity", score: clamp((m.runway / 9) * 100),
      basis: `${m.runway} month${m.runway === 1 ? "" : "s"} of runway` },
    { label: "Capitalization", score: clamp(100 - (m.fundingGap / Math.max(1, m.investment)) * 200),
      basis: m.fundingGap > 0 ? `${fmtMoney(m.fundingGap)} short` : "fully funded" },
    { label: "Capital efficiency", score: clamp((m.y1Revenue / Math.max(1, m.investment) / 5) * 100),
      basis: `${(m.y1Revenue / Math.max(1, m.investment)).toFixed(2)}× revenue per $ of capital` },
  ];
  return { rows, overall: Math.round(rows.reduce((a, r) => a + r.score, 0) / rows.length) };
}

function Kpi({ label, value, sub, tip, tone }: {
  label: string; value: string; sub?: string; tip?: string; tone?: "neg" | "pos";
}) {
  return (
    <div className={"vp-kpi" + (tone ? " vp-" + tone : "")}>
      <div className="vp-kpilab">{label}{tip && <span className="vp-info" title={tip}>?</span>}</div>
      <div className="vp-kpival">{value}</div>
      {sub && <div className="vp-kpisub">{sub}</div>}
    </div>
  );
}

export default function FinancialModel({ base, fundingApproach }: {
  base: Omit<ModelInputs, "scenario" | "horizon">;
  fundingApproach: string;
}) {
  const [scenario, setScenario] = useState<ScenarioKey>("base");
  const [horizon, setHorizon] = useState(12);
  const [metric, setMetric] = useState<"revenue" | "cash" | "ebitda">("revenue");

  const input = useMemo(() => ({ ...base, scenario, horizon }), [base, scenario, horizon]);
  const m = useMemo(() => buildModel(input), [input]);
  const runs = useMemo(() => (["conservative", "base", "upside"] as ScenarioKey[])
    .map(k => buildModel({ ...base, scenario: k, horizon })), [base, horizon]);
  const levers = useMemo(() => sensitivity(input), [input]);
  const score = useMemo(() => readiness(m), [m]);
  const topLever = levers[0];
  const capitalAction = m.fundingGap <= 0
    ? "No additional capital is required by the current cash curve. Preserve the modeled reserve."
    : fundingApproach === "Seeking a loan"
      ? `Test a ${fmtMoney(m.fundingGap)} facility in the debt-capacity module before treating it as financeable.`
      : fundingApproach === "Seeking investors"
        ? `Size the equity ask at ${fmtMoney(m.fundingGap)} to cover the modeled trough and one month of fixed-cost buffer.`
        : fundingApproach === "Self-funded"
          ? `The plan is ${fmtMoney(m.fundingGap)} short. Add founder capital or reduce launch commitments before proceeding.`
          : `The model identifies a ${fmtMoney(m.fundingGap)} gap. Compare debt service and dilution before choosing a source.`;

  const labels = m.months.map(x => "M" + x.m);
  const last = m.months[Math.min(11, m.months.length - 1)];
  const pick = (r: typeof m) => r.months.map(x =>
    metric === "revenue" ? x.revenue : metric === "cash" ? x.cash : x.ebitda);

  return (
    <div className="vp-fin">
      <div className="vp-bar">
        <span className="vp-barlab">Scenario</span>
        <div className="vp-seg">
          {(["conservative", "base", "upside"] as ScenarioKey[]).map(k => (
            <button key={k} type="button" aria-pressed={scenario === k} onClick={() => setScenario(k)}>
              {k === "conservative" ? "Conservative" : k === "base" ? "Base" : "Upside"}
            </button>
          ))}
        </div>
        <span className="vp-spacer" />
        <span className="vp-barlab">Horizon</span>
        <div className="vp-seg">
          {[12, 24, 36].map(h => (
            <button key={h} type="button" aria-pressed={horizon === h} onClick={() => setHorizon(h)}>{h} mo</button>
          ))}
        </div>
      </div>

      <div className="vp-kgroup"><h4>Business performance</h4><div className="vp-kpis">
        <Kpi label="Year 1 revenue" value={fmtMoney(m.y1Revenue)} tip="Sum of months 1–12 revenue" />
        <Kpi label="Revenue at month 12" value={fmtMoney(last.revenue)} tip="Monthly revenue in month 12" />
        <Kpi label="Year 1 EBITDA" value={fmtMoney(m.y1Ebitda)} tone={m.y1Ebitda < 0 ? "neg" : "pos"}
          tip="Revenue less variable and fixed operating costs" />
        <Kpi label="Gross margin" value={fmtPct(m.y1GrossMargin, 1)} tip="Year 1 gross profit ÷ revenue" />
      </div></div>

      <div className="vp-kgroup"><h4>Operating model</h4><div className="vp-kpis">
        <Kpi label="Monthly fixed costs" value={fmtMoney(m.fixed)} tip="Fixed operating costs per month" />
        <Kpi label="Break-even revenue" value={fmtMoney(m.beRevenue)} tip="Break-even volume × price" />
        <Kpi label="Operating break-even" value={m.beMonth ? "Month " + m.beMonth.m : "Not reached"}
          tip="First month revenue covers the cost structure" />
        <Kpi label="Cumulative break-even" value={m.cumBreakEven ? "Month " + m.cumBreakEven.m : "Not reached"}
          sub="launch losses recovered" tip="First month cumulative EBITDA turns positive" />
      </div></div>

      <div className="vp-kgroup"><h4>Capital position</h4><div className="vp-kpis">
        <Kpi label="Starting capital" value={fmtMoney(m.investment)} />
        <Kpi label="Committed to launch" value={fmtMoney(m.launchTotal)}
          sub={fmtPct(m.launchTotal / m.investment) + " of capital"} tip="Cannot also serve as runway" />
        <Kpi label="Runway" value={m.runway + (m.runway === 1 ? " month" : " months")}
          sub={m.firstNegativeMonth ? "cash negative in M" + m.firstNegativeMonth : "stays positive"}
          tone={m.runway < 3 ? "neg" : undefined}
          tip="Months before ending cash first falls below zero, read from the cash curve" />
        <Kpi label="Additional capital needed" value={m.fundingGap > 0 ? fmtMoney(m.fundingGap) : "None"}
          sub={m.fundingGap > 0 ? "deficit + 1 month reserve" : "model self-funds"}
          tone={m.fundingGap > 0 ? "neg" : "pos"}
          tip="Deepest cash deficit plus one month of fixed costs" />
      </div></div>

      <section className="vp-panel">
        <div className="vp-phead"><div><h3>Revenue, expenses and profitability</h3>
          <p>Total expenses combine variable cost of sales with fixed operating costs.</p></div></div>
        <div className="vp-legend">
          <span><i style={{ background: S1 }} />Revenue</span>
          <span><i style={{ background: S2 }} />Total expenses</span>
          <span><i style={{ background: S3 }} />EBITDA</span>
        </div>
        <LineChart labels={labels} height={300}
          ariaLabel={`Monthly revenue, expenses and EBITDA over ${m.horizon} months`}
          series={[
            { name: "Revenue", color: S1, data: m.months.map(x => x.revenue) },
            { name: "Total expenses", color: S2, data: m.months.map(x => x.expenses) },
            { name: "EBITDA", color: S3, data: m.months.map(x => x.ebitda) },
          ]}
          markers={m.beMonth ? [{ x: m.beMonth.m - 1, color: MUTED, label: `break-even M${m.beMonth.m}` }] : []} />
      </section>

      <section className="vp-panel">
        <div className="vp-phead"><div><h3>Cash position and runway</h3>
          <p>Opening capital, less launch spend as it is actually paid, plus monthly operating cash flow.</p></div></div>
        <div className="vp-legend"><span><i style={{ background: S1 }} />Ending cash</span></div>
        <LineChart labels={labels} height={280} ariaLabel="Ending cash balance by month"
          series={[{ name: "Ending cash", color: S1, data: m.months.map(x => x.cash) }]}
          markers={[{ y: 0, color: CRIT, label: "zero cash" },
            { x: m.minCashMonth - 1, color: CRIT, label: `low point ${fmtCompact(m.minCash)}` }]} />
        <p className="vp-note">{m.fundingGap > 0
          ? <><b>Cash goes negative in month {m.firstNegativeMonth}.</b> The low point is {fmtMoney(m.minCash)} in
            month {m.minCashMonth}. Covering it and restoring one month of fixed costs needs <b>{fmtMoney(m.fundingGap)}</b> of
            additional capital before launch. {fmtMoney(m.investment)} of starting capital is not {fmtMoney(m.investment)} of
            runway — {fmtMoney(m.launchTotal)} is committed to launch.</>
          : <><b>The model funds itself.</b> Cash never falls below zero; the low point is {fmtMoney(m.minCash)} in month {m.minCashMonth}.</>}
        </p>
      </section>

      <div className="vp-two">
        <section className="vp-panel">
          <div className="vp-phead"><div><h3>Monthly operating cash flow</h3><p>Burn until the line crosses zero.</p></div></div>
          <LineChart labels={labels} height={200} ariaLabel="Monthly operating cash flow"
            series={[{ name: "Operating cash flow", color: S3, data: m.months.map(x => x.ocf) }]}
            markers={[{ y: 0, color: MUTED, label: "cash-flow positive" }]} />
        </section>
        <section className="vp-panel">
          <div className="vp-phead"><div><h3>Cumulative profit and loss</h3><p>When launch losses are recovered.</p></div></div>
          <LineChart labels={labels} height={200} ariaLabel="Cumulative profit and loss"
            series={[{ name: "Cumulative EBITDA", color: S2, data: m.months.map(x => x.cumEbitda) }]}
            markers={[{ y: 0, color: MUTED, label: "recovered" }]} />
        </section>
      </div>

      {m.beMonth && m.cumBreakEven && m.cumBreakEven.m > m.beMonth.m && (
        <p className="vp-note"><b>Two break-evens, {m.cumBreakEven.m - m.beMonth.m} months apart.</b> The business
          covers its monthly costs from month {m.beMonth.m}, but has accumulated {fmtMoney(Math.abs(m.months[m.beMonth.m - 1].cumEbitda))} of
          losses by then. Not until month {m.cumBreakEven.m} has it earned that back.</p>
      )}

      <section className="vp-panel">
        <div className="vp-phead">
          <div><h3>Scenario range</h3><p>All three models on one axis.</p></div>
          <div className="vp-seg">
            {(["revenue", "cash", "ebitda"] as const).map(k => (
              <button key={k} type="button" aria-pressed={metric === k} onClick={() => setMetric(k)}>
                {k === "revenue" ? "Revenue" : k === "cash" ? "Cash" : "EBITDA"}
              </button>
            ))}
          </div>
        </div>
        <div className="vp-legend">
          {runs.map((r, i) => <span key={r.scenario}><i style={{ background: [S1, S2, S3][i] }} />{r.scenario}</span>)}
        </div>
        <LineChart labels={labels} height={280} ariaLabel={`Scenario comparison of ${metric}`}
          series={runs.map((r, i) => ({ name: r.scenario, color: [S1, S2, S3][i], data: pick(r) }))}
          markers={metric === "cash" ? [{ y: 0, color: CRIT, label: "zero cash" }] : []} />
        <div className="vp-tblwrap"><table>
          <thead><tr><th>Scenario</th><th>Y1 revenue</th><th>Y1 EBITDA</th><th>Break-even</th><th>Min cash</th><th>Funding gap</th></tr></thead>
          <tbody>{runs.map(r => (
            <tr key={r.scenario} className={r.scenarioKey === scenario ? "vp-rowsel" : ""}>
              <td>{r.scenario}</td><td className="vp-n">{fmtMoney(r.y1Revenue)}</td>
              <td className={"vp-n" + (r.y1Ebitda < 0 ? " vp-negt" : "")}>{fmtMoney(r.y1Ebitda)}</td>
              <td className="vp-n">{r.beMonth ? "M" + r.beMonth.m : "—"}</td>
              <td className={"vp-n" + (r.minCash < 0 ? " vp-negt" : "")}>{fmtMoney(r.minCash)}</td>
              <td className={"vp-n" + (r.fundingGap > 0 ? " vp-negt" : "")}>{r.fundingGap > 0 ? fmtMoney(r.fundingGap) : "$0"}</td>
            </tr>))}
          </tbody></table></div>
      </section>

      <section className="vp-panel">
        <div className="vp-phead"><div><h3>Use of funds, and what it leaves behind</h3></div></div>
        <AllocationBar total={m.investment} items={[
          { name: "Launch spend", value: m.launchTotal, color: S2 },
          { name: "Operating reserve", value: m.reserve, color: S3 }]} />
        <p className="vp-note">Only the {fmtMoney(m.reserve)} reserve absorbs operating losses. Against {fmtMoney(m.fixed)} of
          monthly fixed costs that is {(m.reserve / Math.max(1, m.fixed)).toFixed(1)} months of cover before a single
          sale — which is why the cash curve turns down long before the plan runs out of capital on paper.</p>
      </section>

      <section className="vp-panel">
        <div className="vp-phead"><div><h3>Capital requirement</h3><p>Built from the cash curve, not a rule of thumb.</p></div></div>
        <div className="vp-tblwrap"><table><tbody>
          <tr><td>Launch costs</td><td className="vp-n">{fmtMoney(m.launchTotal)}</td></tr>
          <tr><td>Operating losses before break-even</td><td className="vp-n">{fmtMoney(m.operatingLosses)}</td></tr>
          <tr><td>Minimum cash buffer (1 month fixed)</td><td className="vp-n">{fmtMoney(m.fixed)}</td></tr>
          <tr className="vp-total"><td>Total capital required</td>
            <td className="vp-n">{fmtMoney(m.launchTotal + m.operatingLosses + m.fixed)}</td></tr>
          <tr><td>Less founder capital</td><td className="vp-n">−{fmtMoney(m.investment).replace("$", "$")}</td></tr>
          <tr className="vp-total"><td>Funding gap</td>
            <td className={"vp-n" + (m.fundingGap > 0 ? " vp-negt" : "")}>
              {fmtMoney(Math.max(0, m.launchTotal + m.operatingLosses + m.fixed - m.investment))}</td></tr>
        </tbody></table></div>
      </section>

      <section className="vp-panel">
        <div className="vp-phead"><div><h3>Which assumptions matter most</h3>
          <p>Effect of a ±10% change on year-one EBITDA.</p></div></div>
        <div className="vp-tornado">
          {levers.map(l => {
            const max = Math.max(...levers.map(x => x.swing)) || 1;
            return (
              <div className="vp-trow" key={l.key}>
                <span>{l.label}</span>
                <div className="vp-tbar"><i style={{ width: `${(l.swing / max) * 100}%`, background: S3 }} /></div>
                <em>±{fmtCompact(Math.max(Math.abs(l.up), Math.abs(l.down)))}</em>
              </div>
            );
          })}
        </div>
      </section>

      <section className="vp-panel">
        <div className="vp-phead"><div><h3>Investor readiness</h3>
          <p>Scored only where the model has evidence. Each line states its basis.</p></div>
          <b className="vp-score">{score.overall}</b></div>
        {score.rows.map(r => (
          <div className="vp-scorerow" key={r.label}>
            <span>{r.label}</span>
            <div className="vp-tbar"><i style={{ width: `${r.score}%`, background: r.score >= 60 ? S3 : S2 }} /></div>
            <em>{r.score}</em>
            <small>{r.basis}</small>
          </div>
        ))}
        <p className="vp-note"><b>Founder-market fit and market evidence are not scored.</b> Nothing in the intake
          measures either, so this model has no basis for a number — and a score with no input behind it reads as an
          assessment the product has not actually made.</p>
      </section>

      <section className="vp-panel">
        <div className="vp-phead"><div><h3>Unit economics waterfall</h3>
          <p>The model knows total variable cost, but the intake does not yet collect separate COGS, fees and direct labour.</p></div>
          <span className="vp-chip">Partial detail</span></div>
        <div className="vp-waterfall">
          <div><span>Selling price</span><b>{fmtMoney(m.price, 2)}</b></div>
          <i>−</i><div><span>Total variable cost</span><b>{fmtMoney(m.varUnit, 2)}</b></div>
          <i>=</i><div className="vp-waterfall-result"><span>Contribution</span><b>{fmtMoney(m.contribution, 2)}</b></div>
        </div>
        <p className="vp-note">COGS, payment fees and direct labour remain closed until the founder supplies that split. The model does not invent a decomposition for the {fmtMoney(m.varUnit, 2)} aggregate.</p>
      </section>

      <section className="vp-panel">
        <div className="vp-phead"><div><h3>Founder decision panel</h3>
          <p>Every recommendation below is tied to the active scenario and sensitivity run.</p></div></div>
        <div className="vp-decision-grid">
          <article><span>What we see</span><b>{m.y1Ebitda >= 0 ? "Positive year-one EBITDA" : "Year-one operating loss"}</b><p>{fmtMoney(m.y1Ebitda)} EBITDA with {m.runway} month{m.runway === 1 ? "" : "s"} of runway.</p></article>
          <article><span>Strongest lever</span><b>{topLever.label}</b><p>A 10% move changes year-one EBITDA by up to {fmtCompact(Math.max(Math.abs(topLever.up), Math.abs(topLever.down)))}.</p></article>
          <article><span>Largest risk</span><b>{m.fundingGap > 0 ? "Liquidity before traction" : "Execution against volume"}</b><p>{m.fundingGap > 0 ? `Cash bottoms at ${fmtMoney(m.minCash)} in month ${m.minCashMonth}.` : `The model stays funded; demand still has to reach ${Math.round(m.targetUnits).toLocaleString()} monthly units.`}</p></article>
          <article><span>Capital action</span><b>{fundingApproach}</b><p>{capitalAction}</p></article>
        </div>
      </section>

      <section className="vp-panel">
        <div className="vp-phead"><div><h3>Financing mix and capital timing</h3>
          <p>The amount comes from the cash trough; the source follows the founder’s selected funding approach.</p></div></div>
        <div className="vp-tblwrap"><table><tbody>
          <tr><td>Founder capital already modeled</td><td className="vp-n">{fmtMoney(m.investment)}</td></tr>
          <tr><td>{fundingApproach === "Seeking investors" ? "Equity raise target" : fundingApproach === "Seeking a loan" ? "Loan amount to test" : "Unfunded capital gap"}</td><td className={"vp-n" + (m.fundingGap > 0 ? " vp-negt" : "")}>{fmtMoney(m.fundingGap)}</td></tr>
          <tr><td>Capital needed by</td><td className="vp-n">{m.firstNegativeMonth ? `Before month ${m.firstNegativeMonth}` : "No modeled shortfall"}</td></tr>
          <tr><td>Cash low point</td><td className="vp-n">Month {m.minCashMonth} · {fmtMoney(m.minCash)}</td></tr>
          <tr><td>Operating break-even</td><td className="vp-n">{m.beMonth ? `Month ${m.beMonth.m}` : "Not reached"}</td></tr>
        </tbody></table></div>
        {fundingApproach === "Seeking a loan" && <p className="vp-note">This is a gap-sized loan candidate, not approved debt capacity. Enter APR and term below to calculate payment and DSCR before choosing debt.</p>}
      </section>

      <Statements m={m} />
      <CustomerEconomics m={m} />
      <DebtCapacity m={m} />
    </div>
  );
}
