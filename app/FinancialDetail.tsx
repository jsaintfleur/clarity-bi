"use client";

import { useState } from "react";
import { type Model, fmtMoney, fmtPct } from "./model";
import { LineChart } from "./charts";

const S2 = "var(--vp-s2)";

/** Modules whose inputs the intake does not collect stay closed until the founder
 *  supplies them. Nothing here is estimated on their behalf: a guessed customer
 *  acquisition cost is not a weaker answer than a real one, it is a different
 *  kind of thing wearing the same typeface. */

export function Statements({ m }: { m: Model }) {
  const [open, setOpen] = useState(false);
  const y1 = m.months.slice(0, Math.min(12, m.horizon));
  const t = (f: (x: Model["months"][number]) => number) => y1.reduce((a, x) => a + f(x), 0);
  const rows: [string, number, number][] = [
    ["Revenue", t(x => x.revenue), 0],
    ["Cost of sales", -t(x => x.cogs), 1],
    ["Gross profit", t(x => x.gross), 2],
    ["Fixed operating costs", -t(x => x.fixed), 1],
    ["EBITDA", t(x => x.ebitda), 2],
    ["Depreciation", -t(x => x.dna), 1],
    ["Operating income (EBIT)", t(x => x.ebit), 2],
    ["Tax", -t(x => x.tax), 1],
    ["Net income", t(x => x.net), 2],
  ];
  return (
    <>
      <section className="vp-panel">
        <div className="vp-phead"><div><h3>Projected income statement</h3>
          <p>Year one · {m.scenario} scenario. Depreciation is equipment straight-lined over
            60 months; tax applies only once cumulative pre-tax income turns positive, so
            early losses carry forward.</p></div></div>
        <div className="vp-tblwrap"><table><tbody>
          {rows.map(([label, value, level]) => (
            <tr key={label} className={level === 2 ? "vp-total" : ""}>
              <td style={level === 1 ? { paddingLeft: 26, color: "var(--vp-muted)" } : undefined}>{label}</td>
              <td className={"vp-n" + (value < 0 ? " vp-negt" : "")}>{fmtMoney(value)}</td>
            </tr>
          ))}
        </tbody></table></div>
      </section>

      <section className="vp-panel">
        <div className="vp-phead"><div><h3>Cash flow forecast</h3></div></div>
        <div className="vp-tblwrap"><table><tbody>
          <tr><td>Opening cash (starting capital)</td><td className="vp-n">{fmtMoney(m.investment)}</td></tr>
          <tr><td style={{ paddingLeft: 26, color: "var(--vp-muted)" }}>Launch and startup spend</td>
            <td className="vp-n vp-negt">{fmtMoney(-m.launchTotal)}</td></tr>
          <tr><td style={{ paddingLeft: 26, color: "var(--vp-muted)" }}>Operating cash flow</td>
            <td className={"vp-n" + (t(x => x.ocf) < 0 ? " vp-negt" : "")}>{fmtMoney(t(x => x.ocf))}</td></tr>
          <tr className="vp-total"><td>Closing cash, month {y1.length}</td>
            <td className={"vp-n" + (y1[y1.length - 1].cash < 0 ? " vp-negt" : "")}>{fmtMoney(y1[y1.length - 1].cash)}</td></tr>
          <tr><td>Lowest cash point (month {m.minCashMonth})</td>
            <td className={"vp-n" + (m.minCash < 0 ? " vp-negt" : "")}>{fmtMoney(m.minCash)}</td></tr>
        </tbody></table></div>
        <button className="vp-link" type="button" onClick={() => setOpen(o => !o)} aria-expanded={open}>
          {open ? "Hide the full monthly model" : "Show the full monthly model"}
        </button>
        {open && (
          <div className="vp-tblwrap"><table>
            <thead><tr><th>Month</th><th>Orders</th><th>Revenue</th><th>Gross</th><th>Fixed</th>
              <th>EBITDA</th><th>Tax</th><th>Net</th><th>Cash</th></tr></thead>
            <tbody>{m.months.map(x => (
              <tr key={x.m}>
                <td>M{x.m}</td>
                <td className="vp-n">{Math.round(x.units).toLocaleString("en-US")}</td>
                <td className="vp-n">{fmtMoney(x.revenue)}</td>
                <td className="vp-n">{fmtMoney(x.gross)}</td>
                <td className="vp-n">{fmtMoney(x.fixed)}</td>
                <td className={"vp-n" + (x.ebitda < 0 ? " vp-negt" : "")}>{fmtMoney(x.ebitda)}</td>
                <td className="vp-n">{fmtMoney(x.tax)}</td>
                <td className={"vp-n" + (x.net < 0 ? " vp-negt" : "")}>{fmtMoney(x.net)}</td>
                <td className={"vp-n" + (x.cash < 0 ? " vp-negt" : "")}>{fmtMoney(x.cash)}</td>
              </tr>))}
            </tbody></table></div>
        )}
      </section>
    </>
  );
}

