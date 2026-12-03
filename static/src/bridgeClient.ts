import {
  buildInitialLedgers,
  cloneDeals,
  findDealByKeyOrId
} from '../../src/data/fixtures';
import { dispatchMcpTool } from '../../src/engine/mcpWorkbench';
import { evaluateProcurementDeal } from '../../src/engine/procurementEngine';
import { simulateContractRenegotiation } from '../../src/engine/renegotiationSimulator';
import {
  exportPoPacketAdf,
  exportPoPacketMarkdown,
  verifyLedgerChain
} from '../../src/engine/signoffLedger';
import { analyzeStakeholderTopology } from '../../src/engine/stakeholderTopology';
import type {
  DealEvaluation,
  LedgerVerificationResult,
  McpToolExecutionResult,
  McpToolName,
  ProcurementDealRecord,
  ProcurementVerdict,
  RenegotiationSimulationResult,
  SignoffLedgerEntry,
  StakeholderTopologyAnalysis,
  WhatIfRenegotiationInput,
  WorkspaceState
} from '../../src/types';

class StandaloneProcurementStore {
  deals: ProcurementDealRecord[] = cloneDeals();
  ledgers: Record<string, SignoffLedgerEntry[]> = buildInitialLedgers(this.deals);

  getWorkspaceState(dealOrIssueKey?: string): WorkspaceState {
    const active = findDealByKeyOrId(this.deals, dealOrIssueKey ?? 'PROC-201');
    const evaluations: Record<string, DealEvaluation> = {};
    const topologies: Record<string, StakeholderTopologyAnalysis> = {};
    const ledgerVerifications: Record<string, LedgerVerificationResult> = {};

    for (const deal of this.deals) {
      const ledger = this.ledgers[deal.dealId] ?? [];
      const ev = evaluateProcurementDeal(deal, ledger);
      evaluations[deal.dealId] = ev;
      topologies[deal.dealId] = analyzeStakeholderTopology(deal, ev);
      ledgerVerifications[deal.dealId] = verifyLedgerChain(ledger);
    }

    return {
      mode: 'standalone-demo',
      activeDealId: active.dealId,
      activeIssueKey: null,
      activeProjectKey: null,
      deals: this.deals,
      evaluations,
      topologies,
      ledgers: this.ledgers,
      ledgerVerifications
    };
  }
}

type BridgeModule = typeof import('@forge/bridge');
let bridgeModulePromise: Promise<BridgeModule> | null = null;

function hasForgeBridge(): boolean {
  const g = globalThis as { __bridge?: { callBridge?: unknown } };
  return Boolean(g.__bridge && g.__bridge.callBridge);
}

async function getBridge(): Promise<BridgeModule> {
  if (!bridgeModulePromise) {
    bridgeModulePromise = import('@forge/bridge');
  }
  return bridgeModulePromise;
}

const standaloneStore = new StandaloneProcurementStore();
let isForgeHost: boolean | null = null;

async function detectForgeHost(): Promise<boolean> {
  if (isForgeHost !== null) return isForgeHost;
  try {
    if (!hasForgeBridge()) {
      isForgeHost = false;
      return false;
    }
    const bridge = await getBridge();
    const ctx = await Promise.race([
      bridge.view.getContext(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 650))
    ]);
    isForgeHost = Boolean(ctx && typeof ctx === 'object');
  } catch {
    isForgeHost = false;
  }
  return isForgeHost;
}

async function invokeForge<T>(fnKey: string, payload?: Record<string, unknown>): Promise<T> {
  const bridge = await getBridge();
  const res = await bridge.invoke<T>(fnKey, payload);
  if (res && typeof res === 'object' && 'body' in res) {
    return (res as unknown as { body: T }).body;
  }
  return res as T;
}

export async function fetchWorkspaceState(dealOrIssueKey?: string): Promise<WorkspaceState> {
  const forge = await detectForgeHost();
  if (forge) {
    try {
      return await invokeForge<WorkspaceState>('getWorkspaceState', { dealOrIssueKey });
    } catch {
      // Fall back cleanly if Forge resolver is unavailable
    }
  }
  return standaloneStore.getWorkspaceState(dealOrIssueKey);
}

