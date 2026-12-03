import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildInitialLedgers, cloneDeals } from '../src/data/fixtures';
import { dispatchMcpTool } from '../src/engine/mcpWorkbench';
import {
  auditVendorGatesAction,
  inspectRenewalRadarAction,
  recordCommitteeSignoffAction,
  simulateContractRenegotiationAction
} from '../src/handlers/rovoActions';

describe('Rovo Actions & MCP Server Workbench', () => {
  it('dispatches audit-vendor-gates with 5-step reasoning trace and Atlassian citations', () => {
    const deals = cloneDeals();
    const ledgers = buildInitialLedgers(deals);
    const res = dispatchMcpTool('audit-vendor-gates', { dealOrIssueKey: 'PROC-201' }, { deals, ledgers });

    assert.equal(res.ok, true);
    assert.equal(res.tool, 'audit-vendor-gates');
    assert.equal(res.reasoningTrace.length, 5);
    assert.deepEqual(res.citations.jiraKeys, ['PROC-201']);
    assert.ok(res.citations.confluenceIds.includes('CONF-PROC-201'));
    assert.ok(res.citations.confluenceIds.includes('CONF-DPA-201'));
    assert.ok(res.citations.teamworkGraphNodes.includes('tg:vendor:velocetelemetry-cloud'));
  });

  it('dispatches simulate-contract-renegotiation and returns positive score delta', () => {
    const deals = cloneDeals();
    const ledgers = buildInitialLedgers(deals);
    const res = dispatchMcpTool(
      'simulate-contract-renegotiation',
      {
        dealOrIssueKey: 'PROC-201',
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
      },
      { deals, ledgers }
    );

    assert.equal(res.ok, true);
    const payload = res.data as { simulated: { verdict: string; overallScore: number }; scoreDelta: number };
    assert.equal(payload.simulated.verdict, 'APPROVED_TO_PO');
    assert.equal(payload.simulated.overallScore, 100);
    assert.ok(payload.scoreDelta > 70);
  });

  it('dispatches inspect-renewal-radar sorted by tightest opt-out notice slack', () => {
    const deals = cloneDeals();
    const ledgers = buildInitialLedgers(deals);
    const res = dispatchMcpTool('inspect-renewal-radar', { projectOrVendorKey: 'PROC' }, { deals, ledgers });

    assert.equal(res.ok, true);
    const data = res.data as {
      totalTcvAtRiskUsd: number;
      contracts: Array<{ dealId: string; optOutSlackDays: number }>;
    };
    assert.equal(data.contracts.length, 4);
    assert.equal(data.contracts[0].dealId, 'PROC-201');
    assert.equal(data.contracts[1].dealId, 'PROC-215');
    assert.ok(data.totalTcvAtRiskUsd > 500000);
  });

  it('filters inspect-renewal-radar by verdictFilter', () => {
    const deals = cloneDeals();
    const ledgers = buildInitialLedgers(deals);
    const res = dispatchMcpTool(
      'inspect-renewal-radar',
      { projectOrVendorKey: 'PROC', verdictFilter: 'APPROVED_TO_PO' },
      { deals, ledgers }
    );

    const data = res.data as { contracts: Array<{ dealId: string }> };
    assert.equal(data.contracts.length, 1);
    assert.equal(data.contracts[0].dealId, 'PROC-209');
  });

  it('rejects record-committee-signoff when requester tries to self-approve via MCP', () => {
    const deals = cloneDeals();
    const ledgers = buildInitialLedgers(deals);
    const res = dispatchMcpTool(
      'record-committee-signoff',
      {
        dealOrIssueKey: 'PROC-209',
        verdict: 'APPROVED_TO_PO',
        approverId: 'usr-buyer-nadia',
        approverName: 'Nadia Ortiz',
        approverRole: 'Department Buyer',
        rationale: 'Requester attempting unauthorized PO release.'
      },
      { deals, ledgers }
    );

    assert.equal(res.ok, false);
    assert.ok(res.error?.includes('Anti-Requester Self-Approval Guard'));
  });

  it('persists record-committee-signoff in memory context when independent approver signs valid deal', () => {
    const deals = cloneDeals();
    const ledgers = buildInitialLedgers(deals);
    const res = dispatchMcpTool(
      'record-committee-signoff',
      {
        dealOrIssueKey: 'PROC-209',
        verdict: 'APPROVED_TO_PO',
        approverId: 'usr-infosec-priya',
        approverName: 'Priya Nair',
        approverRole: 'InfoSec Lead',
        rationale: 'Confirmed SOC2 Type II report and EU/US-West sub-processors.'
      },
      { deals, ledgers, nowIso: '2026-12-03T06:00:00Z' }
    );

    assert.equal(res.ok, true);
    assert.equal(ledgers['PROC-209'].length, 2);
  });

  it('executes all 4 Rovo action handlers cleanly with Forge event envelopes', async () => {
    const auditRes = await auditVendorGatesAction({ payload: { dealOrIssueKey: 'PROC-201' } });
    assert.equal(auditRes.ok, true);
    assert.equal(auditRes.tool, 'audit-vendor-gates');

    const simRes = await simulateContractRenegotiationAction({
      payload: { dealOrIssueKey: 'PROC-204', grantCommitteeQuorum: true }
    });
    assert.equal(simRes.ok, true);
    assert.equal(simRes.tool, 'simulate-contract-renegotiation');

    const radarRes = await inspectRenewalRadarAction({
      payload: { projectOrVendorKey: 'PROC', maxRecords: 2 }
    });
    assert.equal(radarRes.ok, true);
    const radarData = radarRes.data as { contracts: unknown[] };
    assert.equal(radarData.contracts.length, 2);

    const blockedSignoff = await recordCommitteeSignoffAction({
      payload: {
        dealOrIssueKey: 'PROC-201',
        verdict: 'APPROVED_TO_PO',
        approverId: 'usr-buyer-elena',
        approverName: 'Elena Vance',
        approverRole: 'Department Buyer',
        rationale: 'Self-approval attempt from Rovo action handler.'
      }
    });
    assert.equal(blockedSignoff.ok, false);
  });

  it('matches inspect-renewal-radar by category keyword and respects maxRecords', () => {
    const deals = cloneDeals();
    const ledgers = buildInitialLedgers(deals);
    const res = dispatchMcpTool(
      'inspect-renewal-radar',
      { projectOrVendorKey: 'Observability', maxRecords: 1 },
      { deals, ledgers }
    );
    const data = res.data as { contracts: Array<{ dealId: string }> };
    assert.equal(data.contracts.length, 1);
    assert.equal(data.contracts[0].dealId, 'PROC-201');
  });

  it('returns populated WorkspaceState from buildForgeWorkspaceState fallback', async () => {
    const { buildForgeWorkspaceState } = await import('../src/services/forgeDataService');
    const ws = await buildForgeWorkspaceState({ dealOrIssueKey: 'PROC-204' });
    assert.equal(ws.activeDealId, 'PROC-204');
    assert.equal(ws.deals.length, 4);
    assert.ok(ws.evaluations['PROC-204']);
    assert.ok(ws.topologies['PROC-204']);
  });

  it('persists committee signoff via persistCommitteeSignoff on valid deal', async () => {
    const { persistCommitteeSignoff } = await import('../src/services/forgeDataService');
    const res = await persistCommitteeSignoff({
      dealOrIssueKey: 'PROC-209',
      verdict: 'APPROVED_TO_PO',
      approverId: 'usr-fpa-david',
      approverName: 'David Park',
      approverRole: 'FP&A Finance Director',
      rationale: 'Verified annual budget allocation and 3% uplift cap.',
      postJiraComment: false
    });
    assert.equal(res.ok, true);
    assert.equal(res.verification.valid, true);
  });
});