export function CustomerEconomics({ m }: { m: Model }) {
  const [marketing, setMarketing] = useState(String(Math.round(m.fixed * 0.1)));
  const [newCustomers, setNewCustomers] = useState("");
  const [ordersEach, setOrdersEach] = useState("");
  const [months, setMonths] = useState("");
  const [out, setOut] = useState<null | { error: string } | {
    cac: number; revenuePer: number; ltv: number; ratio: number; payback: number;
  }>(null);

  const compute = () => {
    const mk = Number(marketing), nc = Number(newCustomers);
    const oe = Number(ordersEach), lf = Number(months);
    if (!(mk >= 0 && nc > 0 && oe > 0 && lf > 0)) {
      setOut({ error: "Enter new customers per month, orders per customer and months retained. Without all three there is no basis for a customer acquisition cost, and a placeholder would read as a measurement." });
      return;
    }
    const cac = mk / nc;
    setOut({ cac, revenuePer: m.price * oe * lf, ltv: m.contribution * oe * lf,
      ratio: (m.contribution * oe * lf) / cac, payback: cac / (m.contribution * oe) });
  };

  return (
    <section className="vp-panel">
      <div className="vp-phead">
        <div><h3>Customer economics — CAC, lifetime value and payback</h3>
          <p>These need three figures the venture profile does not ask for. They are not
            estimated for you.</p></div>
        <span className="vp-chip">Needs input</span>
      </div>
      <div className="vp-lockgrid">
        <label>Monthly marketing spend
          <input type="number" min="0" step="50" value={marketing} onChange={e => setMarketing(e.target.value)} /></label>
        <label>New customers / month
          <input type="number" min="1" placeholder="e.g. 180" value={newCustomers} onChange={e => setNewCustomers(e.target.value)} /></label>
        <label>Orders per customer / month
          <input type="number" min="0.1" step="0.1" placeholder="e.g. 4" value={ordersEach} onChange={e => setOrdersEach(e.target.value)} /></label>
        <label>Months retained
          <input type="number" min="1" placeholder="e.g. 9" value={months} onChange={e => setMonths(e.target.value)} /></label>
      </div>
      <button className="vp-btn" type="button" onClick={compute}>Calculate customer economics</button>
      {out && "error" in out && <p className="vp-note vp-note-bad">{out.error}</p>}
      {out && !("error" in out) && (
        <div className="vp-tblwrap"><table><tbody>
          <tr><td>Customer acquisition cost</td><td className="vp-n">{fmtMoney(out.cac, 2)}</td>
            <td className="vp-basis">marketing ÷ new customers</td></tr>
          <tr><td>Revenue per customer</td><td className="vp-n">{fmtMoney(out.revenuePer, 2)}</td>
            <td className="vp-basis">price × orders × months</td></tr>
          <tr><td>Lifetime value (contribution)</td><td className="vp-n">{fmtMoney(out.ltv, 2)}</td>
            <td className="vp-basis">contribution × orders × months</td></tr>
          <tr className="vp-total"><td>LTV : CAC</td>
            <td className={"vp-n" + (out.ratio < 3 ? " vp-negt" : "")}>{out.ratio.toFixed(1)}×</td>
            <td className="vp-basis">{out.ratio >= 3 ? "healthy" : out.ratio >= 1 ? "thin" : "unsustainable"}</td></tr>
          <tr><td>CAC payback</td><td className="vp-n">{out.payback.toFixed(1)} months</td>
            <td className="vp-basis">{out.payback <= 3 ? "recovers inside a quarter" : "slow to recover"}</td></tr>
        </tbody></table></div>
      )}
    </section>
  );
}

