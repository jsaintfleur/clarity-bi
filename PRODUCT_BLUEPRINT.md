# Clarity BI — Product Blueprint

## A. Product vision

Clarity BI is a decision-intelligence operating system for organizations with 1–250 employees. It turns fragmented financial, commercial, customer, and operating data into a weekly management loop: **Monitor → Diagnose → Forecast → Decide → Act**. It is not an autonomous decision-maker; every conclusion exposes evidence, formulas, assumptions, confidence, freshness, and source lineage.

## B. Primary user personas

- **Owner / founder:** needs a five-minute, plain-language view of health, cash, risk, and priorities.
- **Finance lead / fractional CFO:** needs reconciled statements, variance analysis, forecasts, scenarios, and exportable management reporting.
- **Functional manager:** needs scoped revenue, customer, workforce, or operational drivers and actions.
- **Advisor / consultant:** needs governed, multi-client analysis with transparent assumptions and audit history.

## C. Information architecture

The primary navigation stays deliberately compact: Overview, Finance, Revenue, Customers, Operations, Planning, and Data. Alerts, reports, goals, metric definitions, and the AI advisor appear contextually instead of becoming top-level clutter. The overview follows the management sequence: brief → health → KPIs → change drivers → risks/actions → outlook → advisor.

## D. MVP vs future features

**MVP:** organization and role model; CSV/XLSX import; connector contracts; executive command center; finance/revenue/customer/expense/cash views; metric registry and lineage; A/R aging; health score; simple forecast; scenarios; recommendations; management report; grounded advisor interface.

**Later:** live accounting/payment/CRM connectors; marketing attribution; workforce and industry packs; benchmarking; advanced report builder; anomaly models; higher-order forecasting; approval workflows; mobile companion.

## E. KPI framework

Every metric record has: ID, label, business definition, formula, numerator, denominator, unit, grain, period, source, owner, target, thresholds, freshness SLA, and version. MVP executive metrics are revenue, gross profit/margin, operating and net profit/margin, cash, operating cash flow, A/R and A/P, active customers, average contract value, payroll ratio, and runway. Each UI value includes at least one comparison and supports “How calculated?” and “View source.”

Health is a transparent weighted summary, never a scientific claim: revenue 20%, profitability 20%, cash/liquidity 20%, customers 15%, cost efficiency 10%, operations 10%, risk 5%. Dimension scores are capped 0–100 against explicit target bands; missing dimensions are excluded and weights renormalized.

## F. Canonical data model

Tenant-scoped dimensions: `dim_date`, `dim_customer`, `dim_offering`, `dim_employee`, `dim_vendor`, `dim_location`, `dim_account`, `dim_channel`, `dim_project`. Facts: `fact_journal_entry`, `fact_revenue`, `fact_expense`, `fact_invoice`, `fact_payment`, `fact_pipeline`, `fact_marketing`, `fact_payroll`, `fact_target`, `fact_forecast`, `fact_scenario`. Governance entities: `metric_definition`, `source_connection`, `sync_run`, `data_quality_issue`, `account_mapping`, `recommendation`, `audit_event`.

All rows carry `tenant_id`; financial facts preserve source IDs, source timestamps, currencies, posting state, ingestion run, and mapping version. Curated marts serve the UI; raw source records remain immutable.

## G. Integration strategy

Connectors implement authorize, discover, incremental-sync, normalize, validate, reconcile, and health-check contracts. OAuth credentials live in a secrets manager. Imports stage raw rows, preview mappings, validate, and require reconciliation before publishing. Initial adapters prioritize QuickBooks, Xero, Stripe, HubSpot, Shopify, Gusto, CSV, and XLSX. Syncs are idempotent and cursor-based, with retries, dead-letter handling, and visible freshness/coverage.

## H. AI advisor architecture

The advisor uses a semantic metric layer and governed analysis tools, not direct unrestricted SQL. Flow: classify question → resolve tenant/period/filters → create query plan → call metric, driver, forecast, or scenario services → validate totals → compose response. Output sections are Conclusion, Evidence, Calculation, Assumptions, Confidence, and Suggested action. Claims carry one of: Observed, Calculated, Forecast, Assumption, Recommendation. Missing evidence yields “insufficient information.” Citations deep-link to filtered analyses and lineage.

## I. Forecasting architecture

A model router compares seasonal naive, moving average, exponential smoothing, and linear trend using rolling-origin backtests. It selects the simplest model within a practical accuracy tolerance. MAE, RMSE, MAPE (only where denominators are safe), and bias are stored by series and horizon. Forecasts show method, training window, refresh time, prediction interval, material assumptions, and fallback status. Complex methods are opt-in only after sufficient history and measurable uplift.

