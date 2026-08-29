"use client";

import { useMemo, useState } from "react";

type IndustryKey = "consulting" | "food" | "ecommerce" | "home" | "beauty" | "saas";

const industries = {
  consulting: { name:"Consulting & professional services", model:"Service", icon:"CS", price:2500, variable:375, fixed:4200, target:20000, margin:85, runway:6, label:"client engagements", offer:"Strategy Sprint", second:"Monthly Advisory", secondPrice:1800, channel:"Founder-led outreach + referrals", allocation:[26,12,10,10,42], terms:["Billable utilization","Retainer","Scope of work","Client concentration"], milestones:["Interview 15 ideal clients","Sell 3 paid discovery sprints","Convert 2 clients to retainers","Build a referral engine"] },
  food: { name:"Food & beverage", model:"Brick & mortar", icon:"FB", price:18, variable:6.8, fixed:14800, target:42000, margin:62, runway:4, label:"orders", offer:"Core Order", second:"Catering Package", secondPrice:480, channel:"Local discovery + repeat visits", allocation:[34,18,16,8,24], terms:["Prime cost","Average ticket","Food cost %","Table / order turns"], milestones:["Validate menu with 50 paid orders","Secure permits and commissary","Reach 35 daily orders","Build 25% repeat-customer rate"] },
  ecommerce: { name:"E-commerce & retail", model:"Online", icon:"EC", price:74, variable:31, fixed:7600, target:30000, margin:58, runway:5, label:"orders", offer:"Hero Product", second:"Premium Bundle", secondPrice:129, channel:"Content + paid acquisition", allocation:[38,20,12,15,15], terms:["Average order value","Landed cost","Inventory turns","ROAS"], milestones:["Test 3 offers before bulk inventory","Reach 100 paid orders","Prove CAC below $24","Build 20% returning-customer revenue"] },
  home: { name:"Home & field services", model:"Local service", icon:"HS", price:320, variable:96, fixed:9800, target:32000, margin:70, runway:5, label:"jobs", offer:"Standard Service", second:"Annual Care Plan", secondPrice:540, channel:"Local search + partnerships", allocation:[32,16,14,12,26], terms:["Job costing","Route density","Callback rate","Technician utilization"], milestones:["Complete licensing and insurance","Book first 20 jobs","Reach 4.7+ review score","Launch recurring care plan"] },
  beauty: { name:"Beauty, wellness & personal care", model:"Appointment", icon:"BW", price:125, variable:24, fixed:10500, target:26000, margin:81, runway:5, label:"appointments", offer:"Signature Session", second:"Monthly Membership", secondPrice:169, channel:"Local social + referrals", allocation:[25,20,14,10,31], terms:["Chair / room utilization","Rebooking rate","Retail attachment","No-show rate"], milestones:["Pre-book 25 founding clients","Open with 40% calendar utilization","Reach 60% rebooking","Launch membership offer"] },
  saas: { name:"Software & digital product", model:"Subscription", icon:"SA", price:79, variable:12, fixed:16500, target:39500, margin:85, runway:9, label:"subscriptions", offer:"Pro Subscription", second:"Team Plan", secondPrice:249, channel:"Product-led + founder sales", allocation:[46,12,8,14,20], terms:["MRR","Activation","Logo churn","LTV:CAC"], milestones:["Interview 25 target users","Ship concierge MVP","Reach 20 paying accounts","Prove 90-day retention"] },
} as const;

const allocationLabels = ["Build / equipment","Brand & launch","Legal & setup","Sales tests","Cash reserve"];
const colors = ["#18392b","#3e7158","#79a087","#d39c4a","#e8dcc6"];

const money = (n:number) => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0}).format(n);