export function DebtCapacity({ m }: { m: Model }) {
  const [amount, setAmount] = useState("");
  const [apr, setApr] = useState("11.5");
  const [term, setTerm] = useState("84");
  const [out, setOut] = useState<null | { error: string } | {
    payment: number; annual: number; interest: number; dscr: number;
    multiple: number | null; balance: number[];
  }>(null);

  const compute = () => {
    const P = Number(amount), rate = Number(apr) / 100, n = Number(term);
    if (!(P > 0 && n > 0 && rate >= 0)) {
      setOut({ error: "Enter a loan amount, rate and term." });
      return;
    }
    const r = rate / 12;
    const payment = r > 0 ? (P * r) / (1 - Math.pow(1 + r, -n)) : P / n;
    const annual = payment * 12;
    const balance: number[] = [];
    let b = P;
    for (let i = 1; i <= Math.min(n, m.horizon); i++) {
      b = Math.max(0, b - (payment - b * r));
      balance.push(b);
    }
    setOut({ payment, annual, interest: payment * n - P,
      dscr: annual > 0 ? m.y1Ebitda / annual : 0,
      multiple: m.y1Ebitda > 0 ? P / m.y1Ebitda : null, balance });
  };

  return (
    <section className="vp-panel">
      <div className="vp-phead">
        <div><h3>Debt capacity — payment, DSCR and paydown</h3>
          <p>Debt service is tested against projected EBITDA, so the answer reflects this
            plan rather than a general rule.</p></div>
        <span className="vp-chip">Needs input</span>
      </div>
      <div className="vp-lockgrid">
        <label>Loan amount
          <input type="number" min="0" step="1000" placeholder={`e.g. ${Math.round(m.fundingGap) || 40000}`}
            value={amount} onChange={e => setAmount(e.target.value)} /></label>
        <label>Interest rate (APR %)
          <input type="number" min="0" step="0.1" value={apr} onChange={e => setApr(e.target.value)} /></label>
        <label>Term (months)
          <input type="number" min="6" step="6" value={term} onChange={e => setTerm(e.target.value)} /></label>
      </div>
      <button className="vp-btn" type="button" onClick={compute}>Calculate debt service</button>
      {out && "error" in out && <p className="vp-note vp-note-bad">{out.error}</p>}
      {out && !("error" in out) && (
        <>
          <div className="vp-tblwrap"><table><tbody>
            <tr><td>Monthly payment</td><td className="vp-n">{fmtMoney(out.payment, 2)}</td></tr>
            <tr><td>Annual debt service</td><td className="vp-n">{fmtMoney(out.annual)}</td></tr>
            <tr><td>Total interest over term</td><td className="vp-n">{fmtMoney(out.interest)}</td></tr>
            <tr><td>Year 1 EBITDA</td>
              <td className={"vp-n" + (m.y1Ebitda < 0 ? " vp-negt" : "")}>{fmtMoney(m.y1Ebitda)}</td></tr>
            <tr className="vp-total"><td>DSCR (year 1)</td>
              <td className={"vp-n" + (out.dscr < 1.25 ? " vp-negt" : "")}>{out.dscr.toFixed(2)}×</td></tr>
            <tr><td>Debt / EBITDA</td>
              <td className="vp-n">{out.multiple === null ? "n/a — EBITDA negative" : out.multiple.toFixed(2) + "×"}</td></tr>
          </tbody></table></div>
          <p className={"vp-note" + (out.dscr >= 1.25 ? "" : " vp-note-bad")}>
            {out.dscr >= 1.25
              ? <><b>Projected cash flow supports this debt.</b> A DSCR of {out.dscr.toFixed(2)}× clears
                the 1.25× most lenders look for.</>
              : <><b>Projected cash flow does not comfortably support this debt.</b> A DSCR
                of {out.dscr.toFixed(2)}× is below the 1.25× lenders typically require. Year-one EBITDA
                of {fmtMoney(m.y1Ebitda)} against {fmtMoney(out.annual)} of annual debt service leaves
                little margin{m.fundingGap > 0 ? ", and the first-year cash trough is not the moment to add a fixed payment" : ""}.</>}
          </p>
          <LineChart labels={out.balance.map((_, i) => "M" + (i + 1))} height={190}
            ariaLabel="Remaining loan balance by month"
            series={[{ name: "Loan balance", color: S2, data: out.balance }]} />
        </>
      )}
    </section>
  );
}
