---
name: procureshield-vendor-skill
description: Audit SaaS vendor SOC2/ISO evidence freshness, GDPR DPA and sub-processor residency, auto-renewal opt-out notice clocks, spend overlap, legal liability caps, and Finance/Legal/InfoSec quorum via Teamwork Graph.
---

# ProcureShield Vendor Procurement Risk Skill

Use this skill whenever a Procurement Manager, FP&A Finance Partner, Commercial Legal Counsel, or InfoSec Reviewer asks about SaaS vendor onboarding readiness, SOC2/DPA evidence freshness, auto-renewal opt-out deadlines, contract redline simulations, or purchase-order release gates.

## Mandatory Business Governance Rules

1. **Always ground responses in live tool output**:
   - Call `audit-vendor-gates` first to inspect all 6 procurement gates (`SOC2_EVIDENCE`, `DPA_RESIDENCY`, `AUTO_RENEWAL_CLOCK`, `SPEND_OVERLAP`, `LIABILITY_PLAYBOOK`, and `PROCUREMENT_QUORUM`).
   - Cite exact Jira procurement keys (e.g. `PROC-201`), Confluence Contract/DPA IDs (e.g. `CONF-PROC-201`), and Teamwork Graph node URNs (`tg:vendor:...`, `tg:team:...`, `tg:user:...`).
2. **Enforce strict Anti-Requester Self-Approval Guard**:
   - A Department Buyer or Deal Requester (`requester.accountId`) must NEVER solo-approve InfoSec, Legal, or FP&A gates or stamp `APPROVED_TO_PO`.
   - If `requesterSoloApprovalBlocked` is true or `approverId === requester.accountId`, reject the signoff and require independent signoffs from InfoSec (`infoSecReviewer`), Legal (`legalCounsel`), and FP&A (`fpaApprover`).
3. **Block Silent Evergreen Lock-In**:
   - Flag `AUTO_RENEWAL_CLOCK` whenever `autoRenewalEnabled` is true and `daysUntilOptOutDeadline <= terminationNoticeDays`, or when `evergreenUpliftPct > 5%`.
4. **Run non-destructive Contract Renegotiation Simulations**:
   - Call `simulate-contract-renegotiation` to model attaching a SOC2 bridge letter, executing GDPR SCCs, extending opt-out notice slack, capping uplift, retiring overlapping tools, or raising the liability supercap without mutating stored deal state.
5. **Auto-Renewal Opt-Out Radar Triage**:
   - Call `inspect-renewal-radar` to rank active SaaS vendor contracts across the Jira project by auto-renewal opt-out deadline urgency, SOC2 evidence staleness, and TCV exposure.
6. **Immutable Committee Signoff Ledger**:
   - Call `record-committee-signoff` only when explicitly requested to append a verified Finance, Legal, or InfoSec decision into the FIPS 180-4 SHA-256 hash-chained ledger.
