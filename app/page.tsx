"use client";
/* eslint-disable jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions, jsx-a11y/no-noninteractive-element-interactions */

import { useMemo, useState } from "react";

type Nav = "Overview" | "Finance" | "Revenue" | "Customers" | "Operations" | "Planning" | "Data";

const metrics = [
  { label: "Revenue", value: "$428.5K", change: "+8.7%", note: "vs last month", tone: "up", target: "97% of target", spark: [35,42,40,48,51,56,63,69] },
  { label: "Gross margin", value: "41.2%", change: "−2.3 pts", note: "vs last month", tone: "down", target: "Target 43.0%", spark: [70,72,68,66,63,61,58,56] },
  { label: "Net profit", value: "$42.8K", change: "+4.1%", note: "vs last month", tone: "up", target: "10.0% margin", spark: [39,37,45,42,48,51,50,55] },
  { label: "Cash balance", value: "$521.2K", change: "+$11.2K", note: "net change", tone: "up", target: "5.8 mo coverage", spark: [52,48,55,58,54,60,63,65] },
];

const monthlyRevenue = [268, 284, 301, 297, 325, 343, 338, 365, 382, 390, 394, 428];

function TinySpark({ values }: { values: number[] }) {
  const max = Math.max(...values);
  return <div className="spark" aria-label={`Trend from ${values[0]} to ${values.at(-1)}`}>
    {values.map((v, i) => <i key={i} style={{ height: `${Math.max(14, (v / max) * 100)}%` }} />)}
  </div>;
}

function Chart({ values, forecast = false }: { values: number[]; forecast?: boolean }) {
  const max = Math.max(...values) * 1.12;
  return <div className="chart" aria-label="Monthly revenue increased from $268K to $428K over the last twelve months">
    <div className="axis"><span>$450K</span><span>$300K</span><span>$150K</span><span>$0</span></div>
    <div className="columns">
      {values.map((v, i) => <div className="column-wrap" key={i}><div className={`column ${forecast && i > 8 ? "forecast" : ""}`} style={{ height: `${(v/max)*100}%` }}><b>{i === values.length-1 ? `$${v}K` : ""}</b></div><span>{["Sep","Oct","Nov","Dec","Jan","Feb","Mar","Apr","May","Jun","Jul","Aug"][i]}</span></div>)}
    </div>
  </div>;
}

