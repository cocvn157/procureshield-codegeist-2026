import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildInitialLedgers, cloneDeals, findDealByKeyOrId } from '../src/data/fixtures';
import { evaluateProcurementDeal } from '../src/engine/procurementEngine';
import { analyzeStakeholderTopology } from '../src/engine/stakeholderTopology';

describe('Teamwork Graph Stakeholder & Sub-Processor Topology', () => {
  it('builds a cycle-free 7-node, 6-edge DAG for PROC-201', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-201');
    const ev = evaluateProcurementDeal(deal, []);
    const topo = analyzeStakeholderTopology(deal, ev);

    assert.equal(topo.hasCycles, false);
    assert.equal(topo.nodes.length, 7);
    assert.equal(topo.edges.length, 6);
    assert.equal(topo.unapprovedSubProcessors, 1);
    assert.deepEqual(topo.pendingQuorumRoles, [
      'InfoSec Lead',
      'Commercial Legal Counsel',
      'FP&A Finance Director'
    ]);
    assert.equal(topo.requesterSelfApprovalBlocked, true);
  });

  it('reports 0 pending quorum roles and 0 unapproved sub-processors for PROC-209', () => {
    const deals = cloneDeals();
    const ledgers = buildInitialLedgers(deals);
    const deal = findDealByKeyOrId(deals, 'PROC-209');
    const ev = evaluateProcurementDeal(deal, ledgers[deal.dealId]);
    const topo = analyzeStakeholderTopology(deal, ev);

    assert.equal(topo.hasCycles, false);
    assert.equal(topo.unapprovedSubProcessors, 0);
    assert.equal(topo.pendingQuorumRoles.length, 0);
    assert.equal(topo.requesterSelfApprovalBlocked, false);
    assert.ok(topo.summary.includes('Cycle-free Teamwork Graph quorum verified'));
  });

  it('marks only Legal as pending for PROC-204', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-204');
    const ev = evaluateProcurementDeal(deal, []);
    const topo = analyzeStakeholderTopology(deal, ev);

    assert.deepEqual(topo.pendingQuorumRoles, ['Commercial Legal Counsel']);
    assert.equal(topo.unapprovedSubProcessors, 0);
  });

  it('keeps all node coordinates bounded within 900x300 SVG viewport', () => {
    const deals = cloneDeals();
    for (const deal of deals) {
      const ev = evaluateProcurementDeal(deal, []);
      const topo = analyzeStakeholderTopology(deal, ev);
      for (const node of topo.nodes) {
        assert.ok(node.x >= 76 && node.x <= 824, `x=${node.x} out of bounds`);
        assert.ok(node.y >= 26 && node.y <= 274, `y=${node.y} out of bounds`);
      }
    }
  });

  it('verifies every edge references valid source and target node IDs', () => {
    const deals = cloneDeals();
    for (const deal of deals) {
      const ev = evaluateProcurementDeal(deal, []);
      const topo = analyzeStakeholderTopology(deal, ev);
      const ids = new Set(topo.nodes.map((n) => n.id));
      for (const edge of topo.edges) {
        assert.ok(ids.has(edge.from), `missing edge.from=${edge.from}`);
        assert.ok(ids.has(edge.to), `missing edge.to=${edge.to}`);
      }
    }
  });

  it('detects unapproved LLM sub-processor status on PROC-215', () => {
    const deals = cloneDeals();
    const deal = findDealByKeyOrId(deals, 'PROC-215');
    const ev = evaluateProcurementDeal(deal, []);
    const topo = analyzeStakeholderTopology(deal, ev);
    const subNode = topo.nodes.find((n) => n.kind === 'subprocessor');
    assert.equal(subNode?.status, 'blocked');
    assert.ok(subNode?.meta.includes('unapproved'));
  });
});
