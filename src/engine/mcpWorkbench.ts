import { findDealByKeyOrId } from '../data/fixtures';
import type {
  McpToolExecutionResult,
  McpToolName,
  ProcurementDealRecord,
  ProcurementVerdict,
  SignoffLedgerEntry,
  WhatIfRenegotiationInput
} from '../types';
import { evaluateProcurementDeal } from './procurementEngine';
import { simulateContractRenegotiation } from './renegotiationSimulator';
import { appendSignoffEntry } from './signoffLedger';
import { analyzeStakeholderTopology } from './stakeholderTopology';

export interface McpRuntimeContext {
  deals: ProcurementDealRecord[];
  ledgers: Record<string, SignoffLedgerEntry[]>;
  nowIso?: string;
}

export function dispatchMcpTool(
  tool: McpToolName,
  args: Record<string, unknown>,
  ctx: McpRuntimeContext
): McpToolExecutionResult {
  if (tool === 'audit-vendor-gates') {
    const deal = findDealByKeyOrId(
      ctx.deals,
      typeof args.dealOrIssueKey === 'string' ? args.dealOrIssueKey : undefined
    );
    const ledger = ctx.ledgers[deal.dealId] ?? [];
    const evaluation = evaluateProcurementDeal(deal, ledger);
    const topology = analyzeStakeholderTopology(deal, evaluation);

    return {
      ok: true,
      tool,
      summary: `${deal.jiraIssueKey} (${deal.vendorName}) scored ${evaluation.overallScore}/100 -> ${evaluation.verdict} (${evaluation.blockerCount} blocker(s), ${evaluation.warningCount} warning(s), opt-out slack ${evaluation.optOutSlackDays}d).`,
      reasoningTrace: [
        `1. Loaded vendor deal ${deal.dealId} (${deal.jiraIssueKey}) from Jira procurement context.`,
        `2. Audited SOC2/ISO freshness (${deal.evidence.daysUntilExpiry}d) and DPA/sub-processors on ${deal.dpa.pageId}.`,
        `3. Evaluated auto-renewal opt-out clock: ${deal.renewal.daysUntilOptOutDeadline}d deadline vs ${deal.renewal.terminationNoticeDays}d notice (${evaluation.optOutSlackDays}d slack).`,
        `4. Verified commercial spend ($${deal.commercial.acvUsd.toLocaleString('en-US')} ACV vs $${deal.commercial.budgetCapUsd.toLocaleString('en-US')} cap) and ${deal.commercial.liabilityCapMonths}m liability cap.`,
        `5. Checked Teamwork Graph quorum across InfoSec, Legal, and FP&A plus ${ledger.length} SHA-256 ledger entries.`
      ],
      citations: {
        jiraKeys: [deal.jiraIssueKey],
        confluenceIds: [
          deal.renewal.contractPageId,
          deal.dpa.pageId,
          ...deal.commercial.overlappingVendors.map((v) => v.contractPageId)
        ],
        teamworkGraphNodes: [
          deal.vendorGraphNodeId,
          deal.requester.graphNodeId,
          deal.infoSecReviewer.graphNodeId,
          deal.legalCounsel.graphNodeId,
          deal.fpaApprover.graphNodeId
        ]
      },
      data: {
        deal,
        evaluation,
        topology
      }
    };
  }

  if (tool === 'simulate-contract-renegotiation') {
    const deal = findDealByKeyOrId(
      ctx.deals,
      typeof args.dealOrIssueKey === 'string' ? args.dealOrIssueKey : undefined
    );
    const ledger = ctx.ledgers[deal.dealId] ?? [];
    const simInput: WhatIfRenegotiationInput = {
      attachBridgeLetter: Boolean(args.attachBridgeLetter),
      clearOpenPentestFindings: Boolean(args.clearOpenPentestFindings),
      executeDpaAndApproveSubProcessors: Boolean(args.executeDpaAndApproveSubProcessors),
      optOutDeadlineExtensionDays:
        typeof args.optOutDeadlineExtensionDays === 'number'
          ? args.optOutDeadlineExtensionDays
          : undefined,
      capEvergreenUpliftPct:
        typeof args.capEvergreenUpliftPct === 'number' ? args.capEvergreenUpliftPct : undefined,
      disableAutoRenewal: Boolean(args.disableAutoRenewal),
      negotiatedAcvDiscountPct:
        typeof args.negotiatedAcvDiscountPct === 'number'
          ? args.negotiatedAcvDiscountPct
          : undefined,
      retireDuplicateVendor: Boolean(args.retireDuplicateVendor),
      raiseLiabilityCapMonths:
        typeof args.raiseLiabilityCapMonths === 'number'
          ? args.raiseLiabilityCapMonths
          : undefined,
      enableBreachSupercap2x: Boolean(args.enableBreachSupercap2x),
      grantCommitteeQuorum: Boolean(args.grantCommitteeQuorum)
    };

    const simulation = simulateContractRenegotiation(deal, simInput, ledger);
    return {
      ok: true,
      tool,
      summary: `Simulated ${deal.jiraIssueKey} (${deal.vendorName}): ${simulation.baseline.overallScore}/100 (${simulation.baseline.verdict}) -> ${simulation.simulated.overallScore}/100 (${simulation.simulated.verdict}) [${simulation.scoreDelta >= 0 ? '+' : ''}${simulation.scoreDelta} pts].`,
      reasoningTrace: [
        `1. Cloned ${deal.dealId} non-destructively (no Forge KVS state mutated).`,
        `2. Applied requested compliance, renewal clock, commercial, and legal redline patches.`,
        `3. Re-evaluated all 6 procurement approval gates against corporate policy thresholds.`,
        `4. Computed score delta (${simulation.scoreDelta >= 0 ? '+' : ''}${simulation.scoreDelta}) and ${simulation.newlyPassedGates.length} newly cleared gate(s).`,
        `5. Verified PO release readiness under simulated Finance/Legal/InfoSec quorum.`
      ],
      citations: {
        jiraKeys: [deal.jiraIssueKey],
        confluenceIds: [deal.renewal.contractPageId, deal.dpa.pageId],
        teamworkGraphNodes: [
          deal.vendorGraphNodeId,
          deal.infoSecReviewer.graphNodeId,
          deal.legalCounsel.graphNodeId,
          deal.fpaApprover.graphNodeId
        ]
      },
      data: simulation
    };
  }

  if (tool === 'inspect-renewal-radar') {
    const projectOrVendorKey =
      typeof args.projectOrVendorKey === 'string' && args.projectOrVendorKey.trim().length > 0
        ? args.projectOrVendorKey.trim()
        : 'PROC';
    const verdictFilter =
      typeof args.verdictFilter === 'string' && args.verdictFilter.trim().length > 0
        ? (args.verdictFilter.trim().toUpperCase() as ProcurementVerdict)
        : null;
    const maxRecords =
      typeof args.maxRecords === 'number' && Number.isFinite(args.maxRecords)
        ? Math.max(1, Math.min(25, Math.round(args.maxRecords)))
        : 10;

    const queryUpper = projectOrVendorKey.toUpperCase();
    const matchedDeals = ctx.deals.filter(
      (d) =>
        d.projectKey.toUpperCase() === queryUpper ||
        d.category.toUpperCase().includes(queryUpper) ||
        d.vendorName.toUpperCase().includes(queryUpper) ||
        queryUpper === 'ALL'
    );
    const pool = matchedDeals.length > 0 ? matchedDeals : ctx.deals;

    const ranked = pool
      .map((deal) => {
        const evaluation = evaluateProcurementDeal(deal, ctx.ledgers[deal.dealId] ?? []);
        return {
          dealId: deal.dealId,
          jiraIssueKey: deal.jiraIssueKey,
          vendorName: deal.vendorName,
          category: deal.category,
          acvUsd: deal.commercial.acvUsd,
          tcvUsd: deal.commercial.tcvUsd,
          daysUntilOptOutDeadline: deal.renewal.daysUntilOptOutDeadline,
          terminationNoticeDays: deal.renewal.terminationNoticeDays,
          optOutSlackDays: evaluation.optOutSlackDays,
          evergreenUpliftPct: deal.renewal.evergreenUpliftPct,
          soc2DaysUntilExpiry: deal.evidence.daysUntilExpiry,
          overallScore: evaluation.overallScore,
          verdict: evaluation.verdict,
          blockerCount: evaluation.blockerCount,
          topBlocker: evaluation.topBlockers[0] ?? 'All procurement gates passed'
        };
      })
      .filter((item) => (!verdictFilter ? true : item.verdict === verdictFilter))
      .sort((a, b) => a.optOutSlackDays - b.optOutSlackDays || a.overallScore - b.overallScore)
      .slice(0, maxRecords);

    const totalTcvAtRisk = ranked
      .filter((r) => r.verdict !== 'APPROVED_TO_PO')
      .reduce((acc, r) => acc + r.tcvUsd, 0);

    return {
      ok: true,
      tool,
      summary: `Renewal Radar inspected ${ranked.length} vendor deal(s) for "${projectOrVendorKey}": $${totalTcvAtRisk.toLocaleString('en-US')} TCV requires remediation before PO/renewal.`,
      reasoningTrace: [
        `1. Queried active procurement contracts matching "${projectOrVendorKey}".`,
        `2. Computed opt-out clock slack (deadline minus notice period) for each SaaS contract.`,
        `3. Checked SOC2/ISO attestation runway and unapproved sub-processors.`,
        `4. Ranked deals by tightest auto-renewal opt-out slack and lowest readiness score.`,
        `5. Aggregated TCV exposure requiring Legal, InfoSec, or FP&A action.`
      ],
      citations: {
        jiraKeys: ranked.map((r) => r.jiraIssueKey),
        confluenceIds: pool.map((d) => d.renewal.contractPageId),
        teamworkGraphNodes: pool.map((d) => d.vendorGraphNodeId)
      },
      data: {
        filter: verdictFilter ?? 'ALL',
        totalTcvAtRiskUsd: totalTcvAtRisk,
        contracts: ranked
      }
    };
  }

  // record-committee-signoff
  const deal = findDealByKeyOrId(
    ctx.deals,
    typeof args.dealOrIssueKey === 'string' ? args.dealOrIssueKey : undefined
  );
  const ledger = ctx.ledgers[deal.dealId] ?? [];
  const evaluation = evaluateProcurementDeal(deal, ledger);
  const verdict = String(args.verdict ?? 'REVIEW_REQUIRED').toUpperCase() as ProcurementVerdict;

  const appended = appendSignoffEntry(deal, evaluation, ledger, {
    verdict,
    approverId: String(args.approverId ?? ''),
    approverName: String(args.approverName ?? ''),
    approverRole: typeof args.approverRole === 'string' ? args.approverRole : 'InfoSec Lead',
    rationale: String(args.rationale ?? ''),
    timestampIso: ctx.nowIso
  });

  if (!appended.ok) {
    return {
      ok: false,
      tool,
      summary: appended.error ?? 'Committee signoff rejected.',
      reasoningTrace: [
        `1. Loaded ${deal.dealId} (${deal.jiraIssueKey}) and existing ${ledger.length}-entry SHA-256 ledger.`,
        `2. Checked Anti-Requester Self-Approval Guard against ${deal.requester.accountId}.`,
        `3. Verified evergreen lock-in, quorum, and blocking gate constraints for verdict ${verdict}.`,
        `4. Rejected signoff to preserve procurement separation of duties.`,
        '5. Returned explicit policy rejection without modifying ledger.'
      ],
      citations: {
        jiraKeys: [deal.jiraIssueKey],
        confluenceIds: [deal.renewal.contractPageId, deal.dpa.pageId],
        teamworkGraphNodes: [deal.vendorGraphNodeId, deal.requester.graphNodeId]
      },
      data: {
        verification: appended.verification,
        ledger: appended.ledger
      },
      error: appended.error
    };
  }

  ctx.ledgers[deal.dealId] = appended.ledger;
  const latest = appended.ledger[appended.ledger.length - 1];

  return {
    ok: true,
    tool,
    summary: `Recorded SHA-256 committee signoff #${latest.seq} (${latest.verdict}) by ${latest.approverName} on ${deal.jiraIssueKey}.`,
    reasoningTrace: [
      `1. Loaded ${deal.dealId} (${deal.jiraIssueKey}) and verified existing hash chain.`,
      `2. Confirmed approver ${latest.approverName} (${latest.approverRole}) is independent of buyer ${deal.requester.displayName}.`,
      `3. Validated all PO release gates for target verdict ${latest.verdict}.`,
      `4. Computed FIPS 180-4 SHA-256 hash ${latest.entryHash.slice(0, 16)}... chained from ${latest.prevHash.slice(0, 16)}....`,
      '5. Appended immutable entry to ProcureShield signoff ledger.'
    ],
    citations: {
      jiraKeys: [deal.jiraIssueKey],
      confluenceIds: [deal.renewal.contractPageId, deal.dpa.pageId],
      teamworkGraphNodes: [
        deal.vendorGraphNodeId,
        deal.infoSecReviewer.graphNodeId,
        deal.legalCounsel.graphNodeId,
        deal.fpaApprover.graphNodeId
      ]
    },
    data: {
      entry: latest,
      verification: appended.verification,
      ledger: appended.ledger
    }
  };
}
