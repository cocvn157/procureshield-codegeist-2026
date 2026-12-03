import { dispatchMcpTool } from '../engine/mcpWorkbench';
import { loadDealsAndLedgers, persistCommitteeSignoff } from '../services/forgeDataService';
import type { ProcurementVerdict } from '../types';

function extractPayload(event: unknown): Record<string, unknown> {
  if (!event || typeof event !== 'object') return {};
  const obj = event as Record<string, unknown>;
  if (obj.payload && typeof obj.payload === 'object') {
    return obj.payload as Record<string, unknown>;
  }
  return obj;
}

export async function auditVendorGatesAction(event: unknown) {
  const args = extractPayload(event);
  const { deals, ledgers } = await loadDealsAndLedgers();
  return dispatchMcpTool('audit-vendor-gates', args, { deals, ledgers });
}

export async function simulateContractRenegotiationAction(event: unknown) {
  const args = extractPayload(event);
  const { deals, ledgers } = await loadDealsAndLedgers();
  return dispatchMcpTool('simulate-contract-renegotiation', args, { deals, ledgers });
}

export async function inspectRenewalRadarAction(event: unknown) {
  const args = extractPayload(event);
  const { deals, ledgers } = await loadDealsAndLedgers();
  return dispatchMcpTool('inspect-renewal-radar', args, { deals, ledgers });
}

export async function recordCommitteeSignoffAction(event: unknown) {
  const args = extractPayload(event);
  const { deals, ledgers } = await loadDealsAndLedgers();
  const persisted = await persistCommitteeSignoff({
    dealOrIssueKey: String(args.dealOrIssueKey ?? 'PROC-201'),
    verdict: String(args.verdict ?? 'REVIEW_REQUIRED').toUpperCase() as ProcurementVerdict,
    approverId: String(args.approverId ?? ''),
    approverName: String(args.approverName ?? ''),
    approverRole: typeof args.approverRole === 'string' ? args.approverRole : 'InfoSec Lead',
    rationale: String(args.rationale ?? ''),
    postJiraComment: Boolean(args.postJiraComment)
  });

  if (!persisted.ok) {
    return dispatchMcpTool('record-committee-signoff', args, { deals, ledgers });
  }

  ledgers[persisted.deal.dealId] = persisted.ledger;
  return dispatchMcpTool(
    'audit-vendor-gates',
    { dealOrIssueKey: persisted.deal.dealId },
    { deals, ledgers }
  );
}
