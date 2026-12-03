export type GateStatus = 'PASS' | 'WARN' | 'FAIL';

export type ProcurementVerdict = 'APPROVED_TO_PO' | 'REVIEW_REQUIRED' | 'PO_BLOCKED';

export type GateKey =
  | 'SOC2_EVIDENCE'
  | 'DPA_RESIDENCY'
  | 'AUTO_RENEWAL_CLOCK'
  | 'SPEND_OVERLAP'
  | 'LIABILITY_PLAYBOOK'
  | 'PROCUREMENT_QUORUM';

export interface StakeholderMember {
  accountId: string;
  displayName: string;
  role: 'Department Buyer' | 'InfoSec Lead' | 'Commercial Legal Counsel' | 'FP&A Finance Director';
  graphNodeId: string;
  teamGraphNodeId: string;
  signedOff: boolean;
  signedOffIso?: string;
}

export interface SubProcessorEntry {
  id: string;
  name: string;
  purpose: string;
  region: 'EU-Central' | 'US-West' | 'US-East' | 'UK-West' | 'Global-Unpinned';
  approved: boolean;
  dpaListed: boolean;
}

export interface EvidenceFreshnessInfo {
  soc2Type2Valid: boolean;
  iso27001Certified: boolean;
  daysUntilExpiry: number;
  hasBridgeLetter: boolean;
  bridgeExtensionDays: number;
  openCriticalPentestFindings: number;
  lastVerifiedIso: string;
  trustCenterUrl: string;
}

export interface DpaResidencyInfo {
  pageId: string;
  title: string;
  dpaSigned: boolean;
  sccExecuted: boolean;
  residencyCompliant: boolean;
  aiTrainingOptOutVerified: boolean;
  dataClassification: 'TIER_1_PII_FINANCE' | 'TIER_2_INTERNAL' | 'TIER_3_PUBLIC';
  subProcessors: SubProcessorEntry[];
}

export interface AutoRenewalClause {
  contractPageId: string;
  contractTitle: string;
  autoRenewalEnabled: boolean;
  terminationNoticeDays: number;
  daysUntilOptOutDeadline: number;
  evergreenUpliftPct: number;
  renewalDateIso: string;
}

export interface CommercialTerms {
  acvUsd: number;
  termMonths: number;
  tcvUsd: number;
  budgetCapUsd: number;
  categoryBenchmarkUsd: number;
  overlappingVendors: {
    vendorName: string;
    contractPageId: string;
    annualOverlapUsd: number;
    retiredInPlan: boolean;
  }[];
  liabilityCapMonths: number;
  hasBreachSupercap: boolean;
  supercapMultiplier: number;
  indemnityScope: 'UNCAPPED_IP_AND_PRIVACY' | 'STANDARD_BILATERAL' | 'VENDOR_FAVORABLE_LIMITED';
}

export interface ProcurementDealRecord {
  dealId: string;
  jiraIssueKey: string;
  projectKey: string;
  vendorName: string;
  category: string;
  summary: string;
  costCenter: string;
  vendorGraphNodeId: string;
  requester: StakeholderMember;
  infoSecReviewer: StakeholderMember;
  legalCounsel: StakeholderMember;
  fpaApprover: StakeholderMember;
  evidence: EvidenceFreshnessInfo;
  dpa: DpaResidencyInfo;
  renewal: AutoRenewalClause;
  commercial: CommercialTerms;
  updatedAtIso: string;
}

export interface GateResult {
  key: GateKey;
  label: string;
  status: GateStatus;
  score: number;
  maxScore: number;
  summary: string;
  metrics: string[];
  blockers: string[];
}

export interface SignoffLedgerEntry {
  seq: number;
  timestampIso: string;
  dealId: string;
  jiraIssueKey: string;
  verdict: ProcurementVerdict;
  approverId: string;
  approverName: string;
  approverRole: string;
  rationale: string;
  readinessScore: number;
  prevHash: string;
  entryHash: string;
}

export interface LedgerVerificationResult {
  valid: boolean;
  entryCount: number;
  brokenAtSeq: number | null;
  latestHash: string;
  message: string;
}

export interface DealEvaluation {
  dealId: string;
  jiraIssueKey: string;
  vendorName: string;
  overallScore: number;
  verdict: ProcurementVerdict;
  gates: GateResult[];
  blockerCount: number;
  warningCount: number;
  optOutSlackDays: number;
  evergreenLockInRisk: boolean;
  requesterSoloApprovalBlocked: boolean;
  quorumSatisfied: boolean;
  ledgerVerification: LedgerVerificationResult;
  topBlockers: string[];
  recommendedActions: string[];
}

export interface WhatIfRenegotiationInput {
  attachBridgeLetter?: boolean;
  clearOpenPentestFindings?: boolean;
  executeDpaAndApproveSubProcessors?: boolean;
  optOutDeadlineExtensionDays?: number;
  capEvergreenUpliftPct?: number;
  disableAutoRenewal?: boolean;
  negotiatedAcvDiscountPct?: number;
  retireDuplicateVendor?: boolean;
  raiseLiabilityCapMonths?: number;
  enableBreachSupercap2x?: boolean;
  grantCommitteeQuorum?: boolean;
}

export interface RenegotiationSimulationResult {
  baseline: DealEvaluation;
  simulated: DealEvaluation;
  scoreDelta: number;
  verdictChanged: boolean;
  newlyPassedGates: string[];
  patchedDeal: ProcurementDealRecord;
}

export interface TopologyNode {
  id: string;
  label: string;
  kind: 'buyer' | 'deal' | 'contract' | 'subprocessor' | 'approver';
  status: 'healthy' | 'warning' | 'blocked';
  meta: string;
  x: number;
  y: number;
}

export interface TopologyEdge {
  from: string;
  to: string;
  label: string;
  status: 'healthy' | 'warning' | 'blocked';
}

export interface StakeholderTopologyAnalysis {
  dealId: string;
  nodes: TopologyNode[];
  edges: TopologyEdge[];
  hasCycles: boolean;
  unapprovedSubProcessors: number;
  pendingQuorumRoles: string[];
  requesterSelfApprovalBlocked: boolean;
  summary: string;
}

export type McpToolName =
  | 'audit-vendor-gates'
  | 'simulate-contract-renegotiation'
  | 'inspect-renewal-radar'
  | 'record-committee-signoff';

export interface McpToolExecutionResult {
  ok: boolean;
  tool: McpToolName;
  summary: string;
  reasoningTrace: string[];
  citations: {
    jiraKeys: string[];
    confluenceIds: string[];
    teamworkGraphNodes: string[];
  };
  data: unknown;
  error?: string;
}

export interface WorkspaceState {
  mode: 'forge-live' | 'standalone-demo';
  activeDealId: string;
  activeIssueKey: string | null;
  activeProjectKey: string | null;
  deals: ProcurementDealRecord[];
  evaluations: Record<string, DealEvaluation>;
  topologies: Record<string, StakeholderTopologyAnalysis>;
  ledgers: Record<string, SignoffLedgerEntry[]>;
  ledgerVerifications: Record<string, LedgerVerificationResult>;
}