export default function Home(){
  const [built,setBuilt]=useState(false);
  const [idea,setIdea]=useState("A premium mobile coffee and breakfast concept for busy office districts");
  const [industry,setIndustry]=useState<IndustryKey>("food");
  const [investment,setInvestment]=useState(75000);
  const [location,setLocation]=useState("New York, NY");
  const [commitment,setCommitment]=useState("Full-time founder");
  const [funding,setFunding]=useState("Self-funded");
  const [price,setPrice]=useState(industries.food.price);
  const [variable,setVariable]=useState(industries.food.variable);
  const [fixed,setFixed]=useState(industries.food.fixed);
  const [month,setMonth]=useState(1);
  const [active,setActive]=useState("Game plan");

  const preset=industries[industry];
  function chooseIndustry(key:IndustryKey){setIndustry(key);setPrice(industries[key].price);setVariable(industries[key].variable);setFixed(industries[key].fixed)}
  const calc=useMemo(()=>{
    const contribution=Math.max(1,price-variable);
    const breakEven=Math.ceil(fixed/contribution);
    const breakEvenSales=breakEven*price;
    const targetUnits=Math.ceil(preset.target/price);
    const profit=preset.target-targetUnits*variable-fixed;
    const annual=preset.target*12;
    const runway=investment/(fixed+Math.max(0,targetUnits*variable*.25));
    return {contribution,breakEven,breakEvenSales,targetUnits,profit,annual,runway};
  },[price,variable,fixed,preset,investment]);
  const ramp=[.12,.20,.31,.44,.58,.72,.84,.93,1,1.05,1.1,1.15].map(x=>Math.round(preset.target*x));

  if(!built) return <main className="landing">
    <header className="landing-nav"><div className="brand"><span>V</span><b>VenturePath</b></div><div className="nav-note">From idea to investable plan</div><button className="quiet">Sign in</button></header>
    <section className="hero">
      <div className="hero-copy"><div className="eyebrow">BUSINESS LAUNCH INTELLIGENCE</div><h1>Turn your idea into a business <em>worth betting on.</em></h1><p>Tell us what you want to build. We’ll shape the economics, milestones, sales targets, and funding story into a practical launch path.</p><div className="proof"><span><b>01</b> Define the idea</span><span><b>02</b> Pressure-test the numbers</span><span><b>03</b> Build the path</span></div><blockquote>“Know your numbers. Know your customer. Know exactly what you’re asking for.”<small>— The investor mindset</small></blockquote></div>
      <form className="intake" onSubmit={e=>{e.preventDefault();setBuilt(true)}}><div className="intake-head"><span>01 / 04</span><div><b>Build your venture profile</b><small>About 2 minutes · editable anytime</small></div></div>
        <label className="idea-label">What’s the business idea?<textarea value={idea} onChange={e=>setIdea(e.target.value)} rows={3}/><small>One sentence is enough. Focus on who it serves and what it delivers.</small></label>
        <fieldset><legend>Choose the closest industry</legend><div className="industry-grid">{Object.entries(industries).map(([key,item])=><button type="button" className={industry===key?"selected":""} key={key} onClick={()=>chooseIndustry(key as IndustryKey)}><span>{item.icon}</span>{item.name}</button>)}</div></fieldset>
        <div className="input-row"><label>Starting investment<div className="money-input"><span>$</span><input type="number" min="1000" step="1000" value={investment} onChange={e=>setInvestment(Number(e.target.value))}/></div></label><label>Launch market<input value={location} onChange={e=>setLocation(e.target.value)}/></label></div>
        <div className="input-row"><label>Founder commitment<select value={commitment} onChange={e=>setCommitment(e.target.value)}><option>Full-time founder</option><option>Starting part-time</option><option>Team of 2+</option></select></label><label>Funding approach<select value={funding} onChange={e=>setFunding(e.target.value)}><option>Self-funded</option><option>Seeking a loan</option><option>Seeking investors</option><option>Not sure yet</option></select></label></div>
        <div className="assumption-note"><b>Planning mode</b><p>Industry defaults create a starting hypothesis—not a promise. You’ll see and edit every assumption.</p></div><button className="build" type="submit">Build my business game plan <span>→</span></button>
      </form>
    </section>
    <footer className="landing-foot"><span>Planning framework informed by SBA startup and break-even guidance.</span><a href="https://www.sba.gov/counseling/plan-your-business/" target="_blank" rel="noreferrer">Methodology & sources ↗</a></footer>
  </main>;

  return <main className="product">
    <aside className="side"><div className="brand inverse"><span>V</span><b>VenturePath</b></div><div className="venture"><span>{preset.icon}</span><div><b>{idea.split(" ").slice(0,3).join(" ")}</b><small>{preset.name}</small></div><button>⌄</button></div><nav>{["Game plan","Economics","Offer & pricing","Go-to-market","Launch path","Pitch room"].map((x,i)=><button className={active===x?"active":""} key={x} onClick={()=>setActive(x)}><span>0{i+1}</span>{x}</button>)}</nav><div className="side-lower"><div className="readiness"><span>VENTURE READINESS</span><div><b>68</b><small>/ 100</small></div><i><em style={{width:"68%"}}/></i><p>Promising concept. Unit economics need validation.</p></div><button onClick={()=>setBuilt(false)}>← Edit venture inputs</button></div></aside>
    <section className="workspace-main"><header className="top"><div><span className="crumb">My ventures /</span> Launch game plan</div><div><button className="outline">Share with advisor</button><button className="primary">Export investor brief</button><span className="avatar">LM</span></div></header>
      <div className="workspace-body">
        <div className="demo"><b>PLANNING ESTIMATE</b> Numbers below are editable assumptions for decision support—not forecasts or guarantees.<button>How estimates work</button></div>
        <div className="title-row"><div><span className="eyebrow">YOUR BUSINESS GAME PLAN</span><h1>{idea}</h1><p>{preset.name} · {location} · {commitment} · {funding}</p></div><div className="ask-box"><span>Starting capital</span><b>{money(investment)}</b><small>Founder input</small></div></div>

        {active!=="Game plan"&&<section className="module-intro"><span className="eyebrow">{active.toUpperCase()}</span><h2>{active} workbench</h2><p>This section is connected to the same editable economics. Use the Game plan for the complete founder view.</p><button onClick={()=>setActive("Game plan")}>Return to game plan</button></section>}
        {active==="Game plan"&&<>
        <section className="thesis panel"><div className="section-title"><div><span className="eyebrow">THE INVESTMENT THESIS</span><h2>Your business in investor language</h2></div><span className="tag">DRAFT 01</span></div><div className="thesis-grid"><div><small>THE CUSTOMER</small><b>Time-conscious local buyers</b><p>People in {location} seeking a convenient, credible {preset.model.toLowerCase()} experience.</p></div><div><small>THE PROBLEM</small><b>Current options waste time or compromise quality</b><p>Your validation task is to prove this pain is frequent and worth paying to solve.</p></div><div><small>THE SOLUTION</small><b>{idea}</b><p>A focused first offer before expanding the product line.</p></div><div><small>THE MONEY ENGINE</small><b>{money(price)} average sale · {Math.round((price-variable)/price*100)}% contribution margin</b><p>{preset.channel} drives initial demand.</p></div></div></section>

        <div className="kpi-row"><article><span>Monthly break-even</span><b>{money(calc.breakEvenSales)}</b><small>{calc.breakEven.toLocaleString()} {preset.label}</small></article><article><span>Base sales target</span><b>{money(preset.target)}</b><small>{calc.targetUnits.toLocaleString()} {preset.label} / month</small></article><article><span>Target operating profit</span><b>{money(calc.profit)}</b><small>{(calc.profit/preset.target*100).toFixed(1)}% operating margin</small></article><article><span>Capital coverage</span><b>{calc.runway.toFixed(1)} mo</b><small>before target sales support</small></article></div>

        <div className="two-col"><section className="panel capital"><div className="section-title"><div><span className="eyebrow">USE OF FUNDS</span><h2>Put every dollar to work</h2></div><button>Edit allocation</button></div><div className="donut-wrap"><div className="donut" style={{background:`conic-gradient(${preset.allocation.map((v,i)=>`${colors[i]} ${preset.allocation.slice(0,i).reduce((a,b)=>a+b,0)}% ${preset.allocation.slice(0,i+1).reduce((a,b)=>a+b,0)}%`).join(",")})`}}><div><b>{money(investment)}</b><span>startup capital</span></div></div><div className="allocation">{preset.allocation.map((v,i)=><div key={i}><i style={{background:colors[i]}}/><span>{allocationLabels[i]}</span><b>{money(investment*v/100)}</b><small>{v}%</small></div>)}</div></div><p className="insight"><span>!</span><b>Founder check:</b> The plan protects {preset.allocation[4]}% as reserve. Avoid spending runway on polished branding before demand is proven.</p></section>
          <section className="panel unit"><div className="section-title"><div><span className="eyebrow">UNIT ECONOMICS</span><h2>Does each sale make money?</h2></div><span className="status">INVESTABLE LOGIC</span></div><div className="unit-flow"><div><span>Average selling price</span><label>$<input value={price} type="number" onChange={e=>setPrice(Number(e.target.value))}/></label></div><b>−</b><div><span>Variable cost / sale</span><label>$<input value={variable} type="number" onChange={e=>setVariable(Number(e.target.value))}/></label></div><b>=</b><div className="answer"><span>Contribution / sale</span><strong>{money(calc.contribution)}</strong></div></div><div className="margin-bar"><div><span>CONTRIBUTION MARGIN</span><b>{Math.round(calc.contribution/price*100)}%</b></div><i><em style={{width:`${Math.min(100,calc.contribution/price*100)}%`}}/></i><small>Your editable model · industry planning starting point: ~{preset.margin}%</small></div><div className="fixed"><span>Monthly fixed operating costs</span><label>$<input value={fixed} type="number" onChange={e=>setFixed(Number(e.target.value))}/></label></div><p className="formula">Break-even = Fixed costs ÷ (Price − variable cost) = <b>{calc.breakEven.toLocaleString()} {preset.label}</b></p></section></div>

        <section className="panel ramp"><div className="section-title"><div><span className="eyebrow">THE SALES CLIMB</span><h2>Your first-year revenue path</h2></div><div className="scenario-tabs"><button className="active">Base case</button><button>Conservative</button><button>Upside</button></div></div><div className="ramp-chart"><div className="y-axis"><span>{money(preset.target)}</span><span>{money(preset.target/2)}</span><span>$0</span></div><div className="bars">{ramp.map((v,i)=><button onClick={()=>setMonth(i+1)} className={month===i+1?"chosen":""} key={i}><span>{money(v)}</span><i style={{height:`${v/(preset.target*1.15)*100}%`}}/><small>M{i+1}</small></button>)}</div><div className="be-line" style={{bottom:`${Math.min(86,calc.breakEvenSales/(preset.target*1.15)*100)+22}%`}}><span>BREAK-EVEN {money(calc.breakEvenSales)}</span></div></div><div className="chart-foot"><div><span>YEAR 1 SALES</span><b>{money(ramp.reduce((a,b)=>a+b,0))}</b></div><div><span>EXIT MONTHLY RUN RATE</span><b>{money(ramp[11])}</b></div><div><span>ESTIMATED BREAK-EVEN MONTH</span><b>Month {Math.max(1,ramp.findIndex(x=>x>=calc.breakEvenSales)+1)}</b></div><p><span>Selected M{month}</span> Target {money(ramp[month-1])} · {Math.ceil(ramp[month-1]/price)} {preset.label}</p></div></section>

        <div className="two-col lower"><section className="panel offers"><div className="section-title"><div><span className="eyebrow">OFFER LADDER</span><h2>What you sell first</h2></div><button>+ Add offer</button></div><article><span className="offer-num">01</span><div><b>{preset.offer}</b><small>Core acquisition offer</small></div><strong>{money(price)}</strong><em>Launch first</em></article><article><span className="offer-num">02</span><div><b>{preset.second}</b><small>Higher-value / recurring offer</small></div><strong>{money(preset.secondPrice)}</strong><em>After validation</em></article><div className="mix"><span>Suggested revenue mix</span><div><i style={{width:"72%"}}/><em style={{width:"28%"}}/></div><small>72% core · 28% expansion</small></div></section>
          <section className="panel shark"><div className="section-title"><div><span className="eyebrow">THE SHARK VIEW</span><h2>Would an investor lean in?</h2></div><b className="score">68</b></div>{[["Problem clarity",82],["Unit economics",76],["Market evidence",42],["Founder-market fit",74],["Go-to-market proof",38]].map(([x,v])=><div className="score-row" key={x as string}><span>{x}</span><i><em style={{width:`${v}%`}}/></i><b>{v}</b></div>)}<div className="verdict"><b>THE VERDICT</b><p>Interesting economics, but the business is not investor-ready until customers prove demand. Your next currency is evidence—not a bigger deck.</p></div></section></div>

        <section className="panel roadmap"><div className="section-title"><div><span className="eyebrow">90-DAY LAUNCH PATH</span><h2>From concept to traction</h2></div><button>View full checklist</button></div><div className="roadmap-grid">{preset.milestones.map((x,i)=><article key={x}><span>0{i+1}</span><small>{["DAYS 1–14","DAYS 15–30","DAYS 31–60","DAYS 61–90"][i]}</small><h3>{x}</h3><p>{["Evidence before expense. Document the customer language you hear.","Charge real money; compliments are not market validation.","Track conversion, contribution, and delivery quality every week.","Scale only the channel and offer with measured traction."][i]}</p><div><i/><b>{i===0?"Ready to start":"Locked by prior milestone"}</b></div></article>)}</div></section>

        <section className="terms"><div><span className="eyebrow">KNOW THE LANGUAGE</span><h2>Terms that matter in {preset.name}</h2></div>{preset.terms.map(x=><button key={x}>{x}<span>＋</span></button>)}</section>
        </>}
        <footer className="sources"><b>PLANNING SOURCES</b><p>Break-even formula and startup-cost structure follow U.S. Small Business Administration guidance. Industry and market research should be refined with Census NAICS/SUSB data and local primary research. Labor assumptions should use current BLS compensation data. All model values remain founder-editable.</p><div><a href="https://www.sba.gov/counseling/plan-your-business/" target="_blank" rel="noreferrer">SBA planning guidance ↗</a><a href="https://www.census.gov/econ/overview/susb.html" target="_blank" rel="noreferrer">Census SUSB ↗</a><a href="https://www.bls.gov/ecec/home.htm" target="_blank" rel="noreferrer">BLS compensation ↗</a></div></footer>
      </div>
    </section>
  </main>
}