export default function Home() {
  const [nav, setNav] = useState<Nav>("Overview");
  const [period, setPeriod] = useState("August 2026");
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [formulaOpen, setFormulaOpen] = useState(false);
  const [scenarioOpen, setScenarioOpen] = useState(false);
  const [revenueShift, setRevenueShift] = useState(-15);
  const [payrollShift, setPayrollShift] = useState(8);
  const [question, setQuestion] = useState("Can we afford to hire another account manager?");
  const [answer, setAnswer] = useState(false);

  const scenario = useMemo(() => {
    const revenue = 428500 * 12 * (1 + revenueShift/100);
    const payroll = 115000 * 12 * (1 + payrollShift/100);
    const profit = revenue * .412 - payroll - 495000;
    return { revenue, profit, margin: profit/revenue*100, runway: Math.max(2.1, 5.8 + revenueShift*.09 - payrollShift*.035) };
  }, [revenueShift, payrollShift]);

  const showPlaceholder = nav !== "Overview";

  return <main className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span>C</span><strong>Clarity</strong></div>
      <div className="workspace"><div className="avatar">NS</div><div><strong>Northstar Studio</strong><span>Demo workspace</span></div><button aria-label="Switch workspace">⌄</button></div>
      <nav aria-label="Primary navigation">
        {["Overview","Finance","Revenue","Customers","Operations","Planning","Data"].map((item) => <button key={item} className={nav === item ? "active" : ""} onClick={() => setNav(item as Nav)}><span className="nav-icon">{item.slice(0,1)}</span>{item}{item === "Data" && <em>3</em>}</button>)}
      </nav>
      <div className="side-bottom"><button><span className="nav-icon">?</span>Help center</button><button><span className="nav-icon">⚙</span>Settings</button><div className="user"><div className="avatar pale">LM</div><div><strong>Lena Morgan</strong><span>Owner</span></div><button aria-label="User menu">•••</button></div></div>
    </aside>

    <section className="main-stage">
      <header className="topbar"><div className="crumb">Northstar Studio <span>/</span> {nav}</div><div className="top-actions"><button className="search">⌕ <span>Search anything</span><kbd>⌘ K</kbd></button><button className="icon-btn" aria-label="Notifications">♢<i /></button><button className="ask" onClick={() => setAdvisorOpen(true)}>✦ Ask Clarity</button></div></header>

      {showPlaceholder ? <div className="placeholder">
        <span className="overline">{nav} workspace</span><h1>{nav} intelligence</h1><p>This prototype keeps the executive decision loop primary. The full blueprint defines the governed {nav.toLowerCase()} module and its source-backed drill-downs.</p><button onClick={() => setNav("Overview")}>Return to command center</button>
      </div> : <div className="content">
        <div className="demo-banner"><strong>DEMO DATA</strong><span>Illustrative Northstar Studio dataset · not connected to a production source</span><button>View data notes</button></div>
        <div className="page-head"><div><p className="kicker">SATURDAY, AUGUST 29</p><h1>Good morning, Lena.</h1><p>Your business is healthy, with <strong>three items</strong> requiring attention.</p></div><div className="filters"><button className="filter">All locations⌄</button><select value={period} onChange={e => setPeriod(e.target.value)} aria-label="Reporting period"><option>August 2026</option><option>July 2026</option><option>Q3 2026</option></select><button className="more" aria-label="More options">•••</button></div></div>

        <section className="brief card"><div className="brief-main"><div className="section-label"><span className="signal">✦</span><div><b>MANAGEMENT BRIEF</b><small>Generated from your latest data</small></div></div><p>Revenue increased <strong>8.7%</strong> this month, led by Strategy Retainers and three new enterprise accounts. Gross margin declined <strong>2.3 points</strong> as contractor costs grew faster than revenue. Cash remains healthy, though receivables over 60 days rose <strong>21%</strong>.</p><div className="brief-links"><button>View full analysis →</button><span>Updated 8 min ago</span></div></div><div className="focus"><b>RECOMMENDED FOCUS</b><ol><li><span>1</span><div>Collect overdue receivables<small>$36.2K potential cash impact</small></div></li><li><span>2</span><div>Review contractor utilization<small>Costs up 18% vs revenue +9%</small></div></li><li><span>3</span><div>Investigate Service Line B margin<small>Down 9 points since May</small></div></li></ol></div></section>

        <div className="summary-row">
          <section className="health card"><div className="card-head"><div><span className="overline">BUSINESS HEALTH</span><h2>82 <small>/ 100</small></h2></div><span className="healthy">● Healthy</span></div><div className="health-grid">{[["Revenue",91],["Profitability",76],["Cash & liquidity",88],["Customers",83],["Operations",74],["Risk",79]].map(([label,val]) => <div key={label as string}><span>{label}</span><div><i style={{width:`${val}%`}} /></div><b>{val}</b></div>)}</div><button className="text-btn">How this score works →</button></section>
          <section className="outlook card"><div className="card-head"><div><span className="overline">30-DAY OUTLOOK</span><h3>Revenue forecast</h3></div><span className="confidence">76% confidence</span></div><div className="forecast-value"><strong>$445K–$472K</strong><span>Expected next month</span></div><div className="range"><i /><b style={{left:"48%"}} /><em style={{left:"65%"}} /></div><div className="range-label"><span>$410K</span><strong>Base $458K</strong><span>$490K</span></div><p>Seasonal trend with a ±$13K prediction interval.</p><button className="text-btn">View forecast & method →</button></section>
        </div>

        <section className="metrics-grid">{metrics.map((m) => <article className="metric card" key={m.label}><div className="metric-label"><span>{m.label}</span><button onClick={() => setFormulaOpen(true)} aria-label={`Explain ${m.label}`}>ⓘ</button></div><strong>{m.value}</strong><div className="metric-bottom"><div><b className={m.tone}>{m.change}</b><span>{m.note}</span><small>{m.target}</small></div><TinySpark values={m.spark}/></div></article>)}</section>

        <div className="analysis-grid">
          <section className="performance card"><div className="card-head"><div><span className="overline">PERFORMANCE</span><h3>Revenue & profit trend</h3></div><div className="legend"><span><i className="rev"/>Revenue</span><span><i className="profit"/>Net profit</span><button>12 months⌄</button></div></div><Chart values={monthlyRevenue}/><div className="chart-note"><span>↗</span><p><strong>Revenue is 13% above the 12-month average.</strong><br/>Profit growth is lagging revenue growth by 4.6 points.</p><button>Explore drivers →</button></div></section>
          <section className="attention card"><div className="card-head"><div><span className="overline">NEEDS ATTENTION</span><h3>Material risks & actions</h3></div><button>View all 7</button></div><div className="issues">
            <article><span className="severity high">HIGH</span><div><h4>Overdue receivables</h4><p>7 invoices are more than 60 days overdue.</p><div><strong>$36.2K</strong><small>potential cash impact</small></div><button>Review invoices →</button></div></article>
            <article><span className="severity medium">MED</span><div><h4>Margin compression</h4><p>Service Line B margin fell from 38% to 29%.</p><div><strong>−9 pts</strong><small>since May 2026</small></div><button>Diagnose margin →</button></div></article>
            <article><span className="severity medium">MED</span><div><h4>Customer concentration</h4><p>Acme Holdings now represents 18% of revenue.</p><div><strong>18%</strong><small>of monthly revenue</small></div><button>View customers →</button></div></article>
          </div></section>
        </div>

        <section className="drivers card"><div className="card-head"><div><span className="overline">WHAT CHANGED</span><h3>Revenue bridge · July to August</h3></div><button>View revenue analysis →</button></div><div className="bridge">{[["July revenue",390,"base"],["New customers",42,"positive"],["Expansion",18,"positive"],["Price",9,"positive"],["Lost customers",-21,"negative"],["Lower usage",-10,"negative"],["August revenue",428,"total"]].map(([label,value,tone]) => <div className="bridge-item" key={label as string}><strong>{Number(value)>0 && tone!=="base" && tone!=="total"?"+":""}${Math.abs(Number(value))}K</strong><div className={tone as string} style={{height: tone === "base" || tone === "total" ? "92px" : `${25+Math.abs(Number(value))*1.4}px`}}/><span>{label}</span></div>)}</div><p className="takeaway"><span>↗</span><strong>New customer revenue accounted for 72% of gross growth.</strong> Three enterprise wins more than offset two churned accounts.</p></section>
      </div>}
    </section>

    <button className="scenario-fab" onClick={() => setScenarioOpen(true)}>⌁ <span>What-if lab</span></button>

    {formulaOpen && <div className="overlay" onClick={() => setFormulaOpen(false)}><aside className="drawer formula-drawer" onClick={e => e.stopPropagation()}><button className="close" onClick={() => setFormulaOpen(false)}>×</button><span className="overline">METRIC DEFINITION</span><h2>Gross margin</h2><p className="definition">The share of revenue remaining after direct costs of delivering products and services.</p><div className="equation"><span>Gross profit</span><b>÷</b><span>Revenue</span><b>=</b><strong>41.2%</strong></div><div className="calculation"><div><span>Revenue</span><strong>$428,500</strong></div><div><span>Cost of services</span><strong>−$252,100</strong></div><div><span>Gross profit</span><strong>$176,400</strong></div></div><div className="lineage"><b>SOURCE LINEAGE</b><p>QuickBooks Online · Accounts 4000–4999 and 5000–5999</p><span>Period: August 1–29, 2026</span><span>Last synced: 8 minutes ago</span><span>Reconciliation difference: $0</span></div><button className="primary">Open metric details</button></aside></div>}

    {advisorOpen && <div className="overlay" onClick={() => setAdvisorOpen(false)}><aside className="drawer advisor" onClick={e => e.stopPropagation()}><button className="close" onClick={() => setAdvisorOpen(false)}>×</button><div className="advisor-title"><span>✦</span><div><h2>Ask Clarity</h2><p>Answers grounded in your business data</p></div></div><div className="suggestions"><button onClick={() => {setQuestion("Why did profit fall last month?");setAnswer(false)}}>Why did profit fall?</button><button onClick={() => {setQuestion("Can we afford to hire another account manager?");setAnswer(false)}}>Can we afford to hire?</button><button onClick={() => {setQuestion("What are our biggest risks?");setAnswer(false)}}>What are our biggest risks?</button></div><div className="question-box"><textarea value={question} onChange={e => {setQuestion(e.target.value);setAnswer(false)}}/><button onClick={() => setAnswer(true)}>Ask →</button></div>{answer ? <div className="ai-answer"><span className="claim calculated">CALCULATED</span><h3>Yes—with conditions.</h3><p>A $95K account manager would reduce projected year-end cash by approximately <strong>$112K</strong> while preserving an estimated <strong>5.1 months</strong> of operating-expense coverage.</p><div className="evidence"><b>EVIDENCE</b><span>Current cash: $521.2K</span><span>Monthly operating expense: $89.9K</span><span>Fully loaded monthly hire cost: $9.3K</span></div><div className="assumption"><b>ASSUMPTION</b><p>The hire starts October 1 and produces no incremental revenue during a 90-day ramp.</p></div><footer><span>Confidence: <strong>Moderate</strong></span><button onClick={() => {setAdvisorOpen(false);setScenarioOpen(true)}}>Model this decision →</button></footer></div> : <div className="advisor-empty"><span>✦</span><h3>Ask a management question</h3><p>I’ll show the conclusion, evidence, calculations, assumptions, and confidence.</p></div>}<p className="ai-footnote">Clarity can make mistakes. Verify important financial decisions.</p></aside></div>}

    {scenarioOpen && <div className="overlay" onClick={() => setScenarioOpen(false)}><aside className="drawer scenario" onClick={e => e.stopPropagation()}><button className="close" onClick={() => setScenarioOpen(false)}>×</button><span className="overline">WHAT-IF LAB</span><h2>Downside resilience</h2><p>Adjust assumptions to see a deterministic 12-month impact. Actuals are never changed.</p><label>Revenue change <strong>{revenueShift}%</strong><input type="range" min="-30" max="20" value={revenueShift} onChange={e => setRevenueShift(Number(e.target.value))}/></label><label>Payroll change <strong>+{payrollShift}%</strong><input type="range" min="0" max="25" value={payrollShift} onChange={e => setPayrollShift(Number(e.target.value))}/></label><div className="scenario-results"><div><span>Projected revenue</span><strong>${(scenario.revenue/1e6).toFixed(2)}M</strong></div><div><span>Projected profit</span><strong className={scenario.profit<0?"negative-text":""}>${Math.round(scenario.profit/1000)}K</strong></div><div><span>Net margin</span><strong>{scenario.margin.toFixed(1)}%</strong></div><div><span>Cash runway</span><strong>{scenario.runway.toFixed(1)} mo</strong></div></div><div className="assumption"><b>MODEL NOTE</b><p>Uses the current gross-margin rate and operating-cost baseline. Excludes financing, tax timing, and working-capital changes.</p></div><button className="primary">Save scenario</button></aside></div>}
  </main>;
}
