import type {
  ProcurementDealRecord,
  RenegotiationSimulationResult,
  SignoffLedgerEntry,
  WhatIfRenegotiationInput
} from '../types';
import { evaluateProcurementDeal } from './procurementEngine';

export function simulateContractRenegotiation(
  deal: ProcurementDealRecord,
  input: WhatIfRenegotiationInput,
  ledger: SignoffLedgerEntry[] = []
): RenegotiationSimulationResult {
  const baseline = evaluateProcurementDeal(deal, ledger);
  const patched: ProcurementDealRecord = JSON.parse(JSON.stringify(deal)) as ProcurementDealRecord;

  if (input.attachBridgeLetter) {
    patched.evidence.hasBridgeLetter = true;
    patched.evidence.bridgeExtensionDays = 90;
    patched.evidence.soc2Type2Valid = true;
    patched.evidence.iso27001Certified = true;
  }

  if (input.clearOpenPentestFindings) {
    patched.evidence.openCriticalPentestFindings = 0;
  }

  if (input.executeDpaAndApproveSubProcessors) {
    patched.dpa.dpaSigned = true;
    patched.dpa.sccExecuted = true;
    patched.dpa.residencyCompliant = true;
    patched.dpa.aiTrainingOptOutVerified = true;
    patched.dpa.subProcessors = patched.dpa.subProcessors.map((sp) => ({
      ...sp,
      approved: true,
      dpaListed: true,
      region: sp.region === 'Global-Unpinned' ? 'EU-Central' : sp.region
    }));
  }

  if (
    typeof input.optOutDeadlineExtensionDays === 'number' &&
    Number.isFinite(input.optOutDeadlineExtensionDays)
  ) {
    const clamped = Math.max(-30, Math.min(180, Math.round(input.optOutDeadlineExtensionDays)));
    patched.renewal.daysUntilOptOutDeadline = Math.max(
      1,
      patched.renewal.daysUntilOptOutDeadline + clamped
    );
  }

  if (
    typeof input.capEvergreenUpliftPct === 'number' &&
    Number.isFinite(input.capEvergreenUpliftPct)
  ) {
    patched.renewal.evergreenUpliftPct = Math.max(
      0,
      Math.min(25, Number(input.capEvergreenUpliftPct))
    );
  }

  if (input.disableAutoRenewal) {
    patched.renewal.autoRenewalEnabled = false;
    patched.renewal.evergreenUpliftPct = Math.min(patched.renewal.evergreenUpliftPct, 3);
  }

  if (
    typeof input.negotiatedAcvDiscountPct === 'number' &&
    Number.isFinite(input.negotiatedAcvDiscountPct)
  ) {
    const discountPct = Math.max(0, Math.min(50, Number(input.negotiatedAcvDiscountPct)));
    const factor = 1 - discountPct / 100;
    patched.commercial.acvUsd = Math.round(patched.commercial.acvUsd * factor);
    patched.commercial.tcvUsd = Math.round(
      patched.commercial.acvUsd * (patched.commercial.termMonths / 12)
    );
  }

  if (input.retireDuplicateVendor) {
    patched.commercial.overlappingVendors = patched.commercial.overlappingVendors.map((v) => ({
      ...v,
      retiredInPlan: true
    }));
  }

  if (
    typeof input.raiseLiabilityCapMonths === 'number' &&
    Number.isFinite(input.raiseLiabilityCapMonths)
  ) {
    patched.commercial.liabilityCapMonths = Math.max(
      1,
      Math.min(36, Math.round(input.raiseLiabilityCapMonths))
    );
  }

  if (input.enableBreachSupercap2x) {
    patched.commercial.hasBreachSupercap = true;
    patched.commercial.supercapMultiplier = Math.max(2, patched.commercial.supercapMultiplier);
    patched.commercial.indemnityScope = 'UNCAPPED_IP_AND_PRIVACY';
  }

  if (input.grantCommitteeQuorum) {
    const nowIso = '2026-12-03T05:30:00Z';
    if (patched.infoSecReviewer.accountId === patched.requester.accountId) {
      patched.infoSecReviewer.accountId = 'usr-infosec-priya';
      patched.infoSecReviewer.displayName = 'Priya Nair';
    }
    if (patched.legalCounsel.accountId === patched.requester.accountId) {
      patched.legalCounsel.accountId = 'usr-legal-marcus';
      patched.legalCounsel.displayName = 'Marcus Holloway';
    }
    if (patched.fpaApprover.accountId === patched.requester.accountId) {
      patched.fpaApprover.accountId = 'usr-fpa-david';
      patched.fpaApprover.displayName = 'David Park';
    }
    patched.infoSecReviewer.signedOff = true;
    patched.infoSecReviewer.signedOffIso = nowIso;
    patched.legalCounsel.signedOff = true;
    patched.legalCounsel.signedOffIso = nowIso;
    patched.fpaApprover.signedOff = true;
    patched.fpaApprover.signedOffIso = nowIso;
  }

  const simulated = evaluateProcurementDeal(patched, ledger);
  const newlyPassedGates = simulated.gates
    .filter((sg) => {
      const bg = baseline.gates.find((g) => g.key === sg.key);
      return sg.status === 'PASS' && bg && bg.status !== 'PASS';
    })
    .map((g) => g.label);

  return {
    baseline,
    simulated,
    scoreDelta: simulated.overallScore - baseline.overallScore,
    verdictChanged: simulated.verdict !== baseline.verdict,
    newlyPassedGates,
    patchedDeal: patched
  };
}
