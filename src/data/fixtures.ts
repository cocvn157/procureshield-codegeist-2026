import type {
  ProcurementDealRecord,
  SignoffLedgerEntry
} from '../types';
import { computeSignoffHash, GENESIS_HASH } from '../engine/signoffLedger';

export const FIXTURE_DEALS: ProcurementDealRecord[] = [
  {
    dealId: 'PROC-201',
    jiraIssueKey: 'PROC-201',
    projectKey: 'PROC',
    vendorName: 'VeloceTelemetry Cloud',
    category: 'Observability & APM',
    summary: '24-month enterprise APM telemetry subscription renewal and ingestion tier expansion',
    costCenter: 'CC-4100 Platform Engineering',
    vendorGraphNodeId: 'tg:vendor:velocetelemetry-cloud',
    requester: {
      accountId: 'usr-buyer-elena',
      displayName: 'Elena Vance',
      role: 'Department Buyer',
      graphNodeId: 'tg:user:buyer-elena',
      teamGraphNodeId: 'tg:team:platform-eng',
      signedOff: true,
      signedOffIso: '2026-12-01T09:15:00Z'
    },
    infoSecReviewer: {
      accountId: 'usr-infosec-priya',
      displayName: 'Priya Nair',
      role: 'InfoSec Lead',
      graphNodeId: 'tg:user:infosec-priya',
      teamGraphNodeId: 'tg:team:infosec-grc',
      signedOff: false
    },
    legalCounsel: {
      accountId: 'usr-legal-marcus',
      displayName: 'Marcus Holloway',
      role: 'Commercial Legal Counsel',
      graphNodeId: 'tg:user:legal-marcus',
      teamGraphNodeId: 'tg:team:commercial-legal',
      signedOff: false
    },
    fpaApprover: {
      accountId: 'usr-fpa-david',
      displayName: 'David Park',
      role: 'FP&A Finance Director',
      graphNodeId: 'tg:user:fpa-david',
      teamGraphNodeId: 'tg:team:fpa-procurement',
      signedOff: false
    },
    evidence: {
      soc2Type2Valid: false,
      iso27001Certified: false,
      daysUntilExpiry: -14,
      hasBridgeLetter: false,
      bridgeExtensionDays: 0,
      openCriticalPentestFindings: 1,
      lastVerifiedIso: '2025-11-18T10:00:00Z',
      trustCenterUrl: 'https://trust.velocetelemetry.example/soc2'
    },
    dpa: {
      pageId: 'CONF-DPA-201',
      title: 'VeloceTelemetry DPA & Sub-Processor Schedule',
      dpaSigned: true,
      sccExecuted: false,
      residencyCompliant: false,
      aiTrainingOptOutVerified: true,
      dataClassification: 'TIER_1_PII_FINANCE',
      subProcessors: [
        {
          id: 'sp-aws-eu',
          name: 'AWS eu-central-1',
          purpose: 'EU trace storage',
          region: 'EU-Central',
          approved: true,
          dpaListed: true
        },
        {
          id: 'sp-relay-useast',
          name: 'RelayIngest US-East',
          purpose: 'Fallback log buffer',
          region: 'US-East',
          approved: false,
          dpaListed: false
        }
      ]
    },
    renewal: {
      contractPageId: 'CONF-PROC-201',
      contractTitle: 'VeloceTelemetry MSA & Order Form #4',
      autoRenewalEnabled: true,
      terminationNoticeDays: 60,
      daysUntilOptOutDeadline: 18,
      evergreenUpliftPct: 12,
      renewalDateIso: '2027-02-19T00:00:00Z'
    },
    commercial: {
      acvUsd: 186000,
      termMonths: 24,
      tcvUsd: 372000,
      budgetCapUsd: 150000,
      categoryBenchmarkUsd: 145000,
      overlappingVendors: [
        {
          vendorName: 'Datadog Enterprise',
          contractPageId: 'CONF-PROC-088',
          annualOverlapUsd: 74000,
          retiredInPlan: false
        }
      ],
      liabilityCapMonths: 3,
      hasBreachSupercap: false,
      supercapMultiplier: 0,
      indemnityScope: 'VENDOR_FAVORABLE_LIMITED'
    },
    updatedAtIso: '2026-12-03T04:10:00Z'
  },
  {
    dealId: 'PROC-204',
    jiraIssueKey: 'PROC-204',
    projectKey: 'PROC',
    vendorName: 'LedgerPulse Treasury API',
    category: 'FinOps Reconciliation',
    summary: 'Automated multi-bank treasury feed & ERP journal reconciliation license',
    costCenter: 'CC-2200 Corporate Treasury',
    vendorGraphNodeId: 'tg:vendor:ledgerpulse-api',
    requester: {
      accountId: 'usr-buyer-claire',
      displayName: 'Claire Bennett',
      role: 'Department Buyer',
      graphNodeId: 'tg:user:buyer-claire',
      teamGraphNodeId: 'tg:team:treasury-ops',
      signedOff: true,
      signedOffIso: '2026-11-29T14:20:00Z'
    },
    infoSecReviewer: {
      accountId: 'usr-infosec-priya',
      displayName: 'Priya Nair',
      role: 'InfoSec Lead',
      graphNodeId: 'tg:user:infosec-priya',
      teamGraphNodeId: 'tg:team:infosec-grc',
      signedOff: true,
      signedOffIso: '2026-12-01T16:40:00Z'
    },
    legalCounsel: {
      accountId: 'usr-legal-marcus',
      displayName: 'Marcus Holloway',
      role: 'Commercial Legal Counsel',
      graphNodeId: 'tg:user:legal-marcus',
      teamGraphNodeId: 'tg:team:commercial-legal',
      signedOff: false
    },
    fpaApprover: {
      accountId: 'usr-fpa-david',
      displayName: 'David Park',
      role: 'FP&A Finance Director',
      graphNodeId: 'tg:user:fpa-david',
      teamGraphNodeId: 'tg:team:fpa-procurement',
      signedOff: true,
      signedOffIso: '2026-12-02T11:05:00Z'
    },
    evidence: {
      soc2Type2Valid: true,
      iso27001Certified: true,
      daysUntilExpiry: 26,
      hasBridgeLetter: false,
      bridgeExtensionDays: 0,
      openCriticalPentestFindings: 0,
      lastVerifiedIso: '2026-11-25T09:00:00Z',
      trustCenterUrl: 'https://trust.ledgerpulse.example/compliance'
    },
    dpa: {
      pageId: 'CONF-DPA-204',
      title: 'LedgerPulse GDPR DPA & Bank Feed Addendum',
      dpaSigned: true,
      sccExecuted: true,
      residencyCompliant: true,
      aiTrainingOptOutVerified: true,
      dataClassification: 'TIER_1_PII_FINANCE',
      subProcessors: [
        {
          id: 'sp-gcp-eu',
          name: 'GCP europe-west3',
          purpose: 'Encrypted ledger vault',
          region: 'EU-Central',
          approved: true,
          dpaListed: true
        }
      ]
    },
    renewal: {
      contractPageId: 'CONF-PROC-204',
      contractTitle: 'LedgerPulse Order Form #2',
      autoRenewalEnabled: true,
      terminationNoticeDays: 45,
      daysUntilOptOutDeadline: 78,
      evergreenUpliftPct: 7,
      renewalDateIso: '2027-04-06T00:00:00Z'
    },
    commercial: {
      acvUsd: 94000,
      termMonths: 12,
      tcvUsd: 94000,
      budgetCapUsd: 100000,
      categoryBenchmarkUsd: 96000,
      overlappingVendors: [],
      liabilityCapMonths: 12,
      hasBreachSupercap: true,
      supercapMultiplier: 1.5,
      indemnityScope: 'STANDARD_BILATERAL'
    },
    updatedAtIso: '2026-12-02T17:30:00Z'
  },
  {
    dealId: 'PROC-209',
    jiraIssueKey: 'PROC-209',
    projectKey: 'PROC',
    vendorName: 'VaultSign eContract Pro',
    category: 'Contract Lifecycle Management',
    summary: 'Enterprise CLM workflow & qualified eSignature annual agreement',
    costCenter: 'CC-1150 Revenue Operations',
    vendorGraphNodeId: 'tg:vendor:vaultsign-clm',
    requester: {
      accountId: 'usr-buyer-nadia',
      displayName: 'Nadia Ortiz',
      role: 'Department Buyer',
      graphNodeId: 'tg:user:buyer-nadia',
      teamGraphNodeId: 'tg:team:rev-ops',
      signedOff: true,
      signedOffIso: '2026-11-20T08:45:00Z'
    },
    infoSecReviewer: {
      accountId: 'usr-infosec-priya',
      displayName: 'Priya Nair',
      role: 'InfoSec Lead',
      graphNodeId: 'tg:user:infosec-priya',
      teamGraphNodeId: 'tg:team:infosec-grc',
      signedOff: true,
      signedOffIso: '2026-11-22T15:10:00Z'
    },
    legalCounsel: {
      accountId: 'usr-legal-marcus',
      displayName: 'Marcus Holloway',
      role: 'Commercial Legal Counsel',
      graphNodeId: 'tg:user:legal-marcus',
      teamGraphNodeId: 'tg:team:commercial-legal',
      signedOff: true,
      signedOffIso: '2026-11-24T13:20:00Z'
    },
    fpaApprover: {
      accountId: 'usr-fpa-david',
      displayName: 'David Park',
      role: 'FP&A Finance Director',
      graphNodeId: 'tg:user:fpa-david',
      teamGraphNodeId: 'tg:team:fpa-procurement',
      signedOff: true,
      signedOffIso: '2026-11-25T10:05:00Z'
    },
    evidence: {
      soc2Type2Valid: true,
      iso27001Certified: true,
      daysUntilExpiry: 210,
      hasBridgeLetter: true,
      bridgeExtensionDays: 90,
      openCriticalPentestFindings: 0,
      lastVerifiedIso: '2026-11-21T12:00:00Z',
      trustCenterUrl: 'https://trust.vaultsign.example/audit'
    },
    dpa: {
      pageId: 'CONF-DPA-209',
      title: 'VaultSign Signed DPA & EU eIDAS Schedule',
      dpaSigned: true,
      sccExecuted: true,
      residencyCompliant: true,
      aiTrainingOptOutVerified: true,
      dataClassification: 'TIER_1_PII_FINANCE',
      subProcessors: [
        {
          id: 'sp-azure-eu',
          name: 'Azure West Europe',
          purpose: 'Contract archive & KMS',
          region: 'EU-Central',
          approved: true,
          dpaListed: true
        },
        {
          id: 'sp-aws-uswest',
          name: 'AWS us-west-2',
          purpose: 'US signing relay',
          region: 'US-West',
          approved: true,
          dpaListed: true
        }
      ]
    },
    renewal: {
      contractPageId: 'CONF-PROC-209',
      contractTitle: 'VaultSign Master Enterprise Agreement',
      autoRenewalEnabled: true,
      terminationNoticeDays: 30,
      daysUntilOptOutDeadline: 145,
      evergreenUpliftPct: 3,
      renewalDateIso: '2027-05-28T00:00:00Z'
    },
    commercial: {
      acvUsd: 128000,
      termMonths: 36,
      tcvUsd: 384000,
      budgetCapUsd: 135000,
      categoryBenchmarkUsd: 132000,
      overlappingVendors: [],
      liabilityCapMonths: 12,
      hasBreachSupercap: true,
      supercapMultiplier: 2,
      indemnityScope: 'UNCAPPED_IP_AND_PRIVACY'
    },
    updatedAtIso: '2026-11-25T10:15:00Z'
  },
  {
    dealId: 'PROC-215',
    jiraIssueKey: 'PROC-215',
    projectKey: 'PROC',
    vendorName: 'PromptForge Copilot Enterprise',
    category: 'AI Support Assistant',
    summary: 'Customer support ticket summarization & generative reply seat expansion',
    costCenter: 'CC-3300 Customer Support',
    vendorGraphNodeId: 'tg:vendor:promptforge-ai',
    requester: {
      accountId: 'usr-buyer-derek',
      displayName: 'Derek Sato',
      role: 'Department Buyer',
      graphNodeId: 'tg:user:buyer-derek',
      teamGraphNodeId: 'tg:team:support-ops',
      signedOff: true,
      signedOffIso: '2026-12-01T11:10:00Z'
    },
    infoSecReviewer: {
      accountId: 'usr-infosec-priya',
      displayName: 'Priya Nair',
      role: 'InfoSec Lead',
      graphNodeId: 'tg:user:infosec-priya',
      teamGraphNodeId: 'tg:team:infosec-grc',
      signedOff: false
    },
    legalCounsel: {
      accountId: 'usr-legal-marcus',
      displayName: 'Marcus Holloway',
      role: 'Commercial Legal Counsel',
      graphNodeId: 'tg:user:legal-marcus',
      teamGraphNodeId: 'tg:team:commercial-legal',
      signedOff: false
    },
    fpaApprover: {
      accountId: 'usr-fpa-david',
      displayName: 'David Park',
      role: 'FP&A Finance Director',
      graphNodeId: 'tg:user:fpa-david',
      teamGraphNodeId: 'tg:team:fpa-procurement',
      signedOff: false
    },
    evidence: {
      soc2Type2Valid: true,
      iso27001Certified: false,
      daysUntilExpiry: 95,
      hasBridgeLetter: false,
      bridgeExtensionDays: 0,
      openCriticalPentestFindings: 0,
      lastVerifiedIso: '2026-11-10T15:00:00Z',
      trustCenterUrl: 'https://trust.promptforge.example/soc2'
    },
    dpa: {
      pageId: 'CONF-DPA-215',
      title: 'PromptForge AI Processing Addendum',
      dpaSigned: true,
      sccExecuted: true,
      residencyCompliant: false,
      aiTrainingOptOutVerified: false,
      dataClassification: 'TIER_1_PII_FINANCE',
      subProcessors: [
        {
          id: 'sp-llm-global',
          name: 'Unpinned LLM Inference Cluster',
          purpose: 'Prompt completion',
          region: 'Global-Unpinned',
          approved: false,
          dpaListed: false
        }
      ]
    },
    renewal: {
      contractPageId: 'CONF-PROC-215',
      contractTitle: 'PromptForge Annual SaaS Order',
      autoRenewalEnabled: true,
      terminationNoticeDays: 90,
      daysUntilOptOutDeadline: 52,
      evergreenUpliftPct: 10,
      renewalDateIso: '2027-04-24T00:00:00Z'
    },
    commercial: {
      acvUsd: 142000,
      termMonths: 12,
      tcvUsd: 142000,
      budgetCapUsd: 125000,
      categoryBenchmarkUsd: 118000,
      overlappingVendors: [
        {
          vendorName: 'Atlassian Rovo Enterprise',
          contractPageId: 'CONF-PROC-102',
          annualOverlapUsd: 68000,
          retiredInPlan: false
        }
      ],
      liabilityCapMonths: 6,
      hasBreachSupercap: false,
      supercapMultiplier: 0,
      indemnityScope: 'VENDOR_FAVORABLE_LIMITED'
    },
    updatedAtIso: '2026-12-03T02:20:00Z'
  }
];