export async function runRenegotiationSimulation(
  dealOrIssueKey: string,
  simulation: WhatIfRenegotiationInput
): Promise<RenegotiationSimulationResult> {
  const forge = await detectForgeHost();
  if (forge) {
    try {
      return await invokeForge<RenegotiationSimulationResult>('simulateRenegotiation', {
        dealOrIssueKey,
        simulation
      });
    } catch {
      // Fall back locally
    }
  }
  const deal = findDealByKeyOrId(standaloneStore.deals, dealOrIssueKey);
  const ledger = standaloneStore.ledgers[deal.dealId] ?? [];
  return simulateContractRenegotiation(deal, simulation, ledger);
}

export async function executeMcpToolCall(
  tool: McpToolName,
  args: Record<string, unknown>
): Promise<McpToolExecutionResult> {
  const forge = await detectForgeHost();
  if (forge) {
    try {
      return await invokeForge<McpToolExecutionResult>('runMcpTool', { tool, args });
    } catch {
      // Fall back locally
    }
  }
  return dispatchMcpTool(tool, args, {
    deals: standaloneStore.deals,
    ledgers: standaloneStore.ledgers,
    nowIso: new Date().toISOString()
  });
}

export async function submitCommitteeSignoff(payload: {
  dealOrIssueKey: string;
  verdict: ProcurementVerdict;
  approverId: string;
  approverName: string;
  approverRole?: string;
  rationale: string;
  postJiraComment: boolean;
}): Promise<{
  ok: boolean;
  error?: string;
  ledger: SignoffLedgerEntry[];
  verification: LedgerVerificationResult;
}> {
  const forge = await detectForgeHost();
  if (forge) {
    try {
      return await invokeForge<{
        ok: boolean;
        error?: string;
        ledger: SignoffLedgerEntry[];
        verification: LedgerVerificationResult;
      }>('recordSignoff', payload);
    } catch {
      // Fall back locally
    }
  }
  const deal = findDealByKeyOrId(standaloneStore.deals, payload.dealOrIssueKey);
  const res = dispatchMcpTool(
    'record-committee-signoff',
    {
      dealOrIssueKey: deal.dealId,
      verdict: payload.verdict,
      approverId: payload.approverId,
      approverName: payload.approverName,
      approverRole: payload.approverRole ?? 'InfoSec Lead',
      rationale: payload.rationale
    },
    {
      deals: standaloneStore.deals,
      ledgers: standaloneStore.ledgers,
      nowIso: new Date().toISOString()
    }
  );
  const ledger = standaloneStore.ledgers[deal.dealId] ?? [];
  return {
    ok: res.ok,
    error: res.error,
    ledger,
    verification: verifyLedgerChain(ledger)
  };
}

export async function generatePoPacket(dealOrIssueKey: string): Promise<{
  dealId: string;
  markdown: string;
  adf: ReturnType<typeof exportPoPacketAdf>;
}> {
  const forge = await detectForgeHost();
  if (forge) {
    try {
      return await invokeForge<{
        dealId: string;
        markdown: string;
        adf: ReturnType<typeof exportPoPacketAdf>;
      }>('exportPoPacket', { dealOrIssueKey });
    } catch {
      // Fall back locally
    }
  }
  const deal = findDealByKeyOrId(standaloneStore.deals, dealOrIssueKey);
  const ledger = standaloneStore.ledgers[deal.dealId] ?? [];
  const evaluation = evaluateProcurementDeal(deal, ledger);
  const topology = analyzeStakeholderTopology(deal, evaluation);
  return {
    dealId: deal.dealId,
    markdown: exportPoPacketMarkdown(deal, evaluation, topology, ledger),
    adf: exportPoPacketAdf(deal, evaluation, topology, ledger)
  };
}
