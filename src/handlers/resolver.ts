import Resolver from '@forge/resolver';
import { findDealByKeyOrId } from '../data/fixtures';
import { dispatchMcpTool } from '../engine/mcpWorkbench';
import { evaluateProcurementDeal } from '../engine/procurementEngine';
import { simulateContractRenegotiation } from '../engine/renegotiationSimulator';
import {
  exportPoPacketAdf,
  exportPoPacketMarkdown
} from '../engine/signoffLedger';
import { analyzeStakeholderTopology } from '../engine/stakeholderTopology';
import {
  buildForgeWorkspaceState,
  loadDealsAndLedgers,
  persistCommitteeSignoff
} from '../services/forgeDataService';
import type {
  McpToolName,
  ProcurementVerdict,
  WhatIfRenegotiationInput
} from '../types';

const resolver = new Resolver();

resolver.define('getWorkspaceState', async (req) => {
  const payload = (req.payload ?? {}) as { dealOrIssueKey?: string };
  const ctx = (req.context ?? {}) as {
    extension?: {
      issue?: { key?: string };
      project?: { key?: string };
    };
  };
  const issueKey = ctx.extension?.issue?.key ?? null;
  const projectKey = ctx.extension?.project?.key ?? null;

  return buildForgeWorkspaceState({
    dealOrIssueKey: payload.dealOrIssueKey,
    issueKey,
    projectKey
  });
});

resolver.define('simulateRenegotiation', async (req) => {
  const payload = (req.payload ?? {}) as {
    dealOrIssueKey?: string;
    simulation?: WhatIfRenegotiationInput;
  };
  const { deals, ledgers } = await loadDealsAndLedgers();
  const deal = findDealByKeyOrId(deals, payload.dealOrIssueKey);
  const ledger = ledgers[deal.dealId] ?? [];
  return simulateContractRenegotiation(deal, payload.simulation ?? {}, ledger);
});

resolver.define('runMcpTool', async (req) => {
  const payload = (req.payload ?? {}) as {
    tool?: McpToolName;
    args?: Record<string, unknown>;
  };
  const { deals, ledgers } = await loadDealsAndLedgers();
  const tool = payload.tool ?? 'audit-vendor-gates';
  if (tool === 'record-committee-signoff') {
    const args = payload.args ?? {};
    const persisted = await persistCommitteeSignoff({
      dealOrIssueKey: String(args.dealOrIssueKey ?? 'PROC-201'),
      verdict: String(args.verdict ?? 'REVIEW_REQUIRED').toUpperCase() as ProcurementVerdict,
      approverId: String(args.approverId ?? ''),
      approverName: String(args.approverName ?? ''),
      approverRole: typeof args.approverRole === 'string' ? args.approverRole : undefined,
      rationale: String(args.rationale ?? ''),
      postJiraComment: Boolean(args.postJiraComment)
    });
    if (!persisted.ok) {
      return dispatchMcpTool('record-committee-signoff', args, { deals, ledgers });
    }
    ledgers[persisted.deal.dealId] = persisted.ledger;
    return {
      ok: true,
      tool,
      summary: `Persisted SHA-256 committee signoff #${persisted.ledger[persisted.ledger.length - 1]?.seq ?? 1} on ${persisted.deal.jiraIssueKey}.`,
      reasoningTrace: [
        `1. Loaded vendor deal ${persisted.deal.dealId} (${persisted.deal.jiraIssueKey}).`,
        `2. Enforced anti-requester self-approval guard against ${persisted.deal.requester.graphNodeId}.`,
        `3. Recorded signoff into @forge/kvs ledger (${persisted.verification.entryCount} entries).`,
        `4. Verified FIPS 180-4 SHA-256 chain integrity: ${persisted.verification.latestHash.slice(0, 16)}...`,
        '5. Returned persisted Finance/Legal/InfoSec committee audit status.'
      ],
      citations: {
        jiraKeys: [persisted.deal.jiraIssueKey],
        confluenceIds: [persisted.deal.renewal.contractPageId, persisted.deal.dpa.pageId],
        teamworkGraphNodes: [
          persisted.deal.vendorGraphNodeId,
          persisted.deal.infoSecReviewer.graphNodeId,
          persisted.deal.legalCounsel.graphNodeId,
          persisted.deal.fpaApprover.graphNodeId
        ]
      },
      data: {
        verification: persisted.verification,
        ledger: persisted.ledger
      }
    };
  }
  return dispatchMcpTool(tool, payload.args ?? {}, { deals, ledgers });
});

resolver.define('recordSignoff', async (req) => {
  const payload = (req.payload ?? {}) as {
    dealOrIssueKey: string;
    verdict: ProcurementVerdict;
    approverId: string;
    approverName: string;
    approverRole?: string;
    rationale: string;
    postJiraComment?: boolean;
  };
  const persisted = await persistCommitteeSignoff(payload);
  return {
    ok: persisted.ok,
    error: persisted.error,
    ledger: persisted.ledger,
    verification: persisted.verification
  };
});

resolver.define('exportPoPacket', async (req) => {
  const payload = (req.payload ?? {}) as { dealOrIssueKey?: string };
  const { deals, ledgers } = await loadDealsAndLedgers();
  const deal = findDealByKeyOrId(deals, payload.dealOrIssueKey);
  const ledger = ledgers[deal.dealId] ?? [];
  const evaluation = evaluateProcurementDeal(deal, ledger);
  const topology = analyzeStakeholderTopology(deal, evaluation);

  return {
    dealId: deal.dealId,
    markdown: exportPoPacketMarkdown(deal, evaluation, topology, ledger),
    adf: exportPoPacketAdf(deal, evaluation, topology, ledger)
  };
});

export const handler = resolver.getDefinitions();
