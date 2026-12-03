# ProcureShield Forge

**SaaS Vendor Procurement Risk, SOC2/DPA Evidence Freshness & Auto-Renewal Opt-Out Clock Gate for Atlassian Jira & Rovo**

Built for **Atlassian Codegeist 2026 — Track 2: Apps for Business Teams** (`$120,000` cash pool) + Best Rovo Agent / Skill, Best Rovo MCP Server, and Best Teamwork Graph bonus categories.

- **Live Standalone Preview (GitHub Pages):** https://cocvn157.github.io/procureshield-codegeist-2026/
- **HD Demo Video (Direct CDN):** https://cdn.jsdelivr.net/gh/cocvn157/procureshield-codegeist-2026@media/procureshield-demo.mp4
- **License:** MIT (`2026 Luu Quoc Trung (@cocvn157)`)

## Key Capabilities

1. **6-Gate Vendor & Contract Approval Engine (`src/engine/procurementEngine.ts`)**:
   - **SOC2 / ISO Evidence Freshness:** Audits `daysUntilExpiry`, signed bridge-letter extension runway, ISO 27001 certification, and open critical pen-test findings.
   - **GDPR DPA & Sub-Processor Residency:** Verifies signed DPA, executed v2021 SCCs, zero-data-retention AI training opt-out, and regional pinning for every sub-processor.
   - **Auto-Renewal Opt-Out Clock Gate:** Compares `daysUntilOptOutDeadline` vs `terminationNoticeDays` and flags silent evergreen lock-in breaches (`optOutSlackDays <= 0`) plus uncapped annual price uplifts (`> 5%`).
   - **Spend Cap & Duplicate SaaS Overlap:** Benchmarks ACV/TCV against departmental budget caps and detects overlapping tools in the Confluence SaaS contract registry.
   - **Liability Cap & Legal Playbook:** Enforces `>= 12m` fees general liability cap, `2x` data breach/privacy supercap, and bilateral IP/privacy indemnification.
   - **Cross-Functional Quorum & SHA-256 Signoff Ledger (`@forge/kvs`):** Enforces independent InfoSec + Legal + FP&A quorum with an **Anti-Requester Self-Approval Guard**, live SHA-256 tamper-detection drill, and Markdown / Jira ADF v1 PO packet export.

2. **Interactive What-If Contract Renegotiation Simulator (`src/engine/renegotiationSimulator.ts`)**:
   - Non-destructively models attaching a SOC2 bridge letter, executing DPA/SCCs, extending the opt-out window, capping evergreen uplift, negotiating ACV discounts + retiring duplicate tools, raising liability supercaps, and simulating full committee quorum.

3. **Atlassian Forge Modules (`manifest.yml`)**:
   - `jira:issuePanel` (`ProcureShield Vendor & Contract Gate`)
   - `jira:projectPage` (`SaaS Vendor Risk & Auto-Renewal Control Desk`)
   - `rovo:agent` (`ProcureShield Risk Co-Pilot`)
   - `rovo:skill` (`skills/procureshield-vendor-skill/SKILL.md`)
   - `rovo:mcp` (`ProcureShield MCP Server`) with 4 `action` definitions: `audit-vendor-gates`, `simulate-contract-renegotiation`, `inspect-renewal-radar`, and `record-committee-signoff`.

## Local Development & Verification

```powershell
npm.cmd install --prefer-offline
npm.cmd run build
npm.cmd run test
npm.cmd run typecheck
npm.cmd run validate:manifest
```

## Deploy to Shared 90-Day Atlassian Forge Site (PowerShell)

```powershell
forge login
npm.cmd run build
npm.cmd run validate:manifest
forge register --name "ProcureShield Forge"
forge deploy -e development
forge install --site <your-90day-site>.atlassian.net --product jira --environment development
```
