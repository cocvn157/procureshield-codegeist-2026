import type {
  DealEvaluation,
  GateResult,
  ProcurementDealRecord,
  ProcurementVerdict,
  SignoffLedgerEntry
} from '../types';
import { verifyLedgerChain } from './signoffLedger';

export function evaluateProcurementDeal(
  deal: ProcurementDealRecord,
  ledger: SignoffLedgerEntry[] = []
): DealEvaluation {
  const gates: GateResult[] = [];

  // Gate 1: SOC2 Type II / ISO 27001 Evidence Freshness (max 18)
  const effectiveValidityDays =
    deal.evidence.daysUntilExpiry +
    (deal.evidence.hasBridgeLetter ? deal.evidence.bridgeExtensionDays || 90 : 0);
  const soc2Blockers: string[] = [];
  if (!deal.evidence.soc2Type2Valid && !deal.evidence.hasBridgeLetter) {
    soc2Blockers.push(
      `SOC2 Type II attestation expired ${Math.abs(deal.evidence.daysUntilExpiry)}d ago with no signed bridge letter.`
    );
  }
  if (deal.evidence.openCriticalPentestFindings > 0) {
    soc2Blockers.push(
      `${deal.evidence.openCriticalPentestFindings} critical penetration test finding(s) remain open.`
    );
  }

  let soc2Status: GateResult['status'] = 'PASS';
  let soc2Score = 18;
  if (soc2Blockers.length > 0 || effectiveValidityDays <= 0) {
    soc2Status = 'FAIL';
    soc2Score = deal.evidence.hasBridgeLetter ? 6 : 2;
  } else if (effectiveValidityDays <= 30 || (!deal.evidence.iso27001Certified && deal.dpa.dataClassification === 'TIER_1_PII_FINANCE')) {
    soc2Status = 'WARN';
    soc2Score = 12;
  }

  gates.push({
    key: 'SOC2_EVIDENCE',
    label: 'SOC2 / ISO Evidence Freshness',
    status: soc2Status,
    score: soc2Score,
    maxScore: 18,
    summary:
      soc2Status === 'PASS'
        ? `Attestation valid (${effectiveValidityDays}d effective runway, 0 critical pen-test findings).`
        : soc2Blockers[0] ??
          `SOC2 attestation expires in ${deal.evidence.daysUntilExpiry}d (within 30d renewal alert window).`,
    metrics: [
      `SOC2 Expiry: ${deal.evidence.daysUntilExpiry}d`,
      `Bridge Letter: ${deal.evidence.hasBridgeLetter ? `+${deal.evidence.bridgeExtensionDays || 90}d` : 'Missing'}`,
      `ISO 27001: ${deal.evidence.iso27001Certified ? 'Certified' : 'Absent'}`,
      `Open Crit Findings: ${deal.evidence.openCriticalPentestFindings}`
    ],
    blockers: soc2Blockers
  });

  // Gate 2: GDPR / DPA & Sub-Processor Data-Residency (max 16)
  const unapprovedSubProcessors = deal.dpa.subProcessors.filter((sp) => !sp.approved || !sp.dpaListed);
  const dpaBlockers: string[] = [];
  if (!deal.dpa.dpaSigned) {
    dpaBlockers.push(`Executed DPA missing on ${deal.dpa.pageId}.`);
  }
  if (!deal.dpa.sccExecuted) {
    dpaBlockers.push('EU Standard Contractual Clauses (v2021 SCCs) not executed.');
  }
  if (!deal.dpa.residencyCompliant || unapprovedSubProcessors.length > 0) {
    dpaBlockers.push(
      `${unapprovedSubProcessors.length} unapproved or unpinned sub-processor(s) (${unapprovedSubProcessors.map((s) => s.name).join(', ') || 'residency mismatch'}).`
    );
  }
  if (!deal.dpa.aiTrainingOptOutVerified) {
    dpaBlockers.push('Zero-data-retention AI training opt-out clause is unverified.');
  }

  let dpaStatus: GateResult['status'] = 'PASS';
  let dpaScore = 16;
  if (dpaBlockers.length > 0) {
    dpaStatus =
      !deal.dpa.dpaSigned || !deal.dpa.residencyCompliant || unapprovedSubProcessors.length > 0 || !deal.dpa.aiTrainingOptOutVerified
        ? 'FAIL'
        : 'WARN';
    dpaScore = dpaStatus === 'FAIL' ? 4 : 11;
  }

  gates.push({
    key: 'DPA_RESIDENCY',
    label: 'DPA & Sub-Processor Residency',
    status: dpaStatus,
    score: dpaScore,
    maxScore: 16,
    summary:
      dpaStatus === 'PASS'
        ? `DPA + SCCs executed on ${deal.dpa.pageId}; all ${deal.dpa.subProcessors.length} sub-processor(s) pinned & approved.`
        : dpaBlockers[0],
    metrics: [
      `DPA: ${deal.dpa.dpaSigned ? 'Signed' : 'Missing'}`,
      `SCC v2021: ${deal.dpa.sccExecuted ? 'Executed' : 'Pending'}`,
      `Unapproved Sub-Proc: ${unapprovedSubProcessors.length}`,
      `AI Training Opt-Out: ${deal.dpa.aiTrainingOptOutVerified ? 'Verified' : 'Missing'}`
    ],
    blockers: dpaBlockers
  });

  // Gate 3: Auto-Renewal Opt-Out Clock Gate (max 18)
  const optOutSlackDays = deal.renewal.daysUntilOptOutDeadline - deal.renewal.terminationNoticeDays;
  const evergreenLockInRisk =
    deal.renewal.autoRenewalEnabled && deal.renewal.daysUntilOptOutDeadline <= deal.renewal.terminationNoticeDays;
  const renewalBlockers: string[] = [];

  if (evergreenLockInRisk) {
    renewalBlockers.push(
      `Evergreen lock-in breach: ${deal.renewal.daysUntilOptOutDeadline}d left to opt out vs ${deal.renewal.terminationNoticeDays}d contractual notice (${optOutSlackDays}d slack).`
    );
  }
  if (deal.renewal.autoRenewalEnabled && deal.renewal.evergreenUpliftPct > 8) {
    renewalBlockers.push(
      `Uncapped evergreen uplift of ${deal.renewal.evergreenUpliftPct}% exceeds 5% FP&A renewal ceiling.`
    );
  }

  let renewalStatus: GateResult['status'] = 'PASS';
  let renewalScore = 18;
  if (renewalBlockers.length > 0) {
    renewalStatus = 'FAIL';
    renewalScore = 3;
  } else if (
    deal.renewal.autoRenewalEnabled &&
    (optOutSlackDays < 30 || deal.renewal.evergreenUpliftPct > 5)
  ) {
    renewalStatus = 'WARN';
    renewalScore = 12;
  }

  gates.push({
    key: 'AUTO_RENEWAL_CLOCK',
    label: 'Auto-Renewal Opt-Out Clock',
    status: renewalStatus,
    score: renewalScore,
    maxScore: 18,
    summary:
      renewalStatus === 'PASS'
        ? deal.renewal.autoRenewalEnabled
          ? `${optOutSlackDays}d opt-out slack before ${deal.renewal.terminationNoticeDays}d notice window; uplift capped at ${deal.renewal.evergreenUpliftPct}%.`
          : 'Auto-renewal disabled (mutual written renewal only).'
        : renewalBlockers[0] ??
          `Renewal uplift (${deal.renewal.evergreenUpliftPct}%) exceeds 5% policy guideline.`,
    metrics: [
      `Opt-Out Deadline: ${deal.renewal.daysUntilOptOutDeadline}d`,
      `Notice Required: ${deal.renewal.terminationNoticeDays}d`,
      `Slack: ${optOutSlackDays}d`,
      `Evergreen Uplift: ${deal.renewal.evergreenUpliftPct}%`
    ],
    blockers: renewalBlockers
  });

  // Gate 4: Spend Cap, TCV Benchmark & Duplicate SaaS Overlap (max 16)
  const activeOverlaps = deal.commercial.overlappingVendors.filter((v) => !v.retiredInPlan);
  const spendDeltaPct = Math.round(
    ((deal.commercial.acvUsd - deal.commercial.budgetCapUsd) / Math.max(deal.commercial.budgetCapUsd, 1)) * 100
  );
  const spendBlockers: string[] = [];

  if (deal.commercial.acvUsd > deal.commercial.budgetCapUsd) {
    spendBlockers.push(
      `ACV $${deal.commercial.acvUsd.toLocaleString('en-US')} exceeds budget cap $${deal.commercial.budgetCapUsd.toLocaleString('en-US')} (+${spendDeltaPct}%).`
    );
  }
  if (activeOverlaps.length > 0) {
    const overlapUsd = activeOverlaps.reduce((acc, v) => acc + v.annualOverlapUsd, 0);
    spendBlockers.push(
      `Duplicate SaaS overlap with ${activeOverlaps.map((v) => `${v.vendorName} (${v.contractPageId})`).join(', ')} ($${overlapUsd.toLocaleString('en-US')}/yr).`
    );
  }

  let spendStatus: GateResult['status'] = 'PASS';
  let spendScore = 16;
  if (spendBlockers.length > 0) {
    spendStatus = spendDeltaPct > 10 || activeOverlaps.length > 0 ? 'FAIL' : 'WARN';
    spendScore = spendStatus === 'FAIL' ? 4 : 11;
  } else if (deal.commercial.acvUsd > deal.commercial.categoryBenchmarkUsd) {
    spendStatus = 'WARN';
    spendScore = 13;
  }

  gates.push({
    key: 'SPEND_OVERLAP',
    label: 'Spend Cap & Duplicate SaaS Overlap',
    status: spendStatus,
    score: spendScore,
    maxScore: 16,
    summary:
      spendStatus === 'PASS'
        ? `ACV $${deal.commercial.acvUsd.toLocaleString('en-US')} within $${deal.commercial.budgetCapUsd.toLocaleString('en-US')} cap with 0 active tool overlaps.`
        : spendBlockers[0] ?? 'ACV slightly above category benchmark; confirm FP&A variance.',
    metrics: [
      `ACV: $${deal.commercial.acvUsd.toLocaleString('en-US')}`,
      `Budget Cap: $${deal.commercial.budgetCapUsd.toLocaleString('en-US')}`,
      `TCV (${deal.commercial.termMonths}m): $${deal.commercial.tcvUsd.toLocaleString('en-US')}`,
      `Active Overlaps: ${activeOverlaps.length}`
    ],
    blockers: spendBlockers
  });

  // Gate 5: Liability Cap & Legal Playbook Conformance (max 16)
  const legalBlockers: string[] = [];
  if (deal.commercial.liabilityCapMonths < 12) {
    legalBlockers.push(
      `General liability cap is ${deal.commercial.liabilityCapMonths}m fees (minimum 12m required by Legal Playbook).`
    );
  }
  if (!deal.commercial.hasBreachSupercap || deal.commercial.supercapMultiplier < 2) {
    legalBlockers.push(
      `Data breach / privacy supercap is ${deal.commercial.hasBreachSupercap ? `${deal.commercial.supercapMultiplier}x` : 'absent'} (2x supercap required for Tier-1 data).`
    );
  }
  if (deal.commercial.indemnityScope === 'VENDOR_FAVORABLE_LIMITED') {
    legalBlockers.push('IP & privacy indemnification restricted to vendor-favorable carveouts.');
  }

  let legalStatus: GateResult['status'] = 'PASS';
  let legalScore = 16;
  if (
    deal.commercial.liabilityCapMonths < 12 ||
    !deal.commercial.hasBreachSupercap ||
    deal.commercial.indemnityScope === 'VENDOR_FAVORABLE_LIMITED'
  ) {
    legalStatus = 'FAIL';
    legalScore = 3;
  } else if (deal.commercial.supercapMultiplier < 2) {
    legalStatus = 'WARN';
    legalScore = 11;
  }

  gates.push({
    key: 'LIABILITY_PLAYBOOK',
    label: 'Liability Cap & Legal Playbook',
    status: legalStatus,
    score: legalScore,
    maxScore: 16,
    summary:
      legalStatus === 'PASS'
        ? `${deal.commercial.liabilityCapMonths}m general cap + ${deal.commercial.supercapMultiplier}x breach supercap (${deal.commercial.indemnityScope}).`
        : legalBlockers[0],
    metrics: [
      `General Cap: ${deal.commercial.liabilityCapMonths}m fees`,
      `Supercap: ${deal.commercial.hasBreachSupercap ? `${deal.commercial.supercapMultiplier}x` : 'None'}`,
      `Indemnity: ${deal.commercial.indemnityScope}`
    ],
    blockers: legalBlockers
  });

  // Gate 6: Cross-Functional Procurement Quorum & SHA-256 Ledger (max 16)
  const ledgerVerification = verifyLedgerChain(ledger);
  const pendingRoles: string[] = [];
  if (!deal.infoSecReviewer.signedOff) pendingRoles.push('InfoSec');
  if (!deal.legalCounsel.signedOff) pendingRoles.push('Legal');
  if (!deal.fpaApprover.signedOff) pendingRoles.push('FP&A');

  const independentIds = new Set([
    deal.infoSecReviewer.accountId,
    deal.legalCounsel.accountId,
    deal.fpaApprover.accountId
  ]);
  const requesterSoloApprovalBlocked =
    independentIds.has(deal.requester.accountId) ||
    (deal.requester.signedOff && pendingRoles.length > 0);
  const quorumSatisfied = pendingRoles.length === 0 && !independentIds.has(deal.requester.accountId);

  const quorumBlockers: string[] = [];
  if (!ledgerVerification.valid) {
    quorumBlockers.push(`SHA-256 signoff ledger integrity compromised: ${ledgerVerification.message}`);
  }
  if (independentIds.has(deal.requester.accountId)) {
    quorumBlockers.push(
      `Anti-Requester Self-Approval Guard triggered: ${deal.requester.displayName} cannot occupy an independent committee approver seat.`
    );
  }
  if (pendingRoles.length > 0) {
    quorumBlockers.push(
      `Missing independent committee signoff from: ${pendingRoles.join(', ')}. Department Buyer cannot solo-approve PO.`
    );
  }

  let quorumStatus: GateResult['status'] = 'PASS';
  let quorumScore = 16;
  if (!ledgerVerification.valid || independentIds.has(deal.requester.accountId) || pendingRoles.length >= 2) {
    quorumStatus = 'FAIL';
    quorumScore = ledgerVerification.valid ? 4 : 0;
  } else if (pendingRoles.length === 1) {
    quorumStatus = 'WARN';
    quorumScore = 11;
  }

  gates.push({
    key: 'PROCUREMENT_QUORUM',
    label: 'Committee Quorum & SHA-256 Ledger',
    status: quorumStatus,
    score: quorumScore,
    maxScore: 16,
    summary:
      quorumStatus === 'PASS'
        ? `InfoSec, Legal, and FP&A quorum satisfied; SHA-256 ledger ${ledgerVerification.valid ? 'verified' : 'invalid'}.`
        : quorumBlockers[0],
    metrics: [
      `InfoSec: ${deal.infoSecReviewer.signedOff ? 'Signed' : 'Pending'}`,
      `Legal: ${deal.legalCounsel.signedOff ? 'Signed' : 'Pending'}`,
      `FP&A: ${deal.fpaApprover.signedOff ? 'Signed' : 'Pending'}`,
      `Ledger: ${ledgerVerification.valid ? `${ledgerVerification.entryCount} valid` : 'TAMPERED'}`
    ],
    blockers: quorumBlockers
  });

  const overallScore = gates.reduce((sum, gate) => sum + gate.score, 0);
  const blockerCount = gates.filter((g) => g.status === 'FAIL').length;
  const warningCount = gates.filter((g) => g.status === 'WARN').length;

  let verdict: ProcurementVerdict = 'APPROVED_TO_PO';
  if (!ledgerVerification.valid || blockerCount > 0 || overallScore < 60) {
    verdict = 'PO_BLOCKED';
  } else if (warningCount > 0 || !quorumSatisfied || overallScore < 85) {
    verdict = 'REVIEW_REQUIRED';
  }

  const topBlockers = gates.flatMap((g) => g.blockers).slice(0, 6);
  const recommendedActions: string[] = [];
  if (soc2Status !== 'PASS') {
    recommendedActions.push('Request signed SOC2 Type II bridge letter and clear critical pen-test items.');
  }
  if (dpaStatus !== 'PASS') {
    recommendedActions.push('Execute v2021 SCCs, AI training opt-out, and remove unapproved sub-processors.');
  }
  if (renewalStatus !== 'PASS') {
    recommendedActions.push('Redline auto-renewal opt-out notice window and cap annual uplift <= 5%.');
  }
  if (spendStatus !== 'PASS') {
    recommendedActions.push('Negotiate ACV discount within budget cap and retire duplicate SaaS overlap.');
  }
  if (legalStatus !== 'PASS') {
    recommendedActions.push('Raise general liability cap to >= 12m fees with a 2x data breach supercap.');
  }
  if (quorumStatus !== 'PASS') {
    recommendedActions.push('Collect independent InfoSec, Legal, and FP&A committee signoffs before issuing PO.');
  }

  return {
    dealId: deal.dealId,
    jiraIssueKey: deal.jiraIssueKey,
    vendorName: deal.vendorName,
    overallScore,
    verdict,
    gates,
    blockerCount,
    warningCount,
    optOutSlackDays,
    evergreenLockInRisk,
    requesterSoloApprovalBlocked,
    quorumSatisfied,
    ledgerVerification,
    topBlockers,
    recommendedActions
  };
}
