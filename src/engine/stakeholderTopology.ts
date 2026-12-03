import type {
  DealEvaluation,
  ProcurementDealRecord,
  StakeholderTopologyAnalysis,
  TopologyEdge,
  TopologyNode
} from '../types';

function detectCycles(nodes: TopologyNode[], edges: TopologyEdge[]): boolean {
  const adjacency = new Map<string, string[]>();
  for (const n of nodes) adjacency.set(n.id, []);
  for (const e of edges) {
    const list = adjacency.get(e.from);
    if (list) list.push(e.to);
  }

  const state = new Map<string, 0 | 1 | 2>();
  function dfs(id: string): boolean {
    const s = state.get(id) ?? 0;
    if (s === 1) return true;
    if (s === 2) return false;
    state.set(id, 1);
    for (const next of adjacency.get(id) ?? []) {
      if (dfs(next)) return true;
    }
    state.set(id, 2);
    return false;
  }

  for (const n of nodes) {
    if ((state.get(n.id) ?? 0) === 0 && dfs(n.id)) return true;
  }
  return false;
}

export function analyzeStakeholderTopology(
  deal: ProcurementDealRecord,
  evaluation: DealEvaluation
): StakeholderTopologyAnalysis {
  const unapprovedSubProcessors = deal.dpa.subProcessors.filter(
    (sp) => !sp.approved || !sp.dpaListed
  ).length;
  const pendingQuorumRoles: string[] = [];
  if (!deal.infoSecReviewer.signedOff) pendingQuorumRoles.push('InfoSec Lead');
  if (!deal.legalCounsel.signedOff) pendingQuorumRoles.push('Commercial Legal Counsel');
  if (!deal.fpaApprover.signedOff) pendingQuorumRoles.push('FP&A Finance Director');

  const dealStatus: TopologyNode['status'] =
    evaluation.verdict === 'APPROVED_TO_PO'
      ? 'healthy'
      : evaluation.verdict === 'REVIEW_REQUIRED'
        ? 'warning'
        : 'blocked';

  const contractStatus: TopologyNode['status'] =
    evaluation.evergreenLockInRisk || !deal.dpa.dpaSigned
      ? 'blocked'
      : !deal.dpa.sccExecuted || deal.renewal.evergreenUpliftPct > 5
        ? 'warning'
        : 'healthy';

  const subProcStatus: TopologyNode['status'] =
    unapprovedSubProcessors > 0 || !deal.dpa.residencyCompliant ? 'blocked' : 'healthy';

  const nodes: TopologyNode[] = [
    {
      id: deal.requester.graphNodeId,
      label: deal.requester.displayName,
      kind: 'buyer',
      status: evaluation.requesterSoloApprovalBlocked ? 'warning' : 'healthy',
      meta: `Dept Buyer (${deal.costCenter.split(' ')[0]})`,
      x: 90,
      y: 150
    },
    {
      id: deal.vendorGraphNodeId,
      label: `${deal.jiraIssueKey} · $${Math.round(deal.commercial.acvUsd / 1000)}k`,
      kind: 'deal',
      status: dealStatus,
      meta: deal.vendorName.slice(0, 22),
      x: 314,
      y: 150
    },
    {
      id: deal.renewal.contractPageId,
      label: deal.renewal.contractPageId,
      kind: 'contract',
      status: contractStatus,
      meta: `Opt-out ${deal.renewal.daysUntilOptOutDeadline}d / ${deal.renewal.terminationNoticeDays}d`,
      x: 544,
      y: 84
    },
    {
      id: `${deal.dpa.pageId}:subproc`,
      label: `${deal.dpa.subProcessors.length} Sub-Processor(s)`,
      kind: 'subprocessor',
      status: subProcStatus,
      meta:
        unapprovedSubProcessors > 0
          ? `${unapprovedSubProcessors} unapproved (${deal.dpa.subProcessors.find((s) => !s.approved)?.region ?? 'Unpinned'})`
          : `Pinned (${deal.dpa.subProcessors.map((s) => s.region).join(', ')})`,
      x: 544,
      y: 216
    },
    {
      id: deal.infoSecReviewer.graphNodeId,
      label: deal.infoSecReviewer.displayName,
      kind: 'approver',
      status: deal.infoSecReviewer.signedOff ? 'healthy' : 'blocked',
      meta: `InfoSec (${deal.infoSecReviewer.signedOff ? 'Signed' : 'Pending'})`,
      x: 794,
      y: 60
    },
    {
      id: deal.legalCounsel.graphNodeId,
      label: deal.legalCounsel.displayName,
      kind: 'approver',
      status: deal.legalCounsel.signedOff ? 'healthy' : 'warning',
      meta: `Legal (${deal.legalCounsel.signedOff ? 'Signed' : 'Pending'})`,
      x: 794,
      y: 150
    },
    {
      id: deal.fpaApprover.graphNodeId,
      label: deal.fpaApprover.displayName,
      kind: 'approver',
      status: deal.fpaApprover.signedOff ? 'healthy' : 'blocked',
      meta: `FP&A (${deal.fpaApprover.signedOff ? 'Signed' : 'Pending'})`,
      x: 794,
      y: 240
    }
  ];

  const edges: TopologyEdge[] = [
    {
      from: deal.requester.graphNodeId,
      to: deal.vendorGraphNodeId,
      label: 'requests PO',
      status: evaluation.requesterSoloApprovalBlocked ? 'warning' : 'healthy'
    },
    {
      from: deal.vendorGraphNodeId,
      to: deal.renewal.contractPageId,
      label: 'governed by',
      status: contractStatus
    },
    {
      from: deal.vendorGraphNodeId,
      to: `${deal.dpa.pageId}:subproc`,
      label: 'processes via',
      status: subProcStatus
    },
    {
      from: deal.renewal.contractPageId,
      to: deal.legalCounsel.graphNodeId,
      label: 'redline review',
      status: deal.legalCounsel.signedOff ? 'healthy' : 'warning'
    },
    {
      from: `${deal.dpa.pageId}:subproc`,
      to: deal.infoSecReviewer.graphNodeId,
      label: 'SOC2/DPA gate',
      status: deal.infoSecReviewer.signedOff ? 'healthy' : 'blocked'
    },
    {
      from: deal.vendorGraphNodeId,
      to: deal.fpaApprover.graphNodeId,
      label: 'TCV & uplift',
      status: deal.fpaApprover.signedOff ? 'healthy' : 'blocked'
    }
  ];

  const hasCycles = detectCycles(nodes, edges);
  const summary =
    pendingQuorumRoles.length === 0 && unapprovedSubProcessors === 0
      ? `Cycle-free Teamwork Graph quorum verified across InfoSec, Legal, and FP&A with ${deal.dpa.subProcessors.length} approved sub-processor(s).`
      : `${pendingQuorumRoles.length} pending committee signoff(s) (${pendingQuorumRoles.join(', ')}) and ${unapprovedSubProcessors} unapproved sub-processor(s).`;

  return {
    dealId: deal.dealId,
    nodes,
    edges,
    hasCycles,
    unapprovedSubProcessors,
    pendingQuorumRoles,
    requesterSelfApprovalBlocked: evaluation.requesterSoloApprovalBlocked,
    summary
  };
}
