# Atlassian Codegeist 2026 Submission — ProcureShield Forge

- **App Name:** ProcureShield Forge
- **Primary Track:** Track 2 — Apps for Business Teams (`$120,000` prize pool)
- **Bonus Categories Targeted (`$1,500` each):**
  - Best Rovo Agent & Skill (`rovo:agent` + `rovo:skill`)
  - Best Rovo MCP Server Integration (`rovo:mcp` + 4 Forge `action` modules)
  - Best Teamwork Graph Integration (`read:graph:user:atlassian`, `read:graph:team:atlassian`, `read:graph:issue:jira`, `read:graph:page:confluence`)
- **Submission Deadline:** December 23, 2026 (`03:00 VN`)

## Problem Statement

Finance, Legal, InfoSec, and Procurement Operations teams reviewing SaaS renewals and new vendor requests in Jira frequently get blindsided by expired SOC2 Type II attestations, unapproved sub-processors missing v2021 SCCs or AI-training opt-outs, silent auto-renewal evergreen clauses whose termination notice window has already narrowed past the opt-out deadline, duplicate SaaS overlap, and vendor-favorable 3-month liability caps. Worse, department buyers sometimes push through PO approvals without independent InfoSec, Legal, and FP&A committee signoff.

## What ProcureShield Forge Delivers

1. **Jira Issue Panel & Project Page (`ProcureShield Vendor & Contract Gate` / `SaaS Vendor Risk & Auto-Renewal Control Desk`):**
   - Evaluates every vendor procurement deal across 6 deterministic business governance gates (`0–100`) and assigns `APPROVED_TO_PO`, `REVIEW_REQUIRED`, or `PO_BLOCKED`.
   - Computes live **Auto-Renewal Opt-Out Clock** slack (`daysUntilOptOutDeadline - terminationNoticeDays`) and flags evergreen lock-in breaches and excessive uplift caps.
2. **Non-Destructive What-If Contract Renegotiation Simulator:**
   - Models attaching a SOC2 bridge letter, executing GDPR SCCs & approving regional sub-processors, extending opt-out deadlines, capping evergreen uplift at 3%, negotiating ACV discounts + retiring duplicate tools, raising the liability cap to 12m + 2x supercap, and verifying committee quorum without mutating Forge storage.
3. **Teamwork Graph Stakeholder Quorum & Sub-Processor Topology:**
   - Renders a cycle-free `900×300` SVG dependency and quorum topology (`Department Buyer -> Deal -> Confluence Contract / Sub-Processors -> InfoSec / Legal / FP&A Approvers`) and enforces an **Anti-Requester Self-Approval Guard**.
4. **Rovo Agent (`ProcureShield Risk Co-Pilot`), Rovo Skill & MCP Server:**
   - Exposes 4 Forge actions (`audit-vendor-gates`, `simulate-contract-renegotiation`, `inspect-renewal-radar`, `record-committee-signoff`) with grounded 5-step reasoning traces citing Jira keys, Confluence IDs, and Teamwork Graph URNs.
5. **FIPS 180-4 SHA-256 Procurement Signoff Ledger & ADF v1 Export:**
   - Persists hash-chained committee signoffs in `@forge/kvs`, includes a live Tamper Detection Drill, and exports PO readiness packets to Markdown or Atlassian Jira ADF v1 JSON.

## Forge Deployment Steps (Shared 90-Day Developer Site — PowerShell)

ProcureShield Forge uses a synthetic placeholder app ID in `manifest.yml` (`ari:cloud:ecosystem::app/00000000-0000-4000-8000-000000000000`) and deploys cleanly alongside existing entries on your shared 90-day Atlassian developer site:

```powershell
# 1. Authenticate Forge CLI
forge login

# 2. Build Custom UI bundle & run 50 tests + Forge AST lint
npm.cmd run build
npm.cmd run test
npm.cmd run validate:manifest

# 3. Register a new Forge App ID into manifest.yml, deploy, and install into Jira
forge register --name "ProcureShield Forge"
forge deploy -e development
forge install --site <your-90day-site>.atlassian.net --product jira --environment development
```

## Links

- **GitHub Repository:** https://github.com/cocvn157/procureshield-codegeist-2026
- **Live Standalone App (GitHub Pages):** https://cocvn157.github.io/procureshield-codegeist-2026/
- **HD Demo Video (Direct CDN):** https://cdn.jsdelivr.net/gh/cocvn157/procureshield-codegeist-2026@media/procureshield-demo.mp4
