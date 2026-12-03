import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { cloneDeals, findDealByKeyOrId } from '../src/data/fixtures';
import { evaluateProcurementDeal } from '../src/engine/procurementEngine';
import { simulateContractRenegotiation } from '../src/engine/renegotiationSimulator';

describe('Contract Renegotiation Simulator', () => {
  it('upgrades PROC-201 from PO_BLOCKED to APPROVED_TO_PO when full PO-ready redline is simulated', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-201');
    const res = simulateContractRenegotiation(deal, {
      attachBridgeLetter: true,
      clearOpenPentestFindings: true,
      executeDpaAndApproveSubProcessors: true,
      optOutDeadlineExtensionDays: 75,
      capEvergreenUpliftPct: 3,
      negotiatedAcvDiscountPct: 25,
      retireDuplicateVendor: true,
      raiseLiabilityCapMonths: 12,
      enableBreachSupercap2x: true,
      grantCommitteeQuorum: true
    });

    assert.equal(res.baseline.verdict, 'PO_BLOCKED');
    assert.equal(res.simulated.verdict, 'APPROVED_TO_PO');
    assert.equal(res.simulated.overallScore, 100);
    assert.ok(res.scoreDelta > 70);
    assert.equal(res.verdictChanged, true);
    assert.equal(res.newlyPassedGates.length, 6);
  });

  it('does not mutate the original deal record during simulation', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-201');
    const originalAcv = deal.commercial.acvUsd;
    const originalOptOut = deal.renewal.daysUntilOptOutDeadline;

    simulateContractRenegotiation(deal, {
      negotiatedAcvDiscountPct: 30,
      optOutDeadlineExtensionDays: 90,
      attachBridgeLetter: true
    });

    assert.equal(deal.commercial.acvUsd, originalAcv);
    assert.equal(deal.renewal.daysUntilOptOutDeadline, originalOptOut);
    assert.equal(deal.evidence.hasBridgeLetter, false);
  });

  it('clears only the SOC2 gate when attaching bridge letter and clearing pen-test findings', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-201');
    const res = simulateContractRenegotiation(deal, {
      attachBridgeLetter: true,
      clearOpenPentestFindings: true
    });
    assert.ok(res.newlyPassedGates.includes('SOC2 / ISO Evidence Freshness'));
    assert.equal(res.simulated.verdict, 'PO_BLOCKED');
  });

  it('clears DPA & Sub-Processor Residency gate on PROC-215 when executing DPA and approving sub-processors', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-215');
    const res = simulateContractRenegotiation(deal, {
      executeDpaAndApproveSubProcessors: true
    });
    assert.ok(res.newlyPassedGates.includes('DPA & Sub-Processor Residency'));
    assert.equal(res.patchedDeal.dpa.aiTrainingOptOutVerified, true);
    assert.equal(res.patchedDeal.dpa.subProcessors[0].region, 'EU-Central');
  });

  it('supports disabling auto-renewal and capping uplift cleanly', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-201');
    const res = simulateContractRenegotiation(deal, {
      disableAutoRenewal: true
    });
    assert.equal(res.patchedDeal.renewal.autoRenewalEnabled, false);
    assert.equal(res.simulated.evergreenLockInRisk, false);
  });

  it('clamps out-of-range ACV discounts and opt-out extensions safely', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-201');
    const res = simulateContractRenegotiation(deal, {
      negotiatedAcvDiscountPct: 95,
      optOutDeadlineExtensionDays: 999
    });
    assert.equal(res.patchedDeal.commercial.acvUsd, Math.round(deal.commercial.acvUsd * 0.5));
    assert.equal(res.patchedDeal.renewal.daysUntilOptOutDeadline, deal.renewal.daysUntilOptOutDeadline + 180);
  });

  it('upgrades PROC-204 from REVIEW_REQUIRED to APPROVED_TO_PO with targeted patches', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-204');
    const res = simulateContractRenegotiation(deal, {
      attachBridgeLetter: true,
      capEvergreenUpliftPct: 3,
      enableBreachSupercap2x: true,
      grantCommitteeQuorum: true
    });
    assert.equal(res.baseline.verdict, 'REVIEW_REQUIRED');
    assert.equal(res.simulated.verdict, 'APPROVED_TO_PO');
    assert.equal(res.simulated.overallScore, 100);
  });

  it('evaluates negative opt-out extension shifts down to minimum 1 day', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-204');
    const res = simulateContractRenegotiation(deal, {
      optOutDeadlineExtensionDays: -30
    });
    assert.equal(res.patchedDeal.renewal.daysUntilOptOutDeadline, 48);
    assert.equal(evaluateProcurementDeal(res.patchedDeal).optOutSlackDays, 3);
  });
});
