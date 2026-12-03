import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildInitialLedgers, cloneDeals, findDealByKeyOrId } from '../src/data/fixtures';
import { evaluateProcurementDeal } from '../src/engine/procurementEngine';
import {
  appendSignoffEntry,
  exportPoPacketAdf,
  exportPoPacketMarkdown,
  GENESIS_HASH,
  sha256Hex,
  tamperLedgerForDrill,
  verifyLedgerChain
} from '../src/engine/signoffLedger';
import { analyzeStakeholderTopology } from '../src/engine/stakeholderTopology';

describe('FIPS 180-4 SHA-256 Procurement Signoff Ledger', () => {
  it('computes standard FIPS 180-4 SHA-256 test vectors accurately', () => {
    assert.equal(
      sha256Hex('abc'),
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    );
    assert.equal(
      sha256Hex(''),
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
    );
  });

  it('verifies genesis empty ledger cleanly', () => {
    const res = verifyLedgerChain([]);
    assert.equal(res.valid, true);
    assert.equal(res.entryCount, 0);
    assert.equal(res.latestHash, GENESIS_HASH);
  });

  it('rejects signoff when Department Buyer attempts self-approval by accountId', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-209');
    const ev = evaluateProcurementDeal(deal, []);
    const res = appendSignoffEntry(deal, ev, [], {
      verdict: 'APPROVED_TO_PO',
      approverId: deal.requester.accountId,
      approverName: deal.requester.displayName,
      approverRole: 'InfoSec Lead',
      rationale: 'Attempted self-approval by requester under spoofed role.'
    });
    assert.equal(res.ok, false);
    assert.ok(res.error?.includes('Anti-Requester Self-Approval Guard'));
  });

  it('rejects signoff when role is Department Buyer even with a different accountId', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-209');
    const ev = evaluateProcurementDeal(deal, []);
    const res = appendSignoffEntry(deal, ev, [], {
      verdict: 'APPROVED_TO_PO',
      approverId: 'usr-other-buyer',
      approverName: 'Other Buyer',
      approverRole: 'Department Buyer',
      rationale: 'Department buyer trying to approve PO release directly.'
    });
    assert.equal(res.ok, false);
    assert.ok(res.error?.includes('Anti-Requester Self-Approval Guard'));
  });

  it('rejects APPROVED_TO_PO signoff on deals with evergreen lock-in breach', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-201');
    const ev = evaluateProcurementDeal(deal, []);
    const res = appendSignoffEntry(deal, ev, [], {
      verdict: 'APPROVED_TO_PO',
      approverId: deal.infoSecReviewer.accountId,
      approverName: deal.infoSecReviewer.displayName,
      approverRole: deal.infoSecReviewer.role,
      rationale: 'Trying to release PO despite active auto-renewal lock-in.'
    });
    assert.equal(res.ok, false);
    assert.ok(res.error?.includes('Evergreen Auto-Renewal Lock-In'));
  });

  it('rejects APPROVED_TO_PO signoff when committee quorum is incomplete', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-204');
    const ev = evaluateProcurementDeal(deal, []);
    const res = appendSignoffEntry(deal, ev, [], {
      verdict: 'APPROVED_TO_PO',
      approverId: deal.fpaApprover.accountId,
      approverName: deal.fpaApprover.displayName,
      approverRole: deal.fpaApprover.role,
      rationale: 'Attempting PO release before Legal signoff completes.'
    });
    assert.equal(res.ok, false);
    assert.ok(res.error?.includes('quorum incomplete'));
  });

  it('allows independent InfoSec reviewer to record PO_BLOCKED hold entry on blocked deal', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-201');
    const ev = evaluateProcurementDeal(deal, []);
    const res = appendSignoffEntry(deal, ev, [], {
      verdict: 'PO_BLOCKED',
      approverId: deal.infoSecReviewer.accountId,
      approverName: deal.infoSecReviewer.displayName,
      approverRole: deal.infoSecReviewer.role,
      rationale: 'Blocked PO pending SOC2 bridge letter and RelayIngest US-East removal.'
    });
    assert.equal(res.ok, true);
    assert.equal(res.ledger.length, 1);
    assert.equal(res.verification.valid, true);
  });

  it('appends chained entry #2 on PROC-209 and validates prevHash linkage', () => {
    const deals = cloneDeals();
    const ledgers = buildInitialLedgers(deals);
    const deal = findDealByKeyOrId(deals, 'PROC-209');
    const ev = evaluateProcurementDeal(deal, ledgers[deal.dealId]);
    const res = appendSignoffEntry(deal, ev, ledgers[deal.dealId], {
      verdict: 'APPROVED_TO_PO',
      approverId: deal.legalCounsel.accountId,
      approverName: deal.legalCounsel.displayName,
      approverRole: deal.legalCounsel.role,
      rationale: 'Confirmed 2x breach supercap and EU eIDAS schedule signed.'
    });
    assert.equal(res.ok, true);
    assert.equal(res.ledger.length, 2);
    assert.equal(res.ledger[1].prevHash, res.ledger[0].entryHash);
    assert.equal(res.verification.valid, true);
  });

  it('detects tampering via tamperLedgerForDrill and blocks subsequent appends', () => {
    const deals = cloneDeals();
    const ledgers = buildInitialLedgers(deals);
    const deal = findDealByKeyOrId(deals, 'PROC-209');
    const tampered = tamperLedgerForDrill(ledgers[deal.dealId]);
    const check = verifyLedgerChain(tampered);
    assert.equal(check.valid, false);
    assert.equal(check.brokenAtSeq, 1);

    const ev = evaluateProcurementDeal(deal, tampered);
    const appendAttempt = appendSignoffEntry(deal, ev, tampered, {
      verdict: 'REVIEW_REQUIRED',
      approverId: deal.infoSecReviewer.accountId,
      approverName: deal.infoSecReviewer.displayName,
      approverRole: deal.infoSecReviewer.role,
      rationale: 'Should fail on tampered chain.'
    });
    assert.equal(appendAttempt.ok, false);
    assert.ok(appendAttempt.error?.includes('tampered'));
  });

  it('rejects short rationale under 12 characters', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-209');
    const ev = evaluateProcurementDeal(deal, []);
    const res = appendSignoffEntry(deal, ev, [], {
      verdict: 'APPROVED_TO_PO',
      approverId: deal.infoSecReviewer.accountId,
      approverName: deal.infoSecReviewer.displayName,
      approverRole: deal.infoSecReviewer.role,
      rationale: 'Too short'
    });
    assert.equal(res.ok, false);
    assert.ok(res.error?.includes('at least 12 characters'));
  });

  it('exports valid Markdown and Jira ADF v1 JSON PO packets', () => {
    const deals = cloneDeals();
    const ledgers = buildInitialLedgers(deals);
    const deal = findDealByKeyOrId(deals, 'PROC-209');
    const ledger = ledgers[deal.dealId];
    const ev = evaluateProcurementDeal(deal, ledger);
    const topo = analyzeStakeholderTopology(deal, ev);

    const md = exportPoPacketMarkdown(deal, ev, topo, ledger);
    const adf = exportPoPacketAdf(deal, ev, topo, ledger);

    assert.ok(md.includes('PROC-209'));
    assert.ok(md.includes('APPROVED_TO_PO'));
    assert.equal(adf.version, 1);
    assert.equal(adf.type, 'doc');
    assert.ok(Array.isArray(adf.content));
    assert.equal(adf.content[0].type, 'heading');
  });
});