## J. Scenario engine

Scenarios are versioned sets of assumptions applied to a baseline forecast. Inputs include revenue/volume/price, gross margin, hiring and ramp, operating costs, working-capital timing, and one-time investments. The deterministic engine recalculates P&L, cash, runway, break-even, and covenant/target headroom monthly. Scenarios preserve units and effective dates, prevent double counting, support side-by-side comparison, and never overwrite actuals.

## K. UX / design system

Visual direction: calm, editorial financial software—warm ivory canvas, near-black ink, moss green for healthy movement, amber for watch items, and restrained red for material risk. Dense cards use hierarchy rather than decoration. Tabular numerals, small comparison labels, subtle borders, keyboard-visible focus, 44px targets, reduced-motion support, and WCAG AA contrast are defaults. Charts always state metric, period, unit, source, and an accessible prose takeaway.

## L. Security architecture

Tenant isolation is enforced in service authorization and database row policies. Roles are Owner, Executive, Finance, Sales, Manager, and Consultant with explicit grants and scoped client access. Controls include managed OAuth, envelope encryption, TLS, secure sessions, MFA-ready identity, rate limits, audit logs, signed exports, key rotation, dependency scanning, backups, retention policies, and incident playbooks. Sensitive values are excluded from logs and AI prompts by policy.

## M. Technical stack

Frontend: React, TypeScript, Next-compatible App Router, Tailwind/CSS primitives, and accessible headless components. Services: FastAPI/Python for ingestion and analytics; TypeScript edge/BFF for session-aware delivery. Data: PostgreSQL with row-level security; object storage for raw files; DuckDB/Polars for import and analytical jobs; Redis/queue for sync orchestration. Models use statsmodels/scikit-learn after simple baselines. The first prototype is a client-rendered, Cloudflare-compatible product surface with clearly marked demo data.

## N. Testing strategy

Golden-data regression tests cover statements, margin, aging, cash runway, targets, scenario propagation, and reconciliation. Contract tests cover each connector and schema version. Authorization tests attempt cross-tenant access for every route. Forecast tests check leakage, backtesting, intervals, and fallbacks. UI tests cover filters, keyboard access, formula drawers, scenarios, reports, empty/error/stale states, and responsive layouts. Production readiness includes load, recovery, dependency, and accessibility testing.

## O. Data governance

Metric owners approve definitions and version changes. Source lineage is preserved from displayed aggregate to source record. Sync freshness, mapping coverage, reconciliation differences, and data-quality exceptions are first-class. Corrections create new versions and audit events. Demo, observed, calculated, forecast, and assumed values are visually distinguishable. Retention, deletion, export, and AI-use policies are tenant-configurable.

## P. Product roadmap

1. **Blueprint and design prototype:** architecture, semantic layer, executive experience, calculation fixtures.
2. **Foundation:** identity, tenants, RLS, import pipeline, metric registry, connector SDK.
3. **Executive MVP:** overview, financials, revenue, customers, expenses, cash, reconciliation, reports.
4. **Decision intelligence:** forecasts, health, goals, recommendation engine, scenarios and hiring/pricing tools.
5. **Advanced BI:** marketing, workforce, operations packs, benchmarking, report builder.
6. **Advisor and hardening:** grounded chat, evaluations, observability, security review, performance and accessibility.

## Q. Key risks

- **False confidence from poor source data:** gate publication on quality/reconciliation and expose freshness.
- **Metric-definition disputes:** governed registry, owners, versions, and calculation drill-down.
- **Cross-tenant exposure:** defense-in-depth authorization plus adversarial isolation tests.
- **Advice treated as guarantees:** claim labels, confidence, ranges, assumptions, and human approval.
- **Forecast overfitting:** simple baselines, backtesting, minimum-history rules, and no-forecast states.
- **Connector fragility:** adapter contracts, idempotency, observability, retries, and staged rollouts.
- **Dashboard overload:** progressive disclosure and a weekly decisions-first overview.
- **Scope risk:** deliver finance-centered MVP before industry and advanced-ML breadth.

## Initial product audit rubric

| Lens | Acceptance test |
|---|---|
| Owner | Health and top actions are clear within five minutes. |
| CFO | Totals reconcile; formulas, period, and lineage are inspectable. |
| Consultant | Recommendations connect evidence, impact, confidence, assumptions, and risk. |
| Data scientist | Forecast selection and uncertainty are defensible. |
| BI engineer | Metrics are governed, tenant-scoped, and reusable. |
| UX | Dense information remains legible, accessible, and responsive. |
| Security | No route or query can cross tenant boundaries. |
| Product | Every visible element supports monitoring, diagnosis, forecasting, deciding, or acting. |
