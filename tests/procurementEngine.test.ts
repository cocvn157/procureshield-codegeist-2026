import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildInitialLedgers, cloneDeals, findDealByKeyOrId } from '../src/data/fixtures';
import { evaluateProcurementDeal } from '../src/engine/procurementEngine';
import { tamperLedgerForDrill } from '../src/engine/signoffLedger';

describe('6-Gate Procurement Engine', () => {
  it('evaluates PROC-201 VeloceTelemetry as PO_BLOCKED with evergreen lock-in and expired SOC2', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-201');
    const ev = evaluateProcurementDeal(deal, []);
    assert.equal(ev.verdict, 'PO_BLOCKED');
    assert.ok(ev.overallScore < 50);
    assert.equal(ev.evergreenLockInRisk, true);
    assert.equal(ev.optOutSlackDays, -42);
    assert.equal(ev.requesterSoloApprovalBlocked, true);
    assert.equal(ev.quorumSatisfied, false);
    assert.equal(ev.gates.length, 6);
  });

  it('evaluates PROC-209 VaultSign as APPROVED_TO_PO with score 100 and valid SHA-256 ledger', () => {
    const deals = cloneDeals();
    const ledgers = buildInitialLedgers(deals);
    const deal = findDealByKeyOrId(deals, 'PROC-209');
    const ev = evaluateProcurementDeal(deal, ledgers[deal.dealId]);
    assert.equal(ev.verdict, 'APPROVED_TO_PO');
    assert.equal(ev.overallScore, 100);
    assert.equal(ev.blockerCount, 0);
    assert.equal(ev.warningCount, 0);
    assert.equal(ev.evergreenLockInRisk, false);
    assert.equal(ev.quorumSatisfied, true);
    assert.equal(ev.ledgerVerification.valid, true);
  });

  it('evaluates PROC-204 LedgerPulse as REVIEW_REQUIRED due to 26d SOC2 window, 7% uplift, 1.5x supercap, and pending Legal', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-204');
    const ev = evaluateProcurementDeal(deal, []);
    assert.equal(ev.verdict, 'REVIEW_REQUIRED');
    assert.equal(ev.blockerCount, 0);
    assert.ok(ev.warningCount >= 3);
    assert.equal(ev.quorumSatisfied, false);
  });

  it('evaluates PROC-215 PromptForge as PO_BLOCKED due to unpinned LLM sub-processor and missing AI opt-out', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-215');
    const ev = evaluateProcurementDeal(deal, []);
    assert.equal(ev.verdict, 'PO_BLOCKED');
    const dpaGate = ev.gates.find((g) => g.key === 'DPA_RESIDENCY');
    assert.equal(dpaGate?.status, 'FAIL');
    assert.ok(dpaGate?.blockers.some((b) => b.includes('AI training opt-out')));
  });

  it('triggers SOC2 pass when valid bridge letter extends coverage past expiry', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-201');
    deal.evidence.hasBridgeLetter = true;
    deal.evidence.bridgeExtensionDays = 90;
    deal.evidence.openCriticalPentestFindings = 0;
    deal.evidence.iso27001Certified = true;
    const ev = evaluateProcurementDeal(deal, []);
    const soc2Gate = ev.gates.find((g) => g.key === 'SOC2_EVIDENCE');
    assert.equal(soc2Gate?.status, 'PASS');
  });

  it('flags WARN on SOC2 gate when within 30 days of expiry without bridge letter', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-209');
    deal.evidence.daysUntilExpiry = 20;
    deal.evidence.hasBridgeLetter = false;
    const ev = evaluateProcurementDeal(deal, []);
    const soc2Gate = ev.gates.find((g) => g.key === 'SOC2_EVIDENCE');
    assert.equal(soc2Gate?.status, 'WARN');
  });

  it('detects evergreen lock-in whenever daysUntilOptOutDeadline equals terminationNoticeDays', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-209');
    deal.renewal.daysUntilOptOutDeadline = 30;
    deal.renewal.terminationNoticeDays = 30;
    const ev = evaluateProcurementDeal(deal, []);
    assert.equal(ev.evergreenLockInRisk, true);
    const renewalGate = ev.gates.find((g) => g.key === 'AUTO_RENEWAL_CLOCK');
    assert.equal(renewalGate?.status, 'FAIL');
  });

  it('passes AUTO_RENEWAL_CLOCK when autoRenewalEnabled is false', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-201');
    deal.renewal.autoRenewalEnabled = false;
    const ev = evaluateProcurementDeal(deal, []);
    const renewalGate = ev.gates.find((g) => g.key === 'AUTO_RENEWAL_CLOCK');
    assert.equal(renewalGate?.status, 'PASS');
    assert.equal(ev.evergreenLockInRisk, false);
  });

  it('passes SPEND_OVERLAP once overlapping vendor is marked retiredInPlan and ACV is within cap', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-201');
    deal.commercial.acvUsd = 140000;
    deal.commercial.overlappingVendors[0].retiredInPlan = true;
    const ev = evaluateProcurementDeal(deal, []);
    const spendGate = ev.gates.find((g) => g.key === 'SPEND_OVERLAP');
    assert.equal(spendGate?.status, 'PASS');
  });

  it('forces PO_BLOCKED when SHA-256 ledger is tampered even if all commercial terms pass', () => {
    const deals = cloneDeals();
    const ledgers = buildInitialLedgers(deals);
    const deal = findDealByKeyOrId(deals, 'PROC-209');
    const tampered = tamperLedgerForDrill(ledgers[deal.dealId]);
    const ev = evaluateProcurementDeal(deal, tampered);
    assert.equal(ev.verdict, 'PO_BLOCKED');
    assert.equal(ev.ledgerVerification.valid, false);
    const quorumGate = ev.gates.find((g) => g.key === 'PROCUREMENT_QUORUM');
    assert.equal(quorumGate?.status, 'FAIL');
  });

  it('blocks requester occupying an independent committee approver seat', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-209');
    deal.legalCounsel.accountId = deal.requester.accountId;
    const ev = evaluateProcurementDeal(deal, []);
    assert.equal(ev.requesterSoloApprovalBlocked, true);
    assert.equal(ev.quorumSatisfied, false);
    assert.equal(ev.verdict, 'PO_BLOCKED');
  });

  it('finds deals case-insensitively by dealId, jiraIssueKey, or vendor substring', () => {
    const deals = cloneDeals();
    assert.equal(findDealByKeyOrId(deals, 'proc-204').dealId, 'PROC-204');
    assert.equal(findDealByKeyOrId(deals, 'vaultsign').dealId, 'PROC-209');
    assert.equal(findDealByKeyOrId(deals, 'UNKNOWN-999').dealId, 'PROC-201');
  });

  it('flags LIABILITY_PLAYBOOK as WARN when general cap is 12m but supercap is 1.5x', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-204');
    const ev = evaluateProcurementDeal(deal, []);
    const legalGate = ev.gates.find((g) => g.key === 'LIABILITY_PLAYBOOK');
    assert.equal(legalGate?.status, 'WARN');
  });

  it('flags SPEND_OVERLAP as WARN when ACV is within budget cap but above category benchmark', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-209');
    deal.commercial.acvUsd = 134000;
    const ev = evaluateProcurementDeal(deal, []);
    const spendGate = ev.gates.find((g) => g.key === 'SPEND_OVERLAP');
    assert.equal(spendGate?.status, 'WARN');
  });

  it('flags AUTO_RENEWAL_CLOCK as WARN when uplift is 6% even with ample opt-out slack', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-209');
    deal.renewal.evergreenUpliftPct = 6;
    const ev = evaluateProcurementDeal(deal, []);
    const renewalGate = ev.gates.find((g) => g.key === 'AUTO_RENEWAL_CLOCK');
    assert.equal(renewalGate?.status, 'WARN');
  });
});
