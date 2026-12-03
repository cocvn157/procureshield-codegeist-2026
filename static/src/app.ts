import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/600.css';

import {
  tamperLedgerForDrill,
  verifyLedgerChain
} from '../../src/engine/signoffLedger';
import { simulateContractRenegotiation } from '../../src/engine/renegotiationSimulator';
import type {
  DealEvaluation,
  GateStatus,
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
import {
  executeMcpToolCall,
  fetchWorkspaceState,
  generatePoPacket,
  runRenegotiationSimulation,
  submitCommitteeSignoff
} from './bridgeClient';

type TabKey = 'gates' | 'quorum' | 'radar';

interface AppState {
  workspace: WorkspaceState | null;
  activeTab: TabKey;
  selectedDealId: string;
  simInput: WhatIfRenegotiationInput;
  simResult: RenegotiationSimulationResult | null;
  radarFilter: 'ALL' | ProcurementVerdict;
  mcpTool: McpToolName;
  mcpResult: McpToolExecutionResult | null;
  approverId: string;
  signoffVerdict: ProcurementVerdict;
  signoffRationale: string;
  signoffPostJira: boolean;
  signoffFeedback: { ok: boolean; text: string } | null;
  tamperDrillActive: boolean;
  tamperedLedger: SignoffLedgerEntry[] | null;
  exportedFormat: 'markdown' | 'adf' | null;
  exportedText: string;
}

const state: AppState = {
  workspace: null,
  activeTab: 'gates',
  selectedDealId: 'PROC-201',
  simInput: {},
  simResult: null,
  radarFilter: 'ALL',
  mcpTool: 'audit-vendor-gates',
  mcpResult: null,
  approverId: 'usr-infosec-priya',
  signoffVerdict: 'APPROVED_TO_PO',
  signoffRationale:
    'Verified SOC2 Type II bridge letter, executed GDPR v2021 SCCs, 45d opt-out slack, 2x breach supercap, and committee quorum.',
  signoffPostJira: false,
  signoffFeedback: null,
  tamperDrillActive: false,
  tamperedLedger: null,
  exportedFormat: null,
  exportedText: ''
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function svgIcon(
  name:
    | 'shield'
    | 'check'
    | 'alert'
    | 'x'
    | 'clock'
    | 'lock'
    | 'scale'
    | 'users'
    | 'terminal'
    | 'file'
    | 'dollar'
): string {
  const paths: Record<typeof name, string> = {
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    alert:
      '<path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/>',
    x: '<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    scale:
      '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
    users:
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    terminal: '<path d="m4 17 6-6-6-6"/><path d="M12 19h8"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/>',
    dollar: '<path d="M12 2v20"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>'
  };
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}

function statusPill(status: GateStatus): string {
  const icon = status === 'PASS' ? svgIcon('check') : status === 'WARN' ? svgIcon('alert') : svgIcon('x');
  return `<span class="verdict-pill status-${status}">${icon}<span>${status}</span></span>`;
}

function verdictLabel(verdict: ProcurementVerdict): string {
  if (verdict === 'APPROVED_TO_PO') return 'Approved to PO';
  if (verdict === 'REVIEW_REQUIRED') return 'Review required';
  return 'PO blocked';
}

function verdictPill(verdict: ProcurementVerdict): string {
  const icon =
    verdict === 'APPROVED_TO_PO'
      ? svgIcon('check')
      : verdict === 'REVIEW_REQUIRED'
        ? svgIcon('alert')
        : svgIcon('x');
  return `<span class="verdict-pill verdict-${verdict}">${icon}<span>${verdictLabel(verdict)}</span></span>`;
}

function gateIcon(key: string): string {
  if (key === 'SOC2_EVIDENCE') return svgIcon('shield');
  if (key === 'DPA_RESIDENCY') return svgIcon('lock');
  if (key === 'AUTO_RENEWAL_CLOCK') return svgIcon('clock');
  if (key === 'SPEND_OVERLAP') return svgIcon('dollar');
  if (key === 'LIABILITY_PLAYBOOK') return svgIcon('scale');
  return svgIcon('users');
}

function getActiveContext(): {
  deal: ProcurementDealRecord;
  evaluation: DealEvaluation;
  topology: StakeholderTopologyAnalysis;
  ledger: SignoffLedgerEntry[];
} | null {
  if (!state.workspace) return null;
  const deal =
    state.workspace.deals.find((d) => d.dealId === state.selectedDealId) ?? state.workspace.deals[0];
  const evaluation = state.workspace.evaluations[deal.dealId];
  const topology = state.workspace.topologies[deal.dealId];
  const ledger = state.workspace.ledgers[deal.dealId] ?? [];
  return { deal, evaluation, topology, ledger };
}

function renderTopologySvg(topology: StakeholderTopologyAnalysis): string {
  const nodeMap = new Map(topology.nodes.map((n) => [n.id, n]));
  const colorByStatus = {
    healthy: { stroke: '#047857', fill: '#ECFDF5', text: '#065F46' },
    warning: { stroke: '#B45309', fill: '#FFFBEB', text: '#92400E' },
    blocked: { stroke: '#B91C1C', fill: '#FEF2F2', text: '#991B1B' }
  };

  const edgeSvg = topology.edges
    .map((edge) => {
      const from = nodeMap.get(edge.from);
      const to = nodeMap.get(edge.to);
      if (!from || !to) return '';
      const x1 = from.x + 80;
      const y1 = from.y;
      const x2 = to.x - 80;
      const y2 = to.y;
      const mx = Math.round((x1 + x2) / 2);
      const my = Math.round((y1 + y2) / 2);
      const stroke = colorByStatus[edge.status].stroke;
      const labelW = Math.max(44, edge.label.length * 5.6 + 10);
      return `
        <path d="M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" fill="none" stroke="${stroke}" stroke-width="1.6" stroke-dasharray="${edge.status === 'blocked' ? '4 3' : 'none'}" marker-end="url(#arrow-${edge.status})" />
        <rect x="${mx - labelW / 2}" y="${my - 15}" width="${labelW}" height="15" rx="4" fill="#F8FAFC" />
        <text x="${mx}" y="${my - 4}" text-anchor="middle" font-size="9.5" fill="#475569" font-family="IBM Plex Sans, sans-serif">${escapeHtml(edge.label)}</text>
      `;
    })
    .join('');

  const nodeSvg = topology.nodes
    .map((node) => {
      const c = colorByStatus[node.status];
      return `
        <g transform="translate(${node.x - 80}, ${node.y - 26})">
          <rect width="160" height="52" rx="10" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.4" />
          <text x="10" y="21" font-size="11.5" font-weight="600" fill="#0F172A" font-family="IBM Plex Sans, sans-serif">${escapeHtml(node.label)}</text>
          <text x="10" y="38" font-size="10" fill="${c.text}" font-family="IBM Plex Mono, monospace">${escapeHtml(node.meta)}</text>
        </g>
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 900 300" role="img" aria-label="Teamwork Graph vendor procurement quorum and sub-processor topology">
      <defs>
        <marker id="arrow-healthy" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#047857" />
        </marker>
        <marker id="arrow-warning" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#B45309" />
        </marker>
        <marker id="arrow-blocked" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#B91C1C" />
        </marker>
      </defs>
      ${edgeSvg}
      ${nodeSvg}
    </svg>
  `;
}

function renderGatesTab(
  deal: ProcurementDealRecord,
  evaluation: DealEvaluation,
  topology: StakeholderTopologyAnalysis,
  ledger: SignoffLedgerEntry[]
): string {
  const sim =
    state.simResult ?? simulateContractRenegotiation(deal, state.simInput, ledger);

  const renewalClockClass = evaluation.evergreenLockInRisk
    ? 'clock-banner is-breach'
    : evaluation.optOutSlackDays >= 30
      ? 'clock-banner is-safe'
      : 'clock-banner';

  const gatesHtml = evaluation.gates
    .map(
      (g) => `
      <div class="gate-card">
        <div class="gate-head">
          <div class="gate-title-wrap">
            <span class="gate-icon">${gateIcon(g.key)}</span>
            <span class="gate-name">${escapeHtml(g.label)}</span>
          </div>
          <div class="gate-score-group">
            <span class="gate-score tabular mono">${g.score}/${g.maxScore}</span>
            ${statusPill(g.status)}
          </div>
        </div>
        <p class="gate-summary">${escapeHtml(g.summary)}</p>
        <div class="gate-metrics-row">
          ${g.metrics.map((m) => `<span class="metric-chip tabular">${escapeHtml(m)}</span>`).join('')}
        </div>
        ${
          g.blockers.length > 0
            ? `<div class="blocker-note">${escapeHtml(g.blockers.join(' '))}</div>`
            : ''
        }
      </div>
    `
    )
    .join('');

  const subProcRows = deal.dpa.subProcessors
    .map(
      (sp) => `
      <tr>
        <td><strong>${escapeHtml(sp.name)}</strong><div class="mono">${escapeHtml(sp.purpose)}</div></td>
        <td><span class="mono">${escapeHtml(sp.region)}</span></td>
        <td>${sp.dpaListed ? 'DPA Schedule' : 'Unlisted'}</td>
        <td>${sp.approved ? statusPill('PASS') : statusPill('FAIL')}</td>
      </tr>
    `
    )
    .join('');

  return `
    <div class="workspace-grid">
      <div>
        <section class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">6-Gate Vendor &amp; Contract Approval Sheet</h2>
              <p class="panel-subtitle">${escapeHtml(deal.vendorName)} (${escapeHtml(deal.category)}) — ${escapeHtml(deal.summary)}</p>
            </div>
            ${verdictPill(evaluation.verdict)}
          </div>

          <div class="${renewalClockClass}">
            <div>
              <strong>Auto-Renewal Opt-Out Clock</strong>
              <div class="clock-metrics tabular">
                <span>Deadline: <strong>${deal.renewal.daysUntilOptOutDeadline}d</strong></span>
                <span>Notice: <strong>${deal.renewal.terminationNoticeDays}d</strong></span>
                <span>Slack: <strong>${evaluation.optOutSlackDays}d</strong></span>
                <span>Uplift: <strong>${deal.renewal.evergreenUpliftPct}%</strong></span>
              </div>
            </div>
            <span class="mono">${escapeHtml(deal.renewal.contractPageId)}</span>
          </div>

          <div class="gate-list">${gatesHtml}</div>
        </section>

        <section class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Sub-Processor &amp; Data-Residency Schedule</h2>
              <p class="panel-subtitle">Confluence DPA ${escapeHtml(deal.dpa.pageId)} — Classification ${escapeHtml(deal.dpa.dataClassification)}</p>
            </div>
            <span class="env-tag">${deal.dpa.sccExecuted ? 'v2021 SCCs Executed' : 'SCCs Missing'}</span>
          </div>
          <div class="clause-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Sub-Processor</th>
                  <th>Data Region</th>
                  <th>Schedule</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>${subProcRows}</tbody>
            </table>
          </div>
        </section>
      </div>

      <div>
        <section class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">What-If Contract Renegotiation Simulator</h2>
              <p class="panel-subtitle">Non-destructive redline modeling before issuing purchase order</p>
            </div>
          </div>

          <div class="sim-delta-card">
            <div class="sim-scores">
              <div>
                <div class="kpi-label">Simulated readiness score</div>
                <div class="sim-arrow tabular">
                  ${sim.baseline.overallScore}/100 &rarr; ${sim.simulated.overallScore}/100
                  <span class="mono">(${sim.scoreDelta >= 0 ? '+' : ''}${sim.scoreDelta})</span>
                </div>
              </div>
              ${verdictPill(sim.simulated.verdict)}
            </div>
            <div class="kpi-meta">
              ${
                sim.newlyPassedGates.length > 0
                  ? `Newly cleared gates: ${escapeHtml(sim.newlyPassedGates.join(', '))}`
                  : 'Toggle redline controls below to clear blocking vendor gates.'
              }
            </div>
          </div>

          <div class="sim-controls">
            <label class="toggle-row">
              <span>
                <span class="toggle-label">Attach SOC2 bridge letter &amp; clear pen-test</span>
                <span class="toggle-hint">Extends attestation runway +90d and closes open findings</span>
              </span>
              <input type="checkbox" id="sim-bridge" ${state.simInput.attachBridgeLetter ? 'checked' : ''} />
            </label>

            <label class="toggle-row">
              <span>
                <span class="toggle-label">Execute DPA SCCs &amp; approve sub-processors</span>
                <span class="toggle-hint">Pins unpinned inference/relay nodes &amp; AI training opt-out</span>
              </span>
              <input type="checkbox" id="sim-dpa" ${state.simInput.executeDpaAndApproveSubProcessors ? 'checked' : ''} />
            </label>

            <div class="slider-field">
              <div class="slider-head">
                <span>Extend auto-renewal opt-out deadline</span>
                <span class="mono tabular">+${state.simInput.optOutDeadlineExtensionDays ?? 0} days</span>
              </div>
              <input type="range" id="sim-optout" min="0" max="120" step="15" value="${state.simInput.optOutDeadlineExtensionDays ?? 0}" />
            </div>

            <label class="toggle-row">
              <span>
                <span class="toggle-label">Cap evergreen uplift at 3%</span>
                <span class="toggle-hint">Removes uncapped annual renewal price escalation</span>
              </span>
              <input type="checkbox" id="sim-uplift" ${state.simInput.capEvergreenUpliftPct === 3 ? 'checked' : ''} />
            </label>

            <label class="toggle-row">
              <span>
                <span class="toggle-label">Negotiate 25% ACV discount &amp; retire duplicate tool</span>
                <span class="toggle-hint">Aligns spend below budget cap &amp; consolidates overlap</span>
              </span>
              <input type="checkbox" id="sim-spend" ${state.simInput.retireDuplicateVendor ? 'checked' : ''} />
            </label>

            <label class="toggle-row">
              <span>
                <span class="toggle-label">Raise liability cap to 12m + 2x breach supercap</span>
                <span class="toggle-hint">Matches corporate Legal Playbook &amp; IP indemnity</span>
              </span>
              <input type="checkbox" id="sim-legal" ${state.simInput.enableBreachSupercap2x ? 'checked' : ''} />
            </label>

            <label class="toggle-row">
              <span>
                <span class="toggle-label">Simulate InfoSec + Legal + FP&amp;A quorum</span>
                <span class="toggle-hint">Independent cross-functional committee signoff</span>
              </span>
              <input type="checkbox" id="sim-quorum" ${state.simInput.grantCommitteeQuorum ? 'checked' : ''} />
            </label>
          </div>

          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-sim-full">Apply PO-ready redline</button>
            <button type="button" class="btn" id="btn-sim-reset">Reset simulation</button>
          </div>
        </section>

        <section class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">PO Readiness Packet Export</h2>
              <p class="panel-subtitle">Pending quorum: ${topology.pendingQuorumRoles.length === 0 ? 'None' : escapeHtml(topology.pendingQuorumRoles.join(', '))}</p>
            </div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn" id="btn-export-md">${svgIcon('file')}<span>Export Markdown</span></button>
            <button type="button" class="btn" id="btn-export-adf">${svgIcon('terminal')}<span>Export Jira ADF v1</span></button>
          </div>
          ${
            state.exportedFormat
              ? `<div class="code-box">${escapeHtml(state.exportedText)}</div>`
              : ''
          }
        </section>
      </div>
    </div>
  `;
}

function renderQuorumTab(
  deal: ProcurementDealRecord,
  evaluation: DealEvaluation,
  topology: StakeholderTopologyAnalysis,
  ledger: SignoffLedgerEntry[]
): string {
  const activeLedger = state.tamperDrillActive
    ? state.tamperedLedger ?? tamperLedgerForDrill(ledger)
    : ledger;
  const verification = verifyLedgerChain(activeLedger);

  const approverOptions = [
    {
      id: deal.infoSecReviewer.accountId,
      label: `${deal.infoSecReviewer.displayName} — InfoSec Lead`
    },
    {
      id: deal.legalCounsel.accountId,
      label: `${deal.legalCounsel.displayName} — Commercial Legal Counsel`
    },
    {
      id: deal.fpaApprover.accountId,
      label: `${deal.fpaApprover.displayName} — FP&A Finance Director`
    },
    {
      id: deal.requester.accountId,
      label: `${deal.requester.displayName} — Department Buyer (Blocked Self-Approval Test)`
    }
  ];

  const ledgerRows =
    activeLedger.length === 0
      ? `<tr><td colspan="5" class="kpi-meta">No committee signoffs recorded yet for ${escapeHtml(deal.jiraIssueKey)}.</td></tr>`
      : activeLedger
          .map(
            (e) => `
          <tr>
            <td class="mono tabular">#${e.seq}</td>
            <td>${verdictPill(e.verdict)}</td>
            <td><strong>${escapeHtml(e.approverName)}</strong><div class="mono">${escapeHtml(e.approverRole)}</div></td>
            <td>${escapeHtml(e.rationale)}</td>
            <td class="mono">${escapeHtml(e.entryHash.slice(0, 14))}...</td>
          </tr>
        `
          )
          .join('');

  return `
    <section class="panel" style="margin-top: 16px;">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Teamwork Graph Quorum &amp; Sub-Processor Dependency Topology</h2>
          <p class="panel-subtitle">${escapeHtml(topology.summary)} Cycle check: ${topology.hasCycles ? 'Cycle detected' : 'Acyclic DAG verified'}</p>
        </div>
        <span class="env-tag">Buyer: ${escapeHtml(deal.requester.displayName)} (${escapeHtml(deal.requester.graphNodeId)})</span>
      </div>
      <div class="svg-wrap">${renderTopologySvg(topology)}</div>
    </section>

    <div class="workspace-grid">
      <section class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Committee Signoff &amp; Anti-Requester Guard</h2>
            <p class="panel-subtitle">Department Buyers cannot solo-approve Finance, Legal, or InfoSec gates</p>
          </div>
          ${verdictPill(evaluation.verdict)}
        </div>

        <div class="form-grid">
          <div class="field full">
            <label class="field-label" for="signoff-approver">Committee approver identity</label>
            <select id="signoff-approver">
              ${approverOptions
                .map(
                  (opt) =>
                    `<option value="${escapeHtml(opt.id)}" ${state.approverId === opt.id ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`
                )
                .join('')}
            </select>
          </div>

          <div class="field">
            <label class="field-label" for="signoff-verdict">Target verdict</label>
            <select id="signoff-verdict">
              <option value="APPROVED_TO_PO" ${state.signoffVerdict === 'APPROVED_TO_PO' ? 'selected' : ''}>APPROVED_TO_PO</option>
              <option value="REVIEW_REQUIRED" ${state.signoffVerdict === 'REVIEW_REQUIRED' ? 'selected' : ''}>REVIEW_REQUIRED</option>
              <option value="PO_BLOCKED" ${state.signoffVerdict === 'PO_BLOCKED' ? 'selected' : ''}>PO_BLOCKED</option>
            </select>
          </div>

          <div class="field">
            <label class="field-label">Jira audit comment</label>
            <label class="toggle-row" style="padding: 6px 10px;">
              <span class="toggle-label">Post ADF comment to ${escapeHtml(deal.jiraIssueKey)}</span>
              <input type="checkbox" id="signoff-jira" ${state.signoffPostJira ? 'checked' : ''} />
            </label>
          </div>

          <div class="field full">
            <label class="field-label" for="signoff-rationale">Verification rationale (recorded in SHA-256 chain)</label>
            <textarea id="signoff-rationale" rows="3">${escapeHtml(state.signoffRationale)}</textarea>
          </div>
        </div>

        <div class="btn-row">
          <button type="button" class="btn btn-primary" id="btn-submit-signoff">Record SHA-256 committee signoff</button>
          <button type="button" class="btn ${state.tamperDrillActive ? 'btn-primary' : 'btn-danger'}" id="btn-tamper-drill">
            ${state.tamperDrillActive ? 'Restore verified ledger' : 'Run SHA-256 tamper drill'}
          </button>
        </div>

        ${
          state.signoffFeedback
            ? `<div class="feedback-box ${state.signoffFeedback.ok ? 'feedback-ok' : 'feedback-err'}">${escapeHtml(state.signoffFeedback.text)}</div>`
            : ''
        }
      </section>

      <section class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">FIPS 180-4 SHA-256 Procurement Signoff Ledger</h2>
            <p class="panel-subtitle">${escapeHtml(verification.message)}</p>
          </div>
          ${verification.valid ? statusPill('PASS') : statusPill('FAIL')}
        </div>
        <div class="clause-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Seq</th>
                <th>Verdict</th>
                <th>Approver</th>
                <th>Rationale</th>
                <th>Entry Hash</th>
              </tr>
            </thead>
            <tbody>${ledgerRows}</tbody>
          </table>
        </div>
      </section>
    </div>
  `;
}

function renderRadarTab(workspace: WorkspaceState): string {
  const rows = workspace.deals
    .map((deal) => {
      const ev = workspace.evaluations[deal.dealId];
      return { deal, ev };
    })
    .filter(({ ev }) => (state.radarFilter === 'ALL' ? true : ev.verdict === state.radarFilter))
    .sort((a, b) => a.ev.optOutSlackDays - b.ev.optOutSlackDays || a.ev.overallScore - b.ev.overallScore);

  const tableRows = rows
    .map(
      ({ deal, ev }) => `
      <tr>
        <td>
          <strong>${escapeHtml(deal.jiraIssueKey)}</strong>
          <div class="kpi-meta">${escapeHtml(deal.vendorName)}</div>
        </td>
        <td class="tabular mono">$${deal.commercial.acvUsd.toLocaleString('en-US')}</td>
        <td class="tabular mono">${deal.renewal.daysUntilOptOutDeadline}d / ${deal.renewal.terminationNoticeDays}d (${ev.optOutSlackDays}d slack)</td>
        <td class="tabular mono">${deal.evidence.daysUntilExpiry}d</td>
        <td class="tabular mono">${ev.overallScore}/100</td>
        <td>${verdictPill(ev.verdict)}</td>
        <td>
          <button type="button" class="btn btn-select-deal" data-deal-id="${escapeHtml(deal.dealId)}">Inspect</button>
        </td>
      </tr>
    `
    )
    .join('');

  return `
    <section class="panel" style="margin-top: 16px;">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Auto-Renewal Opt-Out &amp; SOC2 Freshness Radar</h2>
          <p class="panel-subtitle">Sorted by tightest opt-out notice slack across active SaaS procurement requests</p>
        </div>
        <div class="select-group">
          <label class="select-label" for="radar-filter">Verdict filter</label>
          <select id="radar-filter">
            <option value="ALL" ${state.radarFilter === 'ALL' ? 'selected' : ''}>All deals</option>
            <option value="PO_BLOCKED" ${state.radarFilter === 'PO_BLOCKED' ? 'selected' : ''}>PO_BLOCKED</option>
            <option value="REVIEW_REQUIRED" ${state.radarFilter === 'REVIEW_REQUIRED' ? 'selected' : ''}>REVIEW_REQUIRED</option>
            <option value="APPROVED_TO_PO" ${state.radarFilter === 'APPROVED_TO_PO' ? 'selected' : ''}>APPROVED_TO_PO</option>
          </select>
        </div>
      </div>

      <div class="clause-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Vendor Deal</th>
              <th>ACV</th>
              <th>Opt-Out / Notice (Slack)</th>
              <th>SOC2 Runway</th>
              <th>Score</th>
              <th>Verdict</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
      </div>
    </section>

    <section class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Rovo Agent &amp; MCP Server Workbench</h2>
          <p class="panel-subtitle">Execute ProcureShield MCP actions with grounded 5-step reasoning traces and Atlassian citations</p>
        </div>
        <div class="select-group">
          <select id="mcp-tool-select">
            <option value="audit-vendor-gates" ${state.mcpTool === 'audit-vendor-gates' ? 'selected' : ''}>audit-vendor-gates</option>
            <option value="simulate-contract-renegotiation" ${state.mcpTool === 'simulate-contract-renegotiation' ? 'selected' : ''}>simulate-contract-renegotiation</option>
            <option value="inspect-renewal-radar" ${state.mcpTool === 'inspect-renewal-radar' ? 'selected' : ''}>inspect-renewal-radar</option>
            <option value="record-committee-signoff" ${state.mcpTool === 'record-committee-signoff' ? 'selected' : ''}>record-committee-signoff</option>
          </select>
          <button type="button" class="btn btn-primary" id="btn-run-mcp">Run MCP action</button>
        </div>
      </div>

      ${
        state.mcpResult
          ? `
          <div class="feedback-box ${state.mcpResult.ok ? 'feedback-ok' : 'feedback-err'}">
            <strong>${escapeHtml(state.mcpResult.tool)}:</strong> ${escapeHtml(state.mcpResult.summary)}
          </div>
          <ul class="trace-list" style="list-style: none; padding-left: 0;">
            ${state.mcpResult.reasoningTrace.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}
          </ul>
          <div class="gate-metrics-row" style="margin-top: 12px;">
            <span class="metric-chip mono">Jira: ${escapeHtml(state.mcpResult.citations.jiraKeys.join(', '))}</span>
            <span class="metric-chip mono">Confluence: ${escapeHtml(state.mcpResult.citations.confluenceIds.join(', '))}</span>
            <span class="metric-chip mono">Graph Nodes: ${state.mcpResult.citations.teamworkGraphNodes.length}</span>
          </div>
          <div class="code-box">${escapeHtml(JSON.stringify(state.mcpResult.data, null, 2))}</div>
        `
          : `<p class="panel-subtitle">Select an action above and click Run MCP action to inspect live JSON payloads and citations.</p>`
      }
    </section>
  `;
}

function render() {
  const root = document.getElementById('app');
  if (!root) return;

  const ctx = getActiveContext();
  if (!ctx || !state.workspace) {
    root.innerHTML = `<div class="app-shell"><div class="panel">Loading ProcureShield Forge workspace...</div></div>`;
    return;
  }

  const { deal, evaluation, topology, ledger } = ctx;
  const activeTabHtml =
    state.activeTab === 'gates'
      ? renderGatesTab(deal, evaluation, topology, ledger)
      : state.activeTab === 'quorum'
        ? renderQuorumTab(deal, evaluation, topology, ledger)
        : renderRadarTab(state.workspace);

  root.innerHTML = `
    <div class="app-shell">
      <header class="topbar">
        <div class="brand-group">
          <div class="brand-mark">${svgIcon('shield')}</div>
          <div>
            <h1 class="brand-title">ProcureShield Forge</h1>
            <p class="brand-subtitle">SaaS vendor risk, SOC2/DPA freshness &amp; auto-renewal opt-out control desk</p>
          </div>
        </div>

        <div class="topbar-controls">
          <div class="select-group">
            <label class="select-label" for="deal-selector">Procurement deal</label>
            <select id="deal-selector">
              ${state.workspace.deals
                .map(
                  (d) =>
                    `<option value="${escapeHtml(d.dealId)}" ${d.dealId === deal.dealId ? 'selected' : ''}>${escapeHtml(d.jiraIssueKey)} — ${escapeHtml(d.vendorName)}</option>`
                )
                .join('')}
            </select>
          </div>
          ${verdictPill(evaluation.verdict)}
          <span class="env-tag mono">${state.workspace.mode === 'forge-live' ? 'Forge Live' : 'Standalone Preview'}</span>
        </div>
      </header>

      <section class="kpi-strip">
        <div class="kpi-card">
          <div class="kpi-label">Procurement readiness</div>
          <div class="kpi-value tabular">${evaluation.overallScore} / 100</div>
          <div class="kpi-meta">${evaluation.blockerCount} blocker(s), ${evaluation.warningCount} warning(s)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Opt-out notice slack</div>
          <div class="kpi-value tabular">${evaluation.optOutSlackDays} days</div>
          <div class="kpi-meta">${deal.renewal.daysUntilOptOutDeadline}d left vs ${deal.renewal.terminationNoticeDays}d notice</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Annual contract value</div>
          <div class="kpi-value tabular">$${deal.commercial.acvUsd.toLocaleString('en-US')}</div>
          <div class="kpi-meta">Cap $${deal.commercial.budgetCapUsd.toLocaleString('en-US')} (${deal.commercial.termMonths}m TCV $${deal.commercial.tcvUsd.toLocaleString('en-US')})</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Committee quorum</div>
          <div class="kpi-value">${evaluation.quorumSatisfied ? 'Complete' : `${3 - topology.pendingQuorumRoles.length} / 3`}</div>
          <div class="kpi-meta">${evaluation.quorumSatisfied ? 'InfoSec, Legal, FP&A signed' : `Pending: ${escapeHtml(topology.pendingQuorumRoles.join(', '))}`}</div>
        </div>
      </section>

      <nav class="tab-bar" aria-label="Workspace views">
        <button type="button" class="tab-btn ${state.activeTab === 'gates' ? 'active' : ''}" data-tab="gates">
          ${svgIcon('shield')}<span>Vendor Gates &amp; Redline Simulator</span>
        </button>
        <button type="button" class="tab-btn ${state.activeTab === 'quorum' ? 'active' : ''}" data-tab="quorum">
          ${svgIcon('users')}<span>Quorum Graph &amp; SHA-256 Ledger</span>
        </button>
        <button type="button" class="tab-btn ${state.activeTab === 'radar' ? 'active' : ''}" data-tab="radar">
          ${svgIcon('clock')}<span>Renewal Radar &amp; Rovo MCP</span>
        </button>
      </nav>

      <main>${activeTabHtml}</main>
    </div>
  `;

  bindEvents();
}

async function refreshSimulation() {
  const ctx = getActiveContext();
  if (!ctx) return;
  state.simResult = await runRenegotiationSimulation(ctx.deal.dealId, state.simInput);
  render();
}

function bindEvents() {
  document.getElementById('deal-selector')?.addEventListener('change', async (e) => {
    const val = (e.target as HTMLSelectElement).value;
    state.selectedDealId = val;
    state.simInput = {};
    state.simResult = null;
    state.signoffFeedback = null;
    state.tamperDrillActive = false;
    state.tamperedLedger = null;
    state.exportedFormat = null;
    state.workspace = await fetchWorkspaceState(val);
    render();
  });

  document.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTab = (btn.dataset.tab as TabKey) ?? 'gates';
      render();
    });
  });

  document.getElementById('sim-bridge')?.addEventListener('change', async (e) => {
    const checked = (e.target as HTMLInputElement).checked;
    state.simInput = {
      ...state.simInput,
      attachBridgeLetter: checked,
      clearOpenPentestFindings: checked
    };
    await refreshSimulation();
  });

  document.getElementById('sim-dpa')?.addEventListener('change', async (e) => {
    state.simInput = {
      ...state.simInput,
      executeDpaAndApproveSubProcessors: (e.target as HTMLInputElement).checked
    };
    await refreshSimulation();
  });

  document.getElementById('sim-optout')?.addEventListener('input', async (e) => {
    state.simInput = {
      ...state.simInput,
      optOutDeadlineExtensionDays: Number((e.target as HTMLInputElement).value)
    };
    await refreshSimulation();
  });

  document.getElementById('sim-uplift')?.addEventListener('change', async (e) => {
    state.simInput = {
      ...state.simInput,
      capEvergreenUpliftPct: (e.target as HTMLInputElement).checked ? 3 : undefined
    };
    await refreshSimulation();
  });

  document.getElementById('sim-spend')?.addEventListener('change', async (e) => {
    const checked = (e.target as HTMLInputElement).checked;
    state.simInput = {
      ...state.simInput,
      negotiatedAcvDiscountPct: checked ? 25 : undefined,
      retireDuplicateVendor: checked
    };
    await refreshSimulation();
  });

  document.getElementById('sim-legal')?.addEventListener('change', async (e) => {
    const checked = (e.target as HTMLInputElement).checked;
    state.simInput = {
      ...state.simInput,
      raiseLiabilityCapMonths: checked ? 12 : undefined,
      enableBreachSupercap2x: checked
    };
    await refreshSimulation();
  });

  document.getElementById('sim-quorum')?.addEventListener('change', async (e) => {
    state.simInput = {
      ...state.simInput,
      grantCommitteeQuorum: (e.target as HTMLInputElement).checked
    };
    await refreshSimulation();
  });

  document.getElementById('btn-sim-full')?.addEventListener('click', async () => {
    state.simInput = {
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
    };
    await refreshSimulation();
  });

  document.getElementById('btn-sim-reset')?.addEventListener('click', async () => {
    state.simInput = {};
    state.simResult = null;
    render();
  });

  document.getElementById('btn-export-md')?.addEventListener('click', async () => {
    const ctx = getActiveContext();
    if (!ctx) return;
    const packet = await generatePoPacket(ctx.deal.dealId);
    state.exportedFormat = 'markdown';
    state.exportedText = packet.markdown;
    render();
  });

  document.getElementById('btn-export-adf')?.addEventListener('click', async () => {
    const ctx = getActiveContext();
    if (!ctx) return;
    const packet = await generatePoPacket(ctx.deal.dealId);
    state.exportedFormat = 'adf';
    state.exportedText = JSON.stringify(packet.adf, null, 2);
    render();
  });

  document.getElementById('signoff-approver')?.addEventListener('change', (e) => {
    state.approverId = (e.target as HTMLSelectElement).value;
  });

  document.getElementById('signoff-verdict')?.addEventListener('change', (e) => {
    state.signoffVerdict = (e.target as HTMLSelectElement).value as ProcurementVerdict;
  });

  document.getElementById('signoff-jira')?.addEventListener('change', (e) => {
    state.signoffPostJira = (e.target as HTMLInputElement).checked;
  });

  document.getElementById('signoff-rationale')?.addEventListener('input', (e) => {
    state.signoffRationale = (e.target as HTMLTextAreaElement).value;
  });

  document.getElementById('btn-submit-signoff')?.addEventListener('click', async () => {
    const ctx = getActiveContext();
    if (!ctx) return;
    const members = [
      ctx.deal.infoSecReviewer,
      ctx.deal.legalCounsel,
      ctx.deal.fpaApprover,
      ctx.deal.requester
    ];
    const selected = members.find((m) => m.accountId === state.approverId) ?? ctx.deal.infoSecReviewer;
    const res = await submitCommitteeSignoff({
      dealOrIssueKey: ctx.deal.dealId,
      verdict: state.signoffVerdict,
      approverId: selected.accountId,
      approverName: selected.displayName,
      approverRole: selected.role,
      rationale: state.signoffRationale,
      postJiraComment: state.signoffPostJira
    });
    state.signoffFeedback = {
      ok: res.ok,
      text: res.ok
        ? `Recorded SHA-256 signoff #${res.ledger[res.ledger.length - 1]?.seq ?? 1} by ${selected.displayName}.`
        : res.error ?? 'Committee signoff rejected.'
    };
    state.workspace = await fetchWorkspaceState(ctx.deal.dealId);
    render();
  });

  document.getElementById('btn-tamper-drill')?.addEventListener('click', () => {
    const ctx = getActiveContext();
    if (!ctx) return;
    state.tamperDrillActive = !state.tamperDrillActive;
    state.tamperedLedger = state.tamperDrillActive ? tamperLedgerForDrill(ctx.ledger) : null;
    render();
  });

  document.getElementById('radar-filter')?.addEventListener('change', (e) => {
    state.radarFilter = (e.target as HTMLSelectElement).value as AppState['radarFilter'];
    render();
  });

  document.querySelectorAll<HTMLButtonElement>('.btn-select-deal').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.dealId;
      if (!id) return;
      state.selectedDealId = id;
      state.activeTab = 'gates';
      state.simInput = {};
      state.simResult = null;
      state.workspace = await fetchWorkspaceState(id);
      render();
    });
  });

  document.getElementById('mcp-tool-select')?.addEventListener('change', (e) => {
    state.mcpTool = (e.target as HTMLSelectElement).value as McpToolName;
  });

  document.getElementById('btn-run-mcp')?.addEventListener('click', async () => {
    const ctx = getActiveContext();
    if (!ctx) return;
    const args: Record<string, unknown> =
      state.mcpTool === 'inspect-renewal-radar'
        ? { projectOrVendorKey: 'PROC' }
        : state.mcpTool === 'simulate-contract-renegotiation'
          ? {
              dealOrIssueKey: ctx.deal.dealId,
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
            }
          : state.mcpTool === 'record-committee-signoff'
            ? {
                dealOrIssueKey: ctx.deal.dealId,
                verdict: ctx.evaluation.verdict === 'APPROVED_TO_PO' ? 'APPROVED_TO_PO' : 'REVIEW_REQUIRED',
                approverId: ctx.deal.infoSecReviewer.accountId,
                approverName: ctx.deal.infoSecReviewer.displayName,
                approverRole: ctx.deal.infoSecReviewer.role,
                rationale: 'MCP automated compliance checkpoint verified against live gate evaluation.'
              }
            : { dealOrIssueKey: ctx.deal.dealId };
    state.mcpResult = await executeMcpToolCall(state.mcpTool, args);
    state.workspace = await fetchWorkspaceState(ctx.deal.dealId);
    render();
  });
}

async function bootstrap() {
  state.workspace = await fetchWorkspaceState('PROC-201');
  if (state.workspace) {
    state.selectedDealId = state.workspace.activeDealId;
    state.mcpResult = await executeMcpToolCall('audit-vendor-gates', {
      dealOrIssueKey: state.selectedDealId
    });
  }
  render();
}

void bootstrap();