export function cloneDeals(): ProcurementDealRecord[] {
  return JSON.parse(JSON.stringify(FIXTURE_DEALS)) as ProcurementDealRecord[];
}

export function findDealByKeyOrId(
  deals: ProcurementDealRecord[],
  keyOrId?: string | null
): ProcurementDealRecord {
  if (!keyOrId) return deals[0];
  const normalized = keyOrId.trim().toUpperCase();
  return (
    deals.find(
      (deal) =>
        deal.dealId.toUpperCase() === normalized ||
        deal.jiraIssueKey.toUpperCase() === normalized ||
        deal.vendorName.toUpperCase().includes(normalized)
    ) ?? deals[0]
  );
}

export function buildInitialLedgers(
  deals: ProcurementDealRecord[]
): Record<string, SignoffLedgerEntry[]> {
  const ledgers: Record<string, SignoffLedgerEntry[]> = {};
  for (const deal of deals) {
    if (deal.dealId === 'PROC-209') {
      const base = {
        seq: 1,
        timestampIso: '2026-11-25T10:15:00Z',
        dealId: deal.dealId,
        jiraIssueKey: deal.jiraIssueKey,
        verdict: 'APPROVED_TO_PO' as const,
        approverId: deal.fpaApprover.accountId,
        approverName: deal.fpaApprover.displayName,
        approverRole: deal.fpaApprover.role,
        rationale:
          'Verified SOC2 Type II + ISO 27001 active, EU/US-West DPA SCCs signed, 3% uplift cap, 2x cyber supercap, and full InfoSec/Legal/FP&A quorum.',
        readinessScore: 100,
        prevHash: GENESIS_HASH
      };
      ledgers[deal.dealId] = [
        {
          ...base,
          entryHash: computeSignoffHash(base)
        }
      ];
    } else {
      ledgers[deal.dealId] = [];
    }
  }
  return ledgers;
}
