import api, { route } from '@forge/api';
import { kvs } from '@forge/kvs';
import { buildInitialLedgers, cloneDeals, findDealByKeyOrId } from '../data/fixtures';
import { evaluateProcurementDeal } from '../engine/procurementEngine';
import {
  appendSignoffEntry,
  exportPoPacketAdf,
  verifyLedgerChain
} from '../engine/signoffLedger';
import { analyzeStakeholderTopology } from '../engine/stakeholderTopology';
import type {
  DealEvaluation,
  LedgerVerificationResult,
  ProcurementDealRecord,
  ProcurementVerdict,
  SignoffLedgerEntry,
  StakeholderTopologyAnalysis,
  WorkspaceState
} from '../types';

const KVS_DEALS_KEY = 'procureshield:deals:v1';
const ledgerStorageKey = (dealId: string): string => `procureshield:ledger:${dealId}:v1`;

export async function loadDealsAndLedgers(): Promise<{
  deals: ProcurementDealRecord[];
  ledgers: Record<string, SignoffLedgerEntry[]>;
}> {
  let deals: ProcurementDealRecord[] = cloneDeals();
  try {
    const stored = await kvs.get<ProcurementDealRecord[]>(KVS_DEALS_KEY);
    if (Array.isArray(stored) && stored.length > 0) {
      deals = stored;
    } else {
      await kvs.set(KVS_DEALS_KEY, deals);
    }
  } catch {
    // Graceful fallback outside Forge KVS runtime
  }

  const defaults = buildInitialLedgers(deals);
  const ledgers: Record<string, SignoffLedgerEntry[]> = {};

  for (const deal of deals) {
    try {
      const storedLedger = await kvs.get<SignoffLedgerEntry[]>(ledgerStorageKey(deal.dealId));
      if (Array.isArray(storedLedger) && storedLedger.length > 0) {
        ledgers[deal.dealId] = storedLedger;
      } else {
        ledgers[deal.dealId] = defaults[deal.dealId] ?? [];
        await kvs.set(ledgerStorageKey(deal.dealId), ledgers[deal.dealId]);
      }
    } catch {
      ledgers[deal.dealId] = defaults[deal.dealId] ?? [];
    }
  }

  return { deals, ledgers };
}

export async function enrichDealFromJiraContext(
  deal: ProcurementDealRecord,
  issueKey?: string | null
): Promise<ProcurementDealRecord> {
  if (!issueKey) return deal;
  try {
    const response = await api.asApp().requestJira(route`/rest/api/3/issue/${issueKey}`, {
      headers: { Accept: 'application/json' }
    });
    if (!response.ok) {
      return deal;
    }
    const issueJson = (await response.json()) as {
      key?: string;
      fields?: { summary?: string; project?: { key?: string } };
    };
    const summary = issueJson.fields?.summary;
    const projectKey = issueJson.fields?.project?.key;
    return {
      ...deal,
      jiraIssueKey: issueJson.key ?? deal.jiraIssueKey,
      projectKey: projectKey ?? deal.projectKey,
      summary: summary ? `${summary} — ${deal.summary}` : deal.summary
    };
  } catch {
    return deal;
  }
}

export async function buildForgeWorkspaceState(options: {
  dealOrIssueKey?: string;
  issueKey?: string | null;
  projectKey?: string | null;
}): Promise<WorkspaceState> {
  const { deals, ledgers } = await loadDealsAndLedgers();
  const targetKey = options.dealOrIssueKey ?? options.issueKey ?? 'PROC-201';
  const baseActive = findDealByKeyOrId(deals, targetKey);
  const enrichedActive = await enrichDealFromJiraContext(baseActive, options.issueKey);

  const resolvedDeals = deals.map((d) =>
    d.dealId === enrichedActive.dealId ? enrichedActive : d
  );

  const evaluations: Record<string, DealEvaluation> = {};
  const topologies: Record<string, StakeholderTopologyAnalysis> = {};
  const ledgerVerifications: Record<string, LedgerVerificationResult> = {};

  for (const deal of resolvedDeals) {
    const ledger = ledgers[deal.dealId] ?? [];
    const ev = evaluateProcurementDeal(deal, ledger);
    evaluations[deal.dealId] = ev;
    topologies[deal.dealId] = analyzeStakeholderTopology(deal, ev);
    ledgerVerifications[deal.dealId] = verifyLedgerChain(ledger);
  }

  return {
    mode: 'forge-live',
    activeDealId: enrichedActive.dealId,
    activeIssueKey: options.issueKey ?? null,
    activeProjectKey: options.projectKey ?? null,
    deals: resolvedDeals,
    evaluations,
    topologies,
    ledgers,
    ledgerVerifications
  };
}

export async function persistCommitteeSignoff(params: {
  dealOrIssueKey: string;
  verdict: ProcurementVerdict;
  approverId: string;
  approverName: string;
  approverRole?: string;
  rationale: string;
  postJiraComment?: boolean;
}): Promise<{
  ok: boolean;
  error?: string;
  deal: ProcurementDealRecord;
  ledger: SignoffLedgerEntry[];
  verification: LedgerVerificationResult;
}> {
  const { deals, ledgers } = await loadDealsAndLedgers();
  const deal = findDealByKeyOrId(deals, params.dealOrIssueKey);
  const existingLedger = ledgers[deal.dealId] ?? [];
  const evaluation = evaluateProcurementDeal(deal, existingLedger);

  const result = appendSignoffEntry(deal, evaluation, existingLedger, {
    verdict: params.verdict,
    approverId: params.approverId,
    approverName: params.approverName,
    approverRole: params.approverRole,
    rationale: params.rationale
  });

  if (!result.ok) {
    return {
      ok: false,
      error: result.error,
      deal,
      ledger: existingLedger,
      verification: result.verification
    };
  }

  try {
    await kvs.set(ledgerStorageKey(deal.dealId), result.ledger);
  } catch {
    // Non-fatal in standalone test contexts
  }

  if (params.postJiraComment) {
    try {
      const updatedEval = evaluateProcurementDeal(deal, result.ledger);
      const updatedTopology = analyzeStakeholderTopology(deal, updatedEval);
      const adfBody = exportPoPacketAdf(deal, updatedEval, updatedTopology, result.ledger);
      await api.asApp().requestJira(route`/rest/api/3/issue/${deal.jiraIssueKey}/comment`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ body: adfBody })
      });
    } catch {
      // Best-effort Jira comment posting when running without live Jira issue
    }
  }

  return {
    ok: true,
    deal,
    ledger: result.ledger,
    verification: result.verification
  };
}
