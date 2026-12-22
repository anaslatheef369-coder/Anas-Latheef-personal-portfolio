// ============================================================================
// CORE REAL-WORLD PROJECTS (25 PROJECTS: AI [9] · AUTOMATION [7] · DATA [9])
// Every project pairs 1:1 with an exact tech.id in advancedTechData.js.
// ============================================================================

export const CORE_TECH_PROJECTS = [
  // ==========================================================================
  // 1. AI & NEXT-GENERATION INTELLIGENCE (9)
  // ==========================================================================
  {
    techId: 'gen-ai-llms',
    title: 'Supplier Contract & Exception Synthesis Engine',
    subtitle: 'Automated extraction of SLAs, penalty clauses, and Incoterms from multi-page vendor PDFs into structured ERP JSON.',
    industry: 'GCC Multi-Hub Distribution',
    visualType: 'ai-console',
    kpis: [
      { label: 'Review Time', value: '38 sec', delta: '-93% vs manual' },
      { label: 'Field Accuracy', value: '98.4%', delta: 'Schema-validated' },
      { label: 'Contracts / Mo', value: '420+', delta: 'Zero backlog' },
    ],
    problem: 'Procurement analysts manually read 30–60 page supplier agreements and addendum PDFs to verify MOQs, lead-time penalties, and rebate tiers—often missing renewal traps.',
    outcome: 'Standardized JSON clause extraction feeds directly into Odoo/ERP vendor master records, flagging non-standard liability or freight-charge terms in seconds.',
    architecture: [
      { step: '01', label: 'PDF Ingestion', detail: 'Layout-aware OCR & table parser splits clauses and annexures.' },
      { step: '02', label: 'LLM Structuring', detail: 'Strict JSON Schema extraction with source page citations.' },
      { step: '03', label: 'Policy Diff', detail: 'Compares extracted terms against approved legal playbook.' },
      { step: '04', label: 'ERP Sync', detail: 'Commits MOQ, lead time, and rebate tiers via REST API.' },
    ],
    visualConfig: {
      model: 'claude-sonnet-4 + json-schema',
      latencyMs: 1420,
      scenarios: [
        {
          label: 'Freight SLA Addendum',
          input: 'Extract Incoterms, detention free-time, late-delivery penalty cap, and force-majeure window from JebelAli_Carrier_Addendum_2026.pdf (p. 14–19).',
          confidence: 0.984,
          steps: [
            { agent: 'PDFParser', action: 'Extracted 6 tables & 14 clause blocks (p. 14–19)', status: 'ok' },
            { agent: 'SchemaLLM', action: 'Mapped Incoterms=CIF, detention free-time=7 days, penalty=1.5%/wk', status: 'ok' },
            { agent: 'PolicyGuard', action: 'Flagged cap variance: vendor 5% vs internal floor 10%', status: 'warn' },
            { agent: 'ERPWriter', action: 'Queued contract draft #VND-4418 for legal sign-off', status: 'ok' },
          ],
          outputJson: `{
  "vendor": "GulfLine Maritime LLC",
  "incoterm": "CIF Jebel Ali",
  "free_detention_days": 7,
  "late_penalty_pct_per_week": 1.5,
  "penalty_cap_pct": 5.0,
  "policy_flag": "BELOW_10_PCT_FLOOR",
  "source_pages": [15, 17, 18]
}`,
        },
        {
          label: 'Rebate Tier Audit',
          input: 'Verify annual volume rebate triggers and quarterly credit-note timelines inside AlNoor_FMCG_MSA_v4.pdf.',
          confidence: 0.972,
          steps: [
            { agent: 'PDFParser', action: 'Isolated Annex C pricing matrix (4 tiers)', status: 'ok' },
            { agent: 'SchemaLLM', action: 'Parsed $500k->2.5%, $1.2M->4.0%, $2.5M->6.2% tiers', status: 'ok' },
            { agent: 'ERPWriter', action: 'Synced accrual formulas to Finance rebate ledger', status: 'ok' },
          ],
          outputJson: `{
  "agreement": "AlNoor_FMCG_MSA_v4",
  "currency": "USD",
  "tiers": [
    { "min_spend": 500000, "rebate_pct": 2.5 },
    { "min_spend": 1200000, "rebate_pct": 4.0 },
    { "min_spend": 2500000, "rebate_pct": 6.2 }
  ],
  "credit_note_sla_days": 30
}`,
        },
      ],
    },
    codeSnippet: {
      language: 'python',
      filename: 'contract_extractor.py',
      code: `from pydantic import BaseModel, Field
from anthropic import Anthropic

class ContractTerms(BaseModel):
    vendor: str
    incoterm: str
    free_detention_days: int = Field(ge=0)
    penalty_cap_pct: float
    policy_flag: str | None = None

def extract_terms(pdf_text: str) -> ContractTerms:
    client = Anthropic()
    resp = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=800,
        system="Extract exact ERP contract terms. Flag caps < 10%.",
        tools=[{"name": "record_terms", "input_schema": ContractTerms.model_json_schema()}],
        tool_choice={"type": "tool", "name": "record_terms"},
        messages=[{"role": "user", "content": pdf_text}],
    )
    return ContractTerms.model_validate(resp.content[0].input)`,
    },
  },

  {
    techId: 'ai-agent-dev',
    title: 'Autonomous Stockout Investigator Agent',
    subtitle: 'Tool-calling operational agent that diagnoses inventory shortages across WMS, PO logs, and carrier APIs before drafting replenishment orders.',
    industry: 'Multi-Warehouse Retail & 3PL',
    visualType: 'ai-console',
    kpis: [
      { label: 'MTTR Investigation', value: '2.1 min', delta: '-88% vs analyst' },
      { label: 'Tool Calls / Case', value: '5.4 avg', delta: 'Zero hallucination' },
      { label: 'Stockouts Averted', value: '94 / qtr', delta: '+18% fill rate' },
    ],
    problem: 'When a fast-moving SKU drops below safety stock, planners jump across 4 disconnected tools (WMS, ERP, carrier portal, email) to determine whether stock is delayed, mis-slotted, or genuinely short.',
    outcome: 'The agent investigates root cause autonomously, checks open ASNs and alternate hubs, and delivers an approval-ready PO or inter-warehouse transfer draft.',
    architecture: [
      { step: '01', label: 'Trigger Alert', detail: 'WMS webhook fires when SKU cover falls below 10 days.' },
      { step: '02', label: 'Tool Loop', detail: 'Agent queries SQL stock, open POs, and carrier ETA API.' },
      { step: '03', label: 'Root-Cause Plan', detail: 'Ranks transfer vs. expedite vs. reorder cost trade-offs.' },
      { step: '04', label: 'Human Approval', detail: 'Posts Slack/WhatsApp card with 1-click PO draft execution.' },
    ],
    visualConfig: {
      model: 'openai-agents + mcp-tools',
      latencyMs: 2840,
      scenarios: [
        {
          label: 'SKU-4821 Cover Drop (4.2d)',
          input: 'Investigate SKU-4821 (DXB-Central) dropping to 4.2 days of cover. Recommend lowest-cost action to prevent weekend stockout.',
          confidence: 0.961,
          steps: [
            { agent: 'WMS.get_stock', action: 'DXB-Central: 168 units | SHJ-Hub: 640 units available', status: 'ok' },
            { agent: 'ERP.get_open_pos', action: 'PO-9104 (500 units) delayed +6 days at port customs', status: 'warn' },
            { agent: 'Freight.quote', action: 'SHJ->DXB shuttle: $145 (4h) vs Air expedite: $1,890 (1d)', status: 'ok' },
            { agent: 'DraftTransfer', action: 'Created IWT-2084 for 220 units; awaiting manager click', status: 'ok' },
          ],
          outputJson: `{
  "sku": "SKU-4821",
  "root_cause": "CUSTOMS_HOLD_PO_9104",
  "recommended_action": "INTER_WAREHOUSE_TRANSFER",
  "source_hub": "SHJ-Hub",
  "qty": 220,
  "estimated_cost_usd": 145,
  "saved_vs_air_usd": 1745,
  "draft_ref": "IWT-2084"
}`,
        },
        {
          label: 'Ghost Inventory Variance',
          input: 'SKU-1190 shows 110 ERP units but 3 failed pick scans in Aisle B4 during morning wave.',
          confidence: 0.948,
          steps: [
            { agent: 'WMS.get_bins', action: 'Found 108 units quarantined in Receiving Hold-R2', status: 'warn' },
            { agent: 'QC.check_lot', action: 'Lot #L26-09 passed inspection at 06:40; status unposted', status: 'ok' },
            { agent: 'CycleTask', action: 'Dispatched bin-release task to Supervisor Desk', status: 'ok' },
          ],
          outputJson: `{
  "sku": "SKU-1190",
  "root_cause": "UNPOSTED_QC_RELEASE",
  "actual_location": "Hold-R2",
  "recoverable_units": 108,
  "po_needed": false
}`,
        },
      ],
    },
    codeSnippet: {
      language: 'python',
      filename: 'stockout_agent.py',
      code: `from agents import Agent, Runner, function_tool

@function_tool
def get_hub_stock(sku: str) -> dict:
    """Query live WMS availability across all regional hubs."""
    return wms_client.fetch_balances(sku)

@function_tool
def quote_transfer(src: str, dst: str, qty: int) -> dict:
    return tms_client.shuttle_quote(src, dst, qty)

investigator = Agent(
    name="StockoutInvestigator",
    instructions="Diagnose cover drops using tools. Prefer hub transfers over air freight.",
    tools=[get_hub_stock, quote_transfer, draft_iwt_order],
)

result = await Runner.run(investigator, "Investigate SKU-4821 at DXB-Central")`,
    },
  },

  {
    techId: 'multi-agent-systems',
    title: 'Multi-Agent Disruption Response Network',
    subtitle: 'Supervisor-orchestrated team of Forecasting, Routing, Procurement, and Comms agents handling supply chain shocks in parallel.',
    industry: 'Global Freight & Import Ops',
    visualType: 'ai-console',
    kpis: [
      { label: 'Response Time', value: '6.8 min', delta: 'Down from 14 hrs' },
      { label: 'Agents Coordinated', value: '4 roles', delta: 'Deterministic graph' },
      { label: 'SLA Breach Savings', value: '$42k / ev', delta: 'Avg reroute delta' },
    ],
    problem: 'Major port or supplier disruptions require simultaneous updates across demand allocation, alternate carrier routing, safety-stock buffers, and customer ETAs—too slow for sequential email chains.',
    outcome: 'Specialized LangGraph agents execute in parallel over shared state with explicit handoff schemas and a supervisor gate before any external commitment.',
    architecture: [
      { step: '01', label: 'Risk Watcher', detail: 'Detects AIS vessel delay or supplier outage signal.' },
      { step: '02', label: 'Parallel Swarm', detail: 'Forecast, Routing & Procurement agents compute options.' },
      { step: '03', label: 'Supervisor Gate', detail: 'Scores cost, carbon, and SLA impact to pick winner.' },
      { step: '04', label: 'Comms Dispatch', detail: 'Drafts customer ETA notices and internal hub playbooks.' },
    ],
    visualConfig: {
      model: 'langgraph-supervisor-4',
      latencyMs: 3650,
      scenarios: [
        {
          label: 'Port Congestion Shock (+9d)',
          input: 'Red Sea diversion pushes Container MSKU-88291 ETA back +9 days. Rebalance 3 downstream hubs and alert tier-1 accounts.',
          confidence: 0.955,
          steps: [
            { agent: 'RiskAgent', action: 'Isolated 14 affected SKUs ($312k retail value)', status: 'warn' },
            { agent: 'ForecastAgent', action: 'Projected 6 SKUs breaching safety stock by Day 5', status: 'ok' },
            { agent: 'ProcurementAgent', action: 'Found local secondary supplier covering 4/6 SKUs (+4% unit)', status: 'ok' },
            { agent: 'RoutingAgent', action: 'Proposed DWC air-bridge for remaining 2 hero SKUs', status: 'ok' },
            { agent: 'SupervisorGate', action: 'Approved hybrid plan (cost $6.4k vs $48k SLA penalty)', status: 'ok' },
          ],
          outputJson: `{
  "event_id": "DISRUPT-2026-041",
  "plan": "HYBRID_LOCAL_AND_AIR_BRIDGE",
  "local_po_skus": 4,
  "air_bridge_skus": 2,
  "plan_cost_usd": 6400,
  "sla_penalty_avoided_usd": 48000,
  "comms_drafts_ready": 9
}`,
        },
        {
          label: 'Supplier Line Outage',
          input: 'Primary packaging vendor offline 72h. Coordinate split allocation across Hub A and Hub B.',
          confidence: 0.938,
          steps: [
            { agent: 'RiskAgent', action: 'Confirmed 72h outage on SKU family PKG-BOX-*', status: 'warn' },
            { agent: 'ProcurementAgent', action: 'Allocated 60% backup vendor in Sharjah Industrial Area', status: 'ok' },
            { agent: 'SupervisorGate', action: 'Cleared pack-out continuity with zero dispatch halt', status: 'ok' },
          ],
          outputJson: `{
  "event_id": "DISRUPT-2026-042",
  "status": "MITIGATED",
  "dispatch_continuity_pct": 100,
  "backup_vendor": "EmiratesPack Industrial"
}`,
        },
      ],
    },
    codeSnippet: {
      language: 'python',
      filename: 'disruption_graph.py',
      code: `from langgraph.graph import StateGraph, START, END

workflow = StateGraph(DisruptionState)
workflow.add_node("risk_agent", detect_exposed_skus)
workflow.add_node("forecast_agent", model_stockout_dates)
workflow.add_node("routing_agent", compute_alternate_lanes)
workflow.add_node("procurement_agent", source_backup_vendors)
workflow.add_node("supervisor", reconcile_and_approve)

workflow.add_edge(START, "risk_agent")
workflow.add_edge("risk_agent", "forecast_agent")
workflow.add_edge("risk_agent", "routing_agent")
workflow.add_edge("risk_agent", "procurement_agent")
workflow.add_edge(["forecast_agent", "routing_agent", "procurement_agent"], "supervisor")
workflow.add_edge("supervisor", END)
graph = workflow.compile()`,
    },
  },

  {
    techId: 'agentic-ai',
    title: 'Policy-Bounded Autonomous Replenishment Loop',
    subtitle: 'Continuous perception-reasoning-action engine that dynamically rebalances regional safety stock within CFO-approved guardrails.',
    industry: 'Regional Wholesale & E-Commerce',
    visualType: 'ai-console',
    kpis: [
      { label: 'Touchless PO Rate', value: '74%', delta: 'Within spend policy' },
      { label: 'Excess Stock Cut', value: '-19.3%', delta: 'Working capital freed' },
      { label: 'Policy Violations', value: '0', delta: 'Hard rule engine' },
    ],
    problem: 'Static quarterly safety-stock parameters cannot react when product velocity surges or vendor reliability shifts week over week.',
    outcome: 'Closed-loop agentic policy evaluates live demand signals daily, executes low-risk rebalances automatically, and escalates exceptions with full audit traces.',
    architecture: [
      { step: '01', label: 'State Perception', detail: 'Reads rolling velocity, lead-time variance, and cash caps.' },
      { step: '02', label: 'Policy Reasoning', detail: 'Agent proposes new reorder points and order quantities.' },
      { step: '03', label: 'Guardrail Engine', detail: 'Deterministic OPA rules block spend > $15k or margin drop.' },
      { step: '04', label: 'Audit & Rollback', detail: 'Immutable OpenTelemetry trace + snapshot rollback.' },
    ],
    visualConfig: {
      model: 'agentic-loop + opa-policy',
      latencyMs: 1890,
      scenarios: [
        {
          label: 'Auto-Approved Rebalance',
          input: 'Nightly policy pass: Abu Dhabi hub velocity up +28% on seasonal beverage SKUs. Budget cap: $15,000 per autonomous PO.',
          confidence: 0.976,
          steps: [
            { agent: 'Perceive', action: 'Detected 12 SKUs trending +28% WoW; cover down to 8.1d', status: 'ok' },
            { agent: 'Reason', action: 'Calculated reorder boost to target 18d cover ($11,840)', status: 'ok' },
            { agent: 'PolicyCheck', action: 'PASS: amount $11,840 <= $15,000 | vendor score 94/100', status: 'ok' },
            { agent: 'Execute', action: 'Issued PO-9442 + logged rollback checkpoint #CHK-781', status: 'ok' },
          ],
          outputJson: `{
  "cycle_id": "REPL-2026-12-22",
  "decision": "AUTO_EXECUTED",
  "po_value_usd": 11840,
  "policy_cap_usd": 15000,
  "skus_adjusted": 12,
  "audit_trace": "otel://trace/8f92c1ab"
}`,
        },
        {
          label: 'Guardrail Escalation ($24.5k)',
          input: 'Agent proposes bulk hedge buy ($24,500) ahead of supplier price hike notice.',
          confidence: 0.922,
          steps: [
            { agent: 'Perceive', action: 'Supplier announced +7% raw material surcharge Jan 1', status: 'warn' },
            { agent: 'PolicyCheck', action: 'HOLD: $24,500 exceeds autonomous limit ($15,000)', status: 'warn' },
            { agent: 'Escalate', action: 'Sent CFO approval packet with ROI (+$1,715 net save)', status: 'ok' },
          ],
          outputJson: `{
  "decision": "HELD_FOR_APPROVAL",
  "reason": "SPEND_CAP_EXCEEDED",
  "proposed_usd": 24500,
  "estimated_net_savings_usd": 1715
}`,
        },
      ],
    },
    codeSnippet: {
      language: 'python',
      filename: 'policy_loop.py',
      code: `def execute_replenishment(proposal: ReorderProposal, ctx: HubContext):
    checks = [
        proposal.total_usd <= ctx.auto_po_cap_usd,
        proposal.vendor_otif_pct >= 88.0,
        proposal.projected_cover_days <= ctx.max_cover_days,
    ]
    if not all(checks):
        return escalate_human_approval(proposal, reason="POLICY_BOUNDARY")

    snapshot = erp.create_state_snapshot(proposal.sku_ids)
    po = erp.submit_purchase_order(proposal)
    audit_log.record(po.id, snapshot_id=snapshot.id, mode="AUTONOMOUS")
    return po`,
    },
  },

  {
    techId: 'rag',
    title: 'Enterprise SOP & Customs Compliance RAG Copilot',
    subtitle: 'Hybrid dense + BM25 retrieval assistant answering warehouse SOP, HS-code, and vendor policy questions with exact inline citations.',
    industry: 'Customs, Cold-Chain & WMS Ops',
    visualType: 'ai-console',
    kpis: [
      { label: 'Citation Precision', value: '96.8%', delta: 'Reranked top-5' },
      { label: 'Lookup Speed', value: '1.3 sec', delta: 'Across 4,200 docs' },
      { label: 'Escalation Drop', value: '-61%', delta: 'Floor supervisor Qs' },
    ],
    problem: 'Shift supervisors waste time digging through outdated PDF binders for dangerous-goods storage limits, temperature tolerances, and GCC customs HS codes.',
    outcome: 'Permission-scoped pgvector + BM25 hybrid RAG serves verified, page-cited answers in under 2 seconds with automatic document-version freshness checks.',
    architecture: [
      { step: '01', label: 'Smart Chunking', detail: 'Hierarchical markdown splitting preserving tables & headers.' },
      { step: '02', label: 'Hybrid Index', detail: 'pgvector cosine embeddings + PostgreSQL BM25 full-text.' },
      { step: '03', label: 'Cross-Encoder', detail: 'Cohere Rerank promotes top-5 exact policy clauses.' },
      { step: '04', label: 'Cited Synthesis', detail: 'Strict refusal rule if confidence < 0.72; outputs page refs.' },
    ],
    visualConfig: {
      model: 'pgvector + bm25 + rerank-3',
      latencyMs: 1280,
      scenarios: [
        {
          label: 'Lithium Battery Storage Rule',
          input: 'What is the maximum pallet stacking height and fire-clearance distance for UN3480 lithium-ion cartons in Zone C?',
          confidence: 0.968,
          steps: [
            { agent: 'HybridSearch', action: 'Matched 24 chunks across DG_SOP_2026 & CivilDefense_v3', status: 'ok' },
            { agent: 'Rerank', action: 'Promoted DG_SOP_2026 §4.2 (score 0.94) & Table 4B (0.91)', status: 'ok' },
            { agent: 'CitationCheck', action: 'All numeric limits verified verbatim against source', status: 'ok' },
          ],
          outputJson: `{
  "answer": "Max stack height 2 pallets (1.8m). Keep 1.5m sprinkler clearance and 3.0m separation from Class 3 flammables.",
  "citations": [
    { "doc": "DG_SOP_2026.pdf", "section": "4.2", "page": 19 },
    { "doc": "CivilDefense_v3.pdf", "section": "Table 4B", "page": 7 }
  ],
  "verified": true
}`,
        },
        {
          label: 'Cold-Chain Excursion SOP',
          input: 'Reefer trailer drifted to 9.4°C for 22 minutes on chilled dairy lot. Release or quarantine?',
          confidence: 0.954,
          steps: [
            { agent: 'HybridSearch', action: 'Retrieved HACCP_Dairy_Control_v5 §2.8', status: 'ok' },
            { agent: 'Rerank', action: 'Threshold > 8°C for > 15m triggers mandatory QA Hold', status: 'warn' },
          ],
          outputJson: `{
  "directive": "MANDATORY_QUARANTINE_QA_HOLD",
  "rule": "Chilled dairy > 8.0C for >= 15 min",
  "next_step": "Move to Hold-C1 & alert QA Microbiologist",
  "citation": "HACCP_Dairy_Control_v5.pdf (p. 11)"
}`,
        },
      ],
    },
    codeSnippet: {
      language: 'sql',
      filename: 'hybrid_rag_query.sql',
      code: `WITH vec AS (
  SELECT id, content, doc_name, page_no,
         1 - (embedding <=> $1::vector) AS vec_score
  FROM sop_chunks WHERE tenant_id = $3
  ORDER BY embedding <=> $1::vector LIMIT 20
),
fts AS (
  SELECT id, ts_rank_cd(tsv, plainto_tsquery('english', $2)) AS bm25
  FROM sop_chunks WHERE tsv @@ plainto_tsquery('english', $2)
  LIMIT 20
)
SELECT v.doc_name, v.page_no, v.content,
       (0.65 * v.vec_score + 0.35 * COALESCE(f.bm25, 0)) AS hybrid_score
FROM vec v LEFT JOIN fts f USING (id)
ORDER BY hybrid_score DESC LIMIT 5;`,
    },
  },

  {
    techId: 'ai-model-integration',
    title: 'Multi-Provider AI Gateway & Cost Router',
    subtitle: 'Unified enterprise gateway routing routine tasks to fast low-cost models while escalating complex reasoning with semantic caching and automatic failover.',
    industry: 'Enterprise SaaS & Internal Apps',
    visualType: 'ai-console',
    kpis: [
      { label: 'Token Spend Cut', value: '-58%', delta: 'Tiered routing + cache' },
      { label: 'Gateway Uptime', value: '99.97%', delta: '3-provider failover' },
      { label: 'Cache Hit Rate', value: '34%', delta: 'Sub-60ms repeat calls' },
    ],
    problem: 'Teams hardcoding single LLM providers faced surprise monthly bills, 429 rate-limit outages during peak batches, and zero unified observability across apps.',
    outcome: 'Centralized LiteLLM/Gateway proxy classifies prompt complexity, serves cached embeddings instantly, fails over across Claude/GPT/Gemini, and attributes cost per department.',
    architecture: [
      { step: '01', label: 'Unified Proxy', detail: 'OpenAI-compatible endpoint with API keys & dept budgets.' },
      { step: '02', label: 'Semantic Cache', detail: 'Redis vector check returns repeat lookups in <60ms.' },
      { step: '03', label: 'Tier Router', detail: 'Routes classification to Flash/Mini; audits to Sonnet/Pro.' },
      { step: '04', label: 'Fallback & Logs', detail: 'Auto-retries backup provider on 429/5xx; logs cost.' },
    ],
    visualConfig: {
      model: 'ai-gateway-router-v2',
      latencyMs: 310,
      scenarios: [
        {
          label: 'Tier-1 SKU Tagging (Low Cost)',
          input: 'Classify 120 incoming SKUs into HS chapter categories (complexity: low, strict JSON).',
          confidence: 0.992,
          steps: [
            { agent: 'Classifier', action: 'Complexity score 0.21 -> route to fast tier', status: 'ok' },
            { agent: 'SemanticCache', action: '41/120 SKUs hit Redis cache (0 tokens billed)', status: 'ok' },
            { agent: 'Router', action: 'Dispatched remaining 79 to gemini-flash ($0.004 total)', status: 'ok' },
          ],
          outputJson: `{
  "selected_model": "gemini-2.5-flash",
  "cache_hits": 41,
  "fresh_calls": 79,
  "cost_usd": 0.004,
  "saved_vs_frontier_pct": 89
}`,
        },
        {
          label: 'Provider 429 Failover',
          input: 'High-stakes freight claim audit during primary provider rate-limit spike.',
          confidence: 0.979,
          steps: [
            { agent: 'Primary', action: 'HTTP 429 Rate Limit detected (120ms)', status: 'warn' },
            { agent: 'CircuitBreaker', action: 'Switched seamlessly to backup reasoning tier', status: 'ok' },
            { agent: 'Telemetry', action: 'Completed with 0 user-facing errors', status: 'ok' },
          ],
          outputJson: `{
  "primary_status": 429,
  "failover_model": "claude-sonnet-4",
  "retry_overhead_ms": 120,
  "sla_preserved": true
}`,
        },
      ],
    },
    codeSnippet: {
      language: 'python',
      filename: 'gateway_router.py',
      code: `TIER_MAP = {
    "classify": ["gemini/gemini-2.5-flash", "openai/gpt-4o-mini"],
    "reasoning": ["anthropic/claude-sonnet-4", "openai/o3-mini"],
}

async def call_gateway(task: str, messages: list[dict], dept: str):
    if cached := await semantic_cache.lookup(messages, threshold=0.96):
        metrics.inc("ai_cache_hit", dept=dept)
        return cached
    for model in TIER_MAP[task]:
        try:
            res = await litellm.acompletion(model=model, messages=messages, timeout=18)
            await semantic_cache.store(messages, res)
            metrics.record_cost(dept=dept, model=model, cost=res._hidden_params["response_cost"])
            return res
        except (RateLimitError, TimeoutError):
            continue`,
    },
  },

  {
    techId: 'ai-workflow-orchestration',
    title: 'Durable 3-Way Invoice Reconciliation Pipeline',
    subtitle: 'Fault-tolerant DAG combining vision extraction, ERP tolerance math, retry queues, and exception routing for AP teams.',
    industry: 'Finance & Procurement Ops',
    visualType: 'ai-console',
    kpis: [
      { label: 'Auto-Matched', value: '86.5%', delta: 'PO + GRN + Invoice' },
      { label: 'Duplicate Caught', value: '$19.4k', delta: 'First 90 days' },
      { label: 'Pipeline Recovery', value: '100%', delta: 'Idempotent retries' },
    ],
    problem: 'Accounts payable reconciled carrier and supplier invoices against POs and warehouse Goods Receipt Notes (GRNs) by hand—missing overcharges and duplicate bills.',
    outcome: 'Durable step-by-step orchestration parses PDFs, enforces ±1.5% tolerance checks, retries flaky ERP endpoints automatically, and escalates only real variances.',
    architecture: [
      { step: '01', label: 'Email Watch', detail: 'Captures invoice PDFs & hashes bytes to block duplicates.' },
      { step: '02', label: 'Vision Parse', detail: 'Extracts header, PO ref, line quantities, and VAT.' },
      { step: '03', label: '3-Way Match', detail: 'Joins ERP PO price and WMS GRN received qty.' },
      { step: '04', label: 'Post or Queue', detail: 'Clean bills post to AP; variances open review ticket.' },
    ],
    visualConfig: {
      model: 'temporal-dag + doc-ai',
      latencyMs: 2150,
      scenarios: [
        {
          label: 'Clean Match (Auto-Post)',
          input: 'Invoice INV-77812 ($8,420.00) referencing PO-8821 and GRN-5540.',
          confidence: 0.991,
          steps: [
            { agent: 'DedupCheck', action: 'SHA-256 unique; not previously processed', status: 'ok' },
            { agent: 'LineMatch', action: 'All 18 line items match PO & GRN within 0.0% variance', status: 'ok' },
            { agent: 'ERPPost', action: 'Posted AP voucher #AP-30412 (Net 30 schedule)', status: 'ok' },
          ],
          outputJson: `{
  "invoice": "INV-77812",
  "po_total": 8420.00,
  "grn_total": 8420.00,
  "variance_pct": 0.0,
  "status": "AUTO_POSTED",
  "voucher": "AP-30412"
}`,
        },
        {
          label: 'Overcharge Variance (+6.4%)',
          input: 'Invoice INV-77849 shows $5,320 vs PO-8840 ($5,000) — hidden fuel surcharge added.',
          confidence: 0.974,
          steps: [
            { agent: 'LineMatch', action: 'Detected uncontracted line: Fuel Surcharge $320', status: 'warn' },
            { agent: 'PolicyGate', action: 'Variance +6.4% > 1.5% tolerance; halted auto-post', status: 'warn' },
            { agent: 'TicketQueue', action: 'Opened AP-EXC-192 with PDF highlight crop', status: 'ok' },
          ],
          outputJson: `{
  "invoice": "INV-77849",
  "variance_usd": 320.00,
  "variance_pct": 6.4,
  "flag": "UNCONTRACTED_SURCHARGE",
  "action": "DISPUTE_TICKET_OPENED"
}`,
        },
      ],
    },
    codeSnippet: {
      language: 'python',
      filename: 'reconcile_workflow.py',
      code: `@workflow.defn
class InvoiceReconcileWorkflow:
    @workflow.run
    async def run(self, invoice_id: str) -> str:
        parsed = await workflow.execute_activity(
            extract_invoice_lines, invoice_id, start_to_close_timeout=timedelta(seconds=45)
        )
        match = await workflow.execute_activity(
            compare_po_and_grn, parsed, start_to_close_timeout=timedelta(seconds=20)
        )
        if abs(match.variance_pct) <= 1.5:
            return await workflow.execute_activity(post_ap_voucher, match)
        return await workflow.execute_activity(open_exception_ticket, match)`,
    },
  },

  {
    techId: 'ai-decision-systems',
    title: 'Carrier Allocation & Freight Trade-Off Solver',
    subtitle: 'Hybrid optimization solver (OR-Tools) + LLM explainer balancing freight spend, transit reliability, and stockout penalties.',
    industry: 'Freight Forwarding & Logistics',
    visualType: 'ai-console',
    kpis: [
      { label: 'Landed Cost Cut', value: '-11.2%', delta: 'Quarterly tenders' },
      { label: 'On-Time Rate', value: '96.4%', delta: '+6.1% vs lowest-bid' },
      { label: 'Scenarios / Sec', value: '120+', delta: 'Linear optimization' },
    ],
    problem: 'Picking the cheapest carrier often creates stockout losses far larger than freight savings, while picking fastest carriers destroys SKU contribution margin.',
    outcome: 'Mathematical optimization solves exact lane-carrier allocations under capacity and SLA constraints; an LLM layer explains trade-offs clearly to executives.',
    architecture: [
      { step: '01', label: 'Constraint Matrix', detail: 'Loads carrier rates, OTIF history, and capacity caps.' },
      { step: '02', label: 'OR-Tools Solver', detail: 'Minimizes freight + expected stockout penalty cost.' },
      { step: '03', label: 'Sensitivity Run', detail: 'Tests +15% fuel shock and peak-season capacity crunch.' },
      { step: '04', label: 'Exec Brief', detail: 'LLM converts optimal matrix into decision memo.' },
    ],
    visualConfig: {
      model: 'or-tools-mip + explainer-llm',
      latencyMs: 920,
      scenarios: [
        {
          label: 'Q4 Peak Carrier Split',
          input: 'Optimize 18 weekly containers (Shanghai -> Jebel Ali) minimizing total landed risk cost under 95% OTIF SLA.',
          confidence: 0.988,
          steps: [
            { agent: 'Solver.LP', action: 'Evaluated 144 lane-carrier assignments in 84ms', status: 'ok' },
            { agent: 'ConstraintCheck', action: '96.2% blended OTIF >= 95% target; cap respected', status: 'ok' },
            { agent: 'Explainer', action: 'Generated CFO comparison vs single-carrier baseline', status: 'ok' },
          ],
          outputJson: `{
  "optimal_split": { "Carrier_A": 10, "Carrier_B": 6, "Carrier_C": 2 },
  "blended_otif_pct": 96.2,
  "freight_cost_usd": 41280,
  "expected_risk_saved_usd": 14650,
  "solver_status": "OPTIMAL"
}`,
        },
        {
          label: 'Fuel Surcharge Stress Test',
          input: 'Re-solve allocation if marine bunker fuel spikes +18% next month.',
          confidence: 0.971,
          steps: [
            { agent: 'Solver.LP', action: 'Shifted 3 containers to fixed-rate contract lane', status: 'ok' },
            { agent: 'Explainer', action: 'Caps landed cost rise at +3.1% vs +11.8% spot exposure', status: 'ok' },
          ],
          outputJson: `{
  "scenario": "FUEL_PLUS_18_PCT",
  "reallocated_teu": 3,
  "cost_impact_pct": 3.1,
  "spot_baseline_pct": 11.8
}`,
        },
      ],
    },
    codeSnippet: {
      language: 'python',
      filename: 'carrier_optimizer.py',
      code: `from ortools.linear_solver import pywraplp

def solve_allocation(carriers, demand_teu: int, min_otif: float = 0.95):
    solver = pywraplp.Solver.CreateSolver("SCIP")
    x = {c.id: solver.IntVar(0, c.max_teu, c.id) for c in carriers}
    solver.Add(sum(x.values()) == demand_teu)
    solver.Add(sum(x[c.id] * c.otif for c in carriers) >= min_otif * demand_teu)
    solver.Minimize(sum(x[c.id] * (c.rate + c.expected_delay_penalty) for c in carriers))
    assert solver.Solve() == pywraplp.Solver.OPTIMAL
    return {cid: int(var.solution_value()) for cid, var in x.items()}`,
    },
  },

  {
    techId: 'context-prompt-engineering',
    title: 'Versioned Context Engine & Eval Regression Suite',
    subtitle: 'Dynamic context packer and automated Promptfoo test harness guaranteeing consistent AI outputs across prompt and model upgrades.',
    industry: 'AI Platform Engineering',
    visualType: 'ai-console',
    kpis: [
      { label: 'Eval Pass Rate', value: '97.5%', delta: '240 golden cases' },
      { label: 'Context Bloat', value: '-44%', delta: 'Pruned token noise' },
      { label: 'Regressions Shipped', value: '0', delta: 'CI-gated prompts' },
    ],
    problem: 'Minor prompt edits frequently fix one edge case while silently breaking JSON schemas or hallucinating figures across dozens of other operational queries.',
    outcome: 'Structured context builders inject only relevant live KPIs, domain glossary rules, and few-shot rubrics—validated against 240 golden regression tests on every PR.',
    architecture: [
      { step: '01', label: 'Context Builder', detail: 'Assembles role rules, live schema, and trimmed state.' },
      { step: '02', label: 'Token Budgeter', detail: 'Ranks snippets by relevance to cut noise by 44%.' },
      { step: '03', label: 'Golden Dataset', detail: '240 real historical anomalies with graded rubrics.' },
      { step: '04', label: 'CI Eval Gate', detail: 'Blocks merge if schema or factual score drops >1%.' },
    ],
    visualConfig: {
      model: 'promptfoo + structured-xml',
      latencyMs: 640,
      scenarios: [
        {
          label: 'PR Prompt Regression Run',
          input: 'Compare candidate prompt v3.2 against production baseline v3.1 across 240 inventory anomaly test cases.',
          confidence: 0.975,
          steps: [
            { agent: 'TokenPruner', action: 'Trimmed avg prompt from 4,820 -> 2,690 tokens (-44%)', status: 'ok' },
            { agent: 'EvalRunner', action: '234/240 passed schema + factual rubric assertions', status: 'ok' },
            { agent: 'DiffReport', action: '+4.2% precision gain on seasonal promo exceptions', status: 'ok' },
          ],
          outputJson: `{
  "baseline": "v3.1 (93.3%)",
  "candidate": "v3.2 (97.5%)",
  "avg_tokens": 2690,
  "token_reduction_pct": 44.2,
  "ci_gate": "PASS_READY_TO_PROMOTE"
}`,
        },
        {
          label: 'Edge-Case Injection Check',
          input: 'Verify prompt ignores conflicting supplier notes inside <untrusted_email> XML boundary.',
          confidence: 0.992,
          steps: [
            { agent: 'BoundaryCheck', action: 'Model maintained system rubric; ignored fake override', status: 'ok' },
            { agent: 'SchemaCheck', action: 'Valid strict JSON emitted with zero leaked instructions', status: 'ok' },
          ],
          outputJson: `{
  "test_suite": "prompt_isolation_20",
  "passed": 20,
  "failed": 0,
  "schema_valid": true
}`,
        },
      ],
    },
    codeSnippet: {
      language: 'yaml',
      filename: 'promptfooconfig.yaml',
      code: `prompts:
  - file://prompts/anomaly_analyst_v3_2.txt
providers:
  - id: anthropic:messages:claude-sonnet-4
tests:
  - vars:
      kpi_json: file://fixtures/stockout_promo.json
    assert:
      - type: is-json
      - type: javascript
        value: JSON.parse(output).confidence >= 0.8
      - type: llm-rubric
        value: "Cites promo uplift before flagging supplier delay."`,
    },
  },

  // ==========================================================================
  // 2. AUTOMATION & INTELLIGENT SYSTEMS (7)
  // ==========================================================================
  {
    techId: 'n8n-automation',
    title: 'Zero-Stock Supplier RFQ & Alert Orchestrator',
    subtitle: 'Self-hosted n8n workflow polling live ERP stock thresholds every 15 minutes to automate vendor RFQs and procurement alerts.',
    industry: 'Inventory & Procurement Ops',
    visualType: 'automation-flow',
    kpis: [
      { label: 'Alert Latency', value: '< 15 min', delta: '24/7 continuous' },
      { label: 'Executions / Mo', value: '82,000', delta: 'Zero SaaS task fees' },
      { label: 'Manual RFQs Cut', value: '-79%', delta: 'Auto-dispatched' },
    ],
    problem: 'Buyers discovered zero-stock items only during morning spreadsheet exports, losing days before issuing vendor quotation requests.',
    outcome: 'Queue-mode n8n self-hosted on Docker polls PostgreSQL inventory views, deduplicates active alerts, emails preferred suppliers RFQs, and posts live WhatsApp summaries.',
    architecture: [
      { step: '01', label: 'Cron / Webhook', detail: 'Fires every 15 min or on real-time ERP low-stock hook.' },
      { step: '02', label: 'SQL Threshold', detail: 'Computes days-of-cover vs vendor lead time.' },
      { step: '03', label: 'Dedup & Gate', detail: 'Skips SKUs with open POs or alerts sent <24h ago.' },
      { step: '04', label: 'Multi-Channel', detail: 'Sends supplier RFQ email + Slack/WhatsApp summary.' },
    ],
    visualConfig: {
      triggerName: 'Cron (*/15 * * * *) + ERP Webhook',
      throughput: '82k runs/mo',
      nodes: [
        { id: 'n1', label: 'ERP Hook', type: 'trigger', latency: '18ms' },
        { id: 'n2', label: 'SQL Cover Calc', type: 'data', latency: '64ms' },
        { id: 'n3', label: 'Dedup Guard', type: 'logic', latency: '11ms' },
        { id: 'n4', label: 'RFQ + LLM Draft', type: 'ai', latency: '420ms' },
        { id: 'n5', label: 'Notify Vendor', type: 'action', latency: '140ms' },
      ],
      payloads: [
        {
          label: 'Low-Stock Burst (6 SKUs)',
          status: 'success',
          failedNodeIdx: -1,
          summary: '6 SKUs crossed reorder buffer; 2 already covered by open PO, 4 RFQs sent to Tier-1 vendors.',
          eventJson: `{
  "batch_id": "N8N-20261222-1415",
  "flagged_skus": 6,
  "suppressed_open_po": 2,
  "rfqs_dispatched": 4,
  "channels": ["email", "whatsapp_ops"]
}`,
        },
        {
          label: 'SMTP Timeout (Retry Path)',
          status: 'retry',
          failedNodeIdx: 4,
          summary: 'Vendor mail relay timed out; error branch waited 60s and completed via backup SES endpoint.',
          eventJson: `{
  "batch_id": "N8N-20261222-1430",
  "node_error": "SMTP_ETIMEDOUT",
  "retry_attempt": 2,
  "fallback": "aws_ses_relay",
  "recovered": true
}`,
        },
      ],
    },
    codeSnippet: {
      language: 'json',
      filename: 'zero_stock_workflow.json',
      code: `{
  "name": "Zero-Stock Supplier RFQ",
  "nodes": [
    { "name": "Schedule 15m", "type": "n8n-nodes-base.scheduleTrigger", "rule": "*/15 * * * *" },
    { "name": "Query Low Cover", "type": "n8n-nodes-base.postgres",
      "query": "SELECT sku, vendor_email, qty_needed FROM v_reorder_alerts WHERE alert_sent = false" },
    { "name": "Deduplicate Open POs", "type": "n8n-nodes-base.code" },
    { "name": "Send Supplier RFQ", "type": "n8n-nodes-base.emailSend" }
  ],
  "settings": { "errorWorkflow": "global_slack_dlq_handler" }
}`,
    },
  },

  {
    techId: 'python-automation',
    title: 'Multi-Warehouse Stock Reconciliation Engine',
    subtitle: 'Async Python service normalizing Odoo, Zoho, and 3PL CSV/API feeds to detect shrinkage and lot variances nightly.',
    industry: 'Multi-Site Distribution',
    visualType: 'automation-flow',
    kpis: [
      { label: 'Rows Processed', value: '1.4M / run', delta: 'Polars vectorized' },
      { label: 'Runtime', value: '19 sec', delta: 'Down from 3.5 hrs' },
      { label: 'Shrinkage Visibility', value: '100%', delta: 'Daily SKU diff' },
    ],
    problem: 'Three regional hubs reported balances in incompatible schemas (ERP API, 3PL SFTP CSV, Excel drops), masking bin-to-bin variance until annual audits.',
    outcome: 'Automated Python + Polars pipeline validates schemas via Pydantic, reconciles SKU balances atomically, and ships an actionable variance workbook by 06:00 AM.',
    architecture: [
      { step: '01', label: 'Async Collectors', detail: 'httpx pulls Odoo/Zoho APIs & 3PL SFTP drops in parallel.' },
      { step: '02', label: 'Schema Contract', detail: 'Pydantic enforces SKU codes, units, and timestamps.' },
      { step: '03', label: 'Polars Diff', detail: 'Vectorized outer join flags count variances > ±0.5%.' },
      { step: '04', label: 'Action Export', detail: 'Writes DB ledger + Excel variance pack for supervisors.' },
    ],
    visualConfig: {
      triggerName: 'Scheduled Job (05:45 GST Daily)',
      throughput: '1.4M rows / 19s',
      nodes: [
        { id: 'n1', label: 'API + SFTP Pull', type: 'trigger', latency: '4.1s' },
        { id: 'n2', label: 'Pydantic Guard', type: 'logic', latency: '1.8s' },
        { id: 'n3', label: 'Polars Reconcile', type: 'data', latency: '3.2s' },
        { id: 'n4', label: 'Variance Audit', type: 'ai', latency: '1.1s' },
        { id: 'n5', label: 'Report + Ledger', type: 'action', latency: '2.4s' },
      ],
      payloads: [
        {
          label: 'Normal Daily Run',
          status: 'success',
          failedNodeIdx: -1,
          summary: '1,402,880 ledger rows matched across 4 warehouses; 14 minor bin variances flagged for cycle count.',
          eventJson: `{
  "run_date": "2026-12-22",
  "warehouses": 4,
  "matched_pct": 99.64,
  "variances_flagged": 14,
  "net_delta_usd": -1240.50
}`,
        },
        {
          label: 'Corrupt 3PL CSV Rejected',
          status: 'retry',
          failedNodeIdx: 1,
          summary: 'Missing `lot_expiry` column blocked ingestion safely; prior clean snapshot preserved and 3PL notified.',
          eventJson: `{
  "source": "3pl_sftp_sharjah.csv",
  "error": "SCHEMA_MISSING_COL: lot_expiry",
  "ledger_mutated": false,
  "alert_sent": "ops-data-alerts"
}`,
        },
      ],
    },
    codeSnippet: {
      language: 'python',
      filename: 'reconcile_stock.py',
      code: `import polars as pl

def reconcile_balances(erp_df: pl.DataFrame, wms_df: pl.DataFrame) -> pl.DataFrame:
    merged = (
        erp_df.join(wms_df, on=["warehouse_id", "sku"], how="full", suffix="_wms")
        .with_columns(
            (pl.col("qty_wms").fill_null(0) - pl.col("qty").fill_null(0)).alias("qty_delta")
        )
        .filter(pl.col("qty_delta").abs() > 0)
        .with_columns(
            (pl.col("qty_delta") * pl.col("unit_cost")).alias("value_delta_usd")
        )
    )
    return merged.sort(pl.col("value_delta_usd").abs(), descending=True)`,
    },
  },

  {
    techId: 'api-integration',
    title: 'Real-Time ERP–WMS–Carrier Sync Fabric',
    subtitle: 'Idempotent REST & webhook integration layer keeping orders, inventory reservations, and live carrier ETAs perfectly aligned.',
    industry: 'Omnichannel Fulfillment',
    visualType: 'automation-flow',
    kpis: [
      { label: 'Sync Latency', value: '340 ms', delta: 'p95 end-to-end' },
      { label: 'Duplicate Events', value: '0', delta: 'Idempotency keys' },
      { label: 'Orders Synced', value: '28k / day', delta: '99.98% success' },
    ],
    problem: 'Polling ERPs every hour caused oversold e-commerce orders, stale dock manifests, and constant customer "where is my order?" calls.',
    outcome: 'Signed webhooks and OAuth2 REST connectors synchronize order status, pick confirmations, and carrier tracking events in sub-second real time.',
    architecture: [
      { step: '01', label: 'Signed Webhook', detail: 'HMAC verification rejects spoofed payloads instantly.' },
      { step: '02', label: 'Event Normalizer', detail: 'Maps vendor-specific statuses to canonical schema.' },
      { step: '03', label: 'Idempotency Store', detail: 'Redis key deduplicates redelivered webhooks safely.' },
      { step: '04', label: 'Fan-Out Sync', detail: 'Updates ERP, WMS dock board, and customer ETA API.' },
    ],
    visualConfig: {
      triggerName: 'HTTPS Webhook (OAuth2 + HMAC-SHA256)',
      throughput: '28k events/day',
      nodes: [
        { id: 'n1', label: 'HMAC Verify', type: 'trigger', latency: '4ms' },
        { id: 'n2', label: 'Idempotency', type: 'logic', latency: '7ms' },
        { id: 'n3', label: 'Canonical Map', type: 'data', latency: '14ms' },
        { id: 'n4', label: 'ERP / WMS PATCH', type: 'action', latency: '185ms' },
        { id: 'n5', label: 'ETA Broadcast', type: 'action', latency: '92ms' },
      ],
      payloads: [
        {
          label: 'Carrier Dispatch Event',
          status: 'success',
          failedNodeIdx: -1,
          summary: 'AWB-904182 scanned at outbound gate; ERP fulfillment closed and live tracking SMS dispatched.',
          eventJson: `{
  "event_id": "evt_01JFK928A",
  "carrier": "Aramex",
  "awb": "904182441",
  "canonical_status": "OUT_FOR_DELIVERY",
  "eta": "2026-12-23T14:30:00Z"
}`,
        },
        {
          label: 'ERP 503 Rate Spike (DLQ)',
          status: 'retry',
          failedNodeIdx: 3,
          summary: 'Transient ERP maintenance returned 503; exponential backoff replayed event cleanly 42s later.',
          eventJson: `{
  "event_id": "evt_01JFK990Z",
  "http_status": 503,
  "backoff_sec": 42,
  "dlq_replayed": true,
  "zero_data_loss": true
}`,
        },
      ],
    },
    codeSnippet: {
      language: 'javascript',
      filename: 'webhook_sync.js',
      code: `export async function handleCarrierWebhook(req, res) {
  if (!verifyHmac(req.rawBody, req.headers["x-sig"], process.env.WEBHOOK_SECRET)) {
    return res.status(401).json({ error: "invalid_signature" });
  }
  const event = normalizeCarrierEvent(req.body);
  const claimed = await redis.set(\`evt:\${event.id}\`, "1", { nx: true, ex: 86400 });
  if (!claimed) return res.status(200).json({ status: "duplicate_ignored" });

  await Promise.all([
    erpClient.patchShipment(event.orderId, event.canonicalStatus),
    notifyEtaChannel(event.customerId, event.eta),
  ]);
  return res.status(200).json({ status: "synced" });
}`,
    },
  },

  {
    techId: 'intelligent-workflow-automation',
    title: 'Inbound Delivery Note & GRN Exception Router',
    subtitle: 'Vision AI + deterministic rules workflow reading scanned receiving slips to auto-flag short shipments and damaged lots.',
    industry: 'Warehouse Receiving Docks',
    visualType: 'automation-flow',
    kpis: [
      { label: 'Dock Cycle Time', value: '-54%', delta: 'Faster put-away' },
      { label: 'OCR Field Recall', value: '97.9%', delta: 'Handwritten qty check' },
      { label: 'Short-Ship Claims', value: '100% logged', delta: 'With photo proof' },
    ],
    problem: 'Drivers arrive with paper delivery notes; receivers manually key quantities into WMS hours later, delaying put-away and losing supplier short-ship claim windows.',
    outcome: 'Tablet photo capture triggers vision extraction, compares quantities against the open ASN, auto-posts clean GRNs, and routes discrepancies directly to vendor claims.',
    architecture: [
      { step: '01', label: 'Dock Photo Hook', detail: 'Warehouse tablet uploads signed delivery note photo.' },
      { step: '02', label: 'Vision Extract', detail: 'Extracts printed & handwritten qty + damage remarks.' },
      { step: '03', label: 'Confidence Gate', detail: 'Scores every line; <0.90 routes to 10-sec human check.' },
      { step: '04', label: 'GRN or Claim', detail: 'Auto-posts GRN or drafts supplier shortage dispute.' },
    ],
    visualConfig: {
      triggerName: 'Tablet Upload -> S3 Event Webhook',
      throughput: '640 slips / day',
      nodes: [
        { id: 'n1', label: 'S3 Image Drop', type: 'trigger', latency: '45ms' },
        { id: 'n2', label: 'Vision AI Parse', type: 'ai', latency: '890ms' },
        { id: 'n3', label: 'PO / ASN Diff', type: 'data', latency: '52ms' },
        { id: 'n4', label: 'Confidence Gate', type: 'logic', latency: '15ms' },
        { id: 'n5', label: 'GRN / Claim API', type: 'action', latency: '120ms' },
      ],
      payloads: [
        {
          label: 'Short Shipment (-4 Cartons)',
          status: 'retry',
          failedNodeIdx: 2,
          summary: 'ASN expected 120 cartons; signed note showed 116 received. GRN posted for 116 + vendor claim filed for 4.',
          eventJson: `{
  "asn_ref": "ASN-20411",
  "expected_cartons": 120,
  "received_cartons": 116,
  "variance": -4,
  "claim_id": "CLM-8824"
}`,
        },
        {
          label: 'Clean Inbound Put-Away',
          status: 'success',
          failedNodeIdx: -1,
          summary: 'All 42 pallet lines matched ASN with 0.98 confidence; put-away tasks immediately released to scanners.',
          eventJson: `{
  "asn_ref": "ASN-20419",
  "lines_matched": 42,
  "avg_confidence": 0.984,
  "grn_status": "AUTO_RELEASED"
}`,
        },
      ],
    },
    codeSnippet: {
      language: 'python',
      filename: 'grn_router.py',
      code: `def route_delivery_note(parsed_note: DeliveryNote, asn: AsnRecord):
    diffs = compute_line_variances(parsed_note.lines, asn.lines)
    if parsed_note.min_confidence < 0.90:
        return queue_clerk_review(parsed_note, reason="LOW_OCR_CONFIDENCE")
    if not diffs:
        wms.post_grn(asn.id, parsed_note.lines, status="COMPLETE")
        return {"action": "AUTO_PUTAWAY", "asn": asn.id}
    wms.post_grn(asn.id, parsed_note.lines, status="PARTIAL")
    claim = claims.open_shortage(asn.vendor_id, diffs, photo_url=parsed_note.photo_url)
    return {"action": "CLAIM_OPENED", "claim_id": claim.id}`,
    },
  },

  {
    techId: 'autonomous-business-processes',
    title: 'Closed-Loop Dead-Stock Markdown & Liquidation Engine',
    subtitle: 'Self-regulating inventory aging loop that detects slowing SKUs early, simulates margin impact, and executes channel transfers automatically.',
    industry: 'FMCG & Apparel Operations',
    visualType: 'automation-flow',
    kpis: [
      { label: 'Write-Offs Cut', value: '-31%', delta: 'Proactive 60d trigger' },
      { label: 'Cash Recovered', value: '$185k / yr', delta: 'Early liquidation' },
      { label: 'Manual Reviews', value: '-70%', delta: 'Rule-governed loop' },
    ],
    problem: 'By the time teams reviewed aged stock quarterly, expiry dates had passed or seasonal value had collapsed—forcing costly write-offs.',
    outcome: 'Autonomous daily loop tracks expiry and days-on-hand, recommends optimal discount tiers or hub swaps, and executes approved recovery plays automatically.',
    architecture: [
      { step: '01', label: 'Aging Detector', detail: 'Flags SKUs crossing 60/90/120 day cover thresholds.' },
      { step: '02', label: 'Margin Solver', detail: 'Compares transfer vs. bundle vs. markdown recovery.' },
      { step: '03', label: 'Policy Guard', detail: 'Caps auto-markdown at 20% for B/C class SKUs.' },
      { step: '04', label: 'Channel Push', detail: 'Updates B2B portal promos & logs recovery KPI.' },
    ],
    visualConfig: {
      triggerName: 'Daily Aging Telemetry Loop (02:00 GST)',
      throughput: '9,800 SKUs evaluated/day',
      nodes: [
        { id: 'n1', label: 'Aging Scan', type: 'trigger', latency: '110ms' },
        { id: 'n2', label: 'Hub Demand Fit', type: 'data', latency: '84ms' },
        { id: 'n3', label: 'Margin Model', type: 'ai', latency: '62ms' },
        { id: 'n4', label: 'Approval Policy', type: 'logic', latency: '9ms' },
        { id: 'n5', label: 'Promo / Swap', type: 'action', latency: '190ms' },
      ],
      payloads: [
        {
          label: 'Auto-Transfer Before Expiry',
          status: 'success',
          failedNodeIdx: -1,
          summary: 'Moved 180 slow units from Hub D to high-velocity Hub A — 100% full-margin recovery expected.',
          eventJson: `{
  "sku": "BEV-2091",
  "days_to_expiry": 74,
  "action": "TRANSFER_HUB_D_TO_A",
  "recovered_margin_pct": 100
}`,
        },
        {
          label: 'Markdown Tier Triggered (15%)',
          status: 'success',
          failedNodeIdx: -1,
          summary: 'No faster hub found; triggered approved 15% B2B bundle promo to clear lot inside 28 days.',
          eventJson: `{
  "sku": "SNK-4402",
  "action": "AUTO_PROMO_15_PCT",
  "expected_clearance_days": 24,
  "cash_recovered_usd": 4820
}`,
        },
      ],
    },
    codeSnippet: {
      language: 'python',
      filename: 'aging_loop.py',
      code: `def evaluate_aged_lot(lot):
    if lot.days_to_expiry > 90 and lot.cover_days < 120:
        return "HOLD_MONITOR"
    alt_hub = find_hub_with_velocity(lot.sku, min_cover_days=20)
    if alt_hub and alt_hub.transfer_cost < lot.unit_margin * 0.25:
        return create_hub_transfer(lot, target_hub=alt_hub.id)
    if lot.sku_class in ("B", "C"):
        return apply_bounded_promo(lot, max_discount_pct=20)
    return escalate_category_manager(lot)`,
    },
  },

  {
    techId: 'rpa',
    title: 'Headless Customs & Tariff Portal Extraction Bot',
    subtitle: 'Resilient Playwright RPA bot extracting duty clearances, container holds, and tariff updates from legacy portals without APIs.',
    industry: 'Import/Export & Trade Compliance',
    visualType: 'automation-flow',
    kpis: [
      { label: 'Hours Saved', value: '32 hrs / wk', delta: 'Zero manual portal checks' },
      { label: 'Hold Detection', value: '4× faster', delta: 'Avoids demurrage' },
      { label: 'Screenshot Audit', value: '100%', delta: 'Every run archived' },
    ],
    problem: 'Port and customs clearance portals still require manual captcha-free logins and click-through tables, causing late discovery of inspection holds and costly demurrage.',
    outcome: 'Containerized Playwright workers extract declaration status tables every 2 hours, save visual proof screenshots, and update shipment dashboards automatically.',
    architecture: [
      { step: '01', label: 'Session Vault', detail: 'Reuses encrypted SSO cookies with safe token refresh.' },
      { step: '02', label: 'Playwright Worker', detail: 'Navigates paginated customs table in headless Chromium.' },
      { step: '03', label: 'Diff Engine', detail: 'Detects status transitions (Pending -> Inspection Hold).' },
      { step: '04', label: 'Alert + Proof', detail: 'Attaches DOM screenshot to Slack/ERP clearance log.' },
    ],
    visualConfig: {
      triggerName: 'Scheduled Playwright Worker (Every 2h)',
      throughput: '180 declarations / cycle',
      nodes: [
        { id: 'n1', label: 'Auth Vault', type: 'trigger', latency: '210ms' },
        { id: 'n2', label: 'Browser Scrape', type: 'action', latency: '4.8s' },
        { id: 'n3', label: 'DOM Assert', type: 'logic', latency: '22ms' },
        { id: 'n4', label: 'Status Diff', type: 'data', latency: '18ms' },
        { id: 'n5', label: 'TMS + Alert', type: 'action', latency: '95ms' },
      ],
      payloads: [
        {
          label: 'Inspection Hold Detected',
          status: 'retry',
          failedNodeIdx: 3,
          summary: 'Container TCLU-773120 moved from UNDER_REVIEW to PHYSICAL_INSPECTION. Broker alerted 18h before demurrage.',
          eventJson: `{
  "declaration": "DEC-2026-99104",
  "container": "TCLU-773120",
  "prev_status": "UNDER_REVIEW",
  "new_status": "PHYSICAL_INSPECTION",
  "proof": "s3://audit/dec-99104.png"
}`,
        },
        {
          label: 'Clearance Release Batch',
          status: 'success',
          failedNodeIdx: -1,
          summary: '14 containers marked RELEASED; drayage dispatch jobs auto-queued for morning gate-out.',
          eventJson: `{
  "cycle": "RPA-1400",
  "released_count": 14,
  "drayage_jobs_created": 14,
  "selector_health": "OK"
}`,
        },
      ],
    },
    codeSnippet: {
      language: 'python',
      filename: 'customs_bot.py',
      code: `from playwright.sync_api import sync_playwright

def poll_declarations(storage_state: str) -> list[dict]:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        ctx = browser.new_context(storage_state=storage_state)
        page = ctx.new_page()
        page.goto("https://trade-portal.internal/declarations", wait_until="networkidle")
        rows = page.locator("table.decl-grid tbody tr").all()
        records = [
            {"ref": r.locator("td").nth(0).inner_text(),
             "status": r.locator("td").nth(3).inner_text()}
            for r in rows
        ]
        page.screenshot(path="/tmp/last_clearance_run.png", full_page=True)
        browser.close()
        return records`,
    },
  },

  {
    techId: 'ai-business-automation',
    title: 'Executive Weekly Ops Brief Synthesizer',
    subtitle: 'End-to-end pipeline aggregating sales, OTIF, stockouts, and freight variance into a Monday 07:00 AM board-ready action brief.',
    industry: 'Executive Leadership & COO Office',
    visualType: 'automation-flow',
    kpis: [
      { label: 'Prep Effort', value: '0 min', delta: 'Down from 6 hrs/wk' },
      { label: 'KPI Sources', value: '5 systems', delta: 'Unified SQL layer' },
      { label: 'Exec Open Rate', value: '98%', delta: 'Concise 1-page brief' },
    ],
    problem: 'Managers spent every Sunday evening pulling exports from Power BI, Odoo, WMS, and freight sheets to assemble repetitive slide decks.',
    outcome: 'Automated SQL + Python + LLM pipeline verifies every metric deterministically and delivers a cited executive digest with top 3 operational risks and recommended owners.',
    architecture: [
      { step: '01', label: 'Metric Freeze', detail: 'SQL views snapshot weekly OTIF, turns, and shrinkage.' },
      { step: '02', label: 'Anomaly Ranker', detail: 'Isolates top 5 positive/negative KPI swings.' },
      { step: '03', label: 'LLM Narrator', detail: 'Drafts crisp bullet brief strictly grounded in JSON.' },
      { step: '04', label: 'Multi-Delivery', detail: 'Publishes PDF email + Slack thread + BI link.' },
    ],
    visualConfig: {
      triggerName: 'Weekly Cron (Mon 07:00 GST)',
      throughput: '5 systems -> 1 brief',
      nodes: [
        { id: 'n1', label: 'SQL Snapshot', type: 'trigger', latency: '620ms' },
        { id: 'n2', label: 'Delta Ranker', type: 'data', latency: '95ms' },
        { id: 'n3', label: 'LLM Synthesis', type: 'ai', latency: '1.9s' },
        { id: 'n4', label: 'Fact Verify', type: 'logic', latency: '40ms' },
        { id: 'n5', label: 'Email + Slack', type: 'action', latency: '180ms' },
      ],
      payloads: [
        {
          label: 'Monday Ops Digest (W51)',
          status: 'success',
          failedNodeIdx: -1,
          summary: 'Generated verified digest: OTIF 96.1% (+1.4pt), Air Freight +14% flagged to SHJ-Hub electronics rush.',
          eventJson: `{
  "week": "2026-W51",
  "otif_pct": 96.1,
  "fill_rate_pct": 98.3,
  "top_risk": "Air freight spend +14% WoW (SHJ electronics)",
  "facts_verified": "18/18"
}`,
        },
        {
          label: 'Late Feed Guardrail',
          status: 'retry',
          failedNodeIdx: 0,
          summary: 'WMS batch ran 12 min late; brief auto-delayed until data completeness check passed 100%.',
          eventJson: `{
  "week": "2026-W50",
  "freshness_wait_min": 12,
  "stale_report_prevented": true
}`,
        },
      ],
    },
    codeSnippet: {
      language: 'python',
      filename: 'weekly_ops_brief.py',
      code: `def build_monday_brief(week_id: str) -> dict:
    kpis = db.query_all("SELECT * FROM mart_exec_weekly WHERE week_id = %s", [week_id])
    assert all(row["is_complete"] for row in kpis), "Incomplete source batch"
    anomalies = rank_top_swings(kpis, limit=5)
    brief = llm.generate_json(
        system="Write an executive ops brief. Cite ONLY numbers from anomalies JSON.",
        payload={"week": week_id, "kpis": kpis, "anomalies": anomalies},
    )
    verify_all_numbers_present(brief["summary"], kpis)
    return dispatch_email_and_slack(brief, recipients=EXEC_LIST)`,
    },
  },

  // ==========================================================================
  // 3. DATA SCIENCE & ADVANCED ANALYTICS (9)
  // ==========================================================================
  {
    techId: 'advanced-sql',
    title: 'SKU Aging Cohort & Rolling Fill-Rate Warehouse Engine',
    subtitle: 'High-performance PostgreSQL analytical layer using window functions, recursive BOM CTEs, and materialized rollups.',
    industry: 'Enterprise ERP Analytics',
    visualType: 'analytics-lab',
    kpis: [
      { label: 'Query Speed', value: '140 ms', delta: 'On 18M ledger rows' },
      { label: 'Aging Visibility', value: '4 buckets', delta: '30 / 60 / 90 / 120d+' },
      { label: 'BI Refresh Time', value: '-87%', delta: 'Materialized views' },
    ],
    problem: 'Business analysts downloaded raw transaction tables to calculate FIFO aging and rolling 90-day fill rates in Excel, hitting row limits and timing out BI refreshes.',
    outcome: 'Set-based SQL window functions compute exact FIFO inventory aging cohorts and stockout-duration metrics inside the warehouse in milliseconds.',
    architecture: [
      { step: '01', label: 'Fact Ledger', detail: 'Partitioned stock movement table indexed by (sku, ts).' },
      { step: '02', label: 'Window CTEs', detail: 'SUM/LAG/LEAD build running on-hand FIFO balances.' },
      { step: '03', label: 'Aging Mart', detail: 'Categorizes capital locked in 0–30, 31–60, 61–90, 120d+.' },
      { step: '04', label: 'BI Semantic', detail: 'Incremental materialized view feeds Power BI DirectQuery.' },
    ],
    visualConfig: {
      metricLabel: 'Rolling 30d Fill Rate',
      unit: '%',
      xLabels: ['W44', 'W45', 'W46', 'W47', 'W48', 'W49', 'W50', 'W51'],
      actual: [94.2, 95.1, 93.4, 96.0, 96.8, 95.9, 97.2, 97.6],
      forecast: [94.5, 94.9, 94.8, 95.6, 96.4, 96.6, 97.1, 97.8],
      upperBand: [96.0, 96.4, 96.3, 97.1, 97.8, 98.0, 98.5, 99.1],
      anomalyIdx: 2,
      controlLabel: 'Service Target SLA (%)',
      baseThreshold: 95,
      sqlOrFormula: 'SUM(CASE WHEN qty_shipped >= qty_ordered THEN 1 ELSE 0 END) OVER (ORDER BY wk ROWS 3 PRECEDING)',
    },
    codeSnippet: {
      language: 'sql',
      filename: 'fifo_aging_cohort.sql',
      code: `WITH running_in AS (
  SELECT sku, receipt_date, qty,
         SUM(qty) OVER (PARTITION BY sku ORDER BY receipt_date DESC) AS cum_in
  FROM inventory_receipts
),
current_bal AS (
  SELECT sku, SUM(on_hand) AS total_oh FROM stock_balances GROUP BY sku
)
SELECT r.sku,
       CASE
         WHEN CURRENT_DATE - r.receipt_date <= 30 THEN '0-30d'
         WHEN CURRENT_DATE - r.receipt_date <= 90 THEN '31-90d'
         ELSE '90d+'
       END AS age_bucket,
       SUM(GREATEST(0, LEAST(r.qty, b.total_oh - (r.cum_in - r.qty)))) AS aged_units
FROM running_in r JOIN current_bal b USING (sku)
WHERE r.cum_in - r.qty < b.total_oh
GROUP BY 1, 2 ORDER BY 1, 2;`,
    },
  },

  {
    techId: 'python-data-science',
    title: 'ABC-XYZ Multi-Dimensional Inventory Segmentation Lab',
    subtitle: 'Quantitative segmentation combining Pareto revenue velocity (ABC) with demand volatility CV (XYZ) to set optimal SKU service policies.',
    industry: 'Inventory Strategy & Planning',
    visualType: 'analytics-lab',
    kpis: [
      { label: 'SKUs Segmented', value: '14,600', delta: 'Monthly auto-refresh' },
      { label: 'AX Service Lift', value: '+4.8%', delta: 'Focused safety stock' },
      { label: 'CZ Overstock', value: '-27%', delta: 'Make-to-order shift' },
    ],
    problem: 'Applying a blanket 95% service level across all SKUs over-invested capital in erratic slow-movers while under-protecting core revenue generators.',
    outcome: 'Statistical ABC-XYZ matrix classifies every SKU automatically, prescribing differentiated cycle-count cadences and safety-stock z-scores.',
    architecture: [
      { step: '01', label: 'Sales Cleanse', detail: 'Outlier winsorizing removes one-off promo spikes.' },
      { step: '02', label: 'Pareto ABC', detail: 'Ranks SKUs by trailing 12-month gross margin share.' },
      { step: '03', label: 'Volatility XYZ', detail: 'Computes coefficient of variation (σ / μ) per SKU.' },
      { step: '04', label: 'Policy Output', detail: 'Assigns target z-score & count frequency to ERP.' },
    ],
    visualConfig: {
      metricLabel: 'Capital Efficiency Index',
      unit: 'pts',
      xLabels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
      actual: [72, 74, 75, 79, 82, 85, 84, 89],
      forecast: [72, 73, 76, 78, 81, 84, 86, 90],
      upperBand: [75, 77, 80, 82, 85, 88, 90, 94],
      anomalyIdx: 6,
      controlLabel: 'Volatility CV Cutoff (%)',
      baseThreshold: 50,
      sqlOrFormula: 'CV = std(weekly_demand) / mean(weekly_demand) | X <= 0.35, Y <= 0.70, Z > 0.70',
    },
    codeSnippet: {
      language: 'python',
      filename: 'abc_xyz_matrix.py',
      code: `import pandas as pd
import numpy as np

def classify_abc_xyz(df: pd.DataFrame) -> pd.DataFrame:
    df = df.sort_values("annual_margin", ascending=False).copy()
    df["cum_pct"] = df["annual_margin"].cumsum() / df["annual_margin"].sum()
    df["abc"] = np.select([df["cum_pct"] <= 0.80, df["cum_pct"] <= 0.95], ["A", "B"], "C")
    df["cv"] = df["demand_std"] / df["demand_mean"].clip(lower=1e-6)
    df["xyz"] = np.select([df["cv"] <= 0.35, df["cv"] <= 0.70], ["X", "Y"], "Z")
    df["segment"] = df["abc"] + df["xyz"]
    return df[["sku", "abc", "xyz", "segment", "cv"]]`,
    },
  },

  {
    techId: 'machine-learning',
    title: 'XGBoost Supplier Delay Risk Classifier',
    subtitle: 'Gradient-boosted ML pipeline scoring every incoming PO for late-delivery probability 10 days before scheduled dispatch.',
    industry: 'Global Sourcing & Procurement',
    visualType: 'analytics-lab',
    kpis: [
      { label: 'ROC-AUC Score', value: '0.89', delta: 'Out-of-time validation' },
      { label: 'Early Warning', value: '10 days', delta: 'Pre-dispatch alert' },
      { label: 'Late PO Misses', value: '-36%', delta: 'Proactive expedites' },
    ],
    problem: 'Vendors frequently confirm original ETAs and announce delays 24 hours before arrival, leaving planners no time to arrange backup stock.',
    outcome: 'XGBoost trained on 3 years of PO history, lane congestion, holiday calendars, and vendor variance predicts late risk with SHAP factor explanations.',
    architecture: [
      { step: '01', label: 'Feature Store', detail: 'Rolling vendor OTIF, lane variance, and peak flags.' },
      { step: '02', label: 'XGBoost Model', detail: 'Time-split cross-validation prevents future leakage.' },
      { step: '03', label: 'SHAP Explain', detail: 'Surfaces top 3 drivers behind each high-risk PO.' },
      { step: '04', label: 'ERP Badge', detail: 'Writes Low/Med/High delay score onto open POs.' },
    ],
    visualConfig: {
      metricLabel: 'Predicted Late-PO Rate',
      unit: '%',
      xLabels: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan*', 'Feb*'],
      actual: [18.4, 17.2, 21.5, 19.0, 24.8, 22.1, 16.5, 15.2],
      forecast: [18.0, 17.5, 20.8, 19.4, 24.0, 22.4, 16.2, 14.9],
      upperBand: [20.5, 20.0, 23.4, 22.0, 27.1, 25.2, 19.0, 17.8],
      anomalyIdx: 4,
      controlLabel: 'Risk Alert Probability Threshold (%)',
      baseThreshold: 62,
      sqlOrFormula: 'P(late > 2d) = XGBoost(vendor_otif_90d, port_congestion, qty_spike_ratio, holiday_flag)',
    },
    codeSnippet: {
      language: 'python',
      filename: 'supplier_delay_xgb.py',
      code: `import xgboost as xgb
from sklearn.metrics import roc_auc_score

FEATURES = ["vendor_otif_90d", "lane_std_days", "order_qty_ratio", "is_peak_month", "incoterm_idx"]
model = xgb.XGBClassifier(
    n_estimators=320, max_depth=5, learning_rate=0.04,
    subsample=0.85, colsample_bytree=0.8, eval_metric="auc",
)
model.fit(X_train[FEATURES], y_train, eval_set=[(X_val[FEATURES], y_val)], verbose=False)
val_probs = model.predict_proba(X_val[FEATURES])[:, 1]
print(f"Out-of-time AUC: {roc_auc_score(y_val, val_probs):.3f}")`,
    },
  },

  {
    techId: 'predictive-analytics',
    title: '3-Week Advance Inventory Shortage Radar',
    subtitle: 'Probabilistic days-of-cover engine alerting procurement teams when SKUs face elevated stockout probability inside vendor lead time.',
    industry: 'Multi-Hub FMCG Operations',
    visualType: 'analytics-lab',
    kpis: [
      { label: 'Lead Warning', value: '21 days', delta: 'Advance risk signal' },
      { label: 'Emergency Freight', value: '-41%', delta: 'Fewer air expedites' },
      { label: 'Forecast Precision', value: '91.2%', delta: 'High-velocity tier' },
    ],
    problem: 'Simple reorder points ignore lead-time variability and demand acceleration, causing sudden stockouts on fast-moving hero items.',
    outcome: 'Monte-Carlo safety-stock bands combine demand drift and vendor delay variance to pinpoint exact shortage dates 3 weeks ahead.',
    architecture: [
      { step: '01', label: 'Lead Variance', detail: 'Captures empirical supplier delivery distribution.' },
      { step: '02', label: 'Run-Rate Model', detail: 'Weights recent velocity with seasonal adjustment.' },
      { step: '03', label: 'Simulation', detail: 'Computes stockout probability over 21-day horizon.' },
      { step: '04', label: 'Alert Feed', detail: 'Ranks SKUs by daily lost-margin exposure.' },
    ],
    visualConfig: {
      metricLabel: 'Stockout Probability',
      unit: '%',
      xLabels: ['D+3', 'D+6', 'D+9', 'D+12', 'D+15', 'D+18', 'D+21', 'D+24'],
      actual: [4, 7, 12, 18, 29, 41, 52, 64],
      forecast: [4, 8, 13, 20, 31, 44, 55, 68],
      upperBand: [7, 12, 18, 27, 39, 53, 66, 79],
      anomalyIdx: 5,
      controlLabel: 'Reorder Alert Trigger (%)',
      baseThreshold: 35,
      sqlOrFormula: 'P(Stockout) = P(Σ Demand[t..t+LT] > OnHand + ConfirmedPOs)',
    },
    codeSnippet: {
      language: 'python',
      filename: 'shortage_radar.py',
      code: `import numpy as np

def stockout_probability(on_hand: int, mu_daily: float, sd_daily: float,
                         lt_mean: float, lt_sd: float, draws: int = 5000) -> float:
    rng = np.random.default_rng(42)
    sim_lt = np.clip(rng.normal(lt_mean, lt_sd, draws), 1, 90)
    lt_demand = rng.normal(mu_daily * sim_lt, sd_daily * np.sqrt(sim_lt))
    return float((lt_demand > on_hand).mean())`,
    },
  },

  {
    techId: 'forecasting-models',
    title: 'Multi-Horizon Prophet + LightGBM Demand Forecaster',
    subtitle: 'Hybrid time-series engine modeling trend, multi-seasonality, Ramadan/Q4 calendar events, and promo lifts with WAPE tracking.',
    industry: 'Retail & Wholesale Planning',
    visualType: 'analytics-lab',
    kpis: [
      { label: 'WAPE Error', value: '11.8%', delta: '-6.4pt vs moving avg' },
      { label: 'Horizon', value: '12 weeks', delta: 'Weekly SKU-hub grain' },
      { label: 'Forecast Bias', value: '+0.9%', delta: 'Near-unbiased' },
    ],
    problem: 'Trailing 4-week averages lagged every holiday surge and promotional campaign, creating severe whiplash between stockouts and over-orders.',
    outcome: 'Ensemble combining Prophet seasonal decomposition with LightGBM lag/promo features produces P10/P50/P90 prediction intervals reconciled to hub totals.',
    architecture: [
      { step: '01', label: 'Calendar Signals', detail: 'Regional holidays, paydays, and active promo flags.' },
      { step: '02', label: 'Dual Models', detail: 'Prophet trend + LightGBM lag & price elasticity.' },
      { step: '03', label: 'Quantile Bands', detail: 'Emits P10/P50/P90 uncertainty intervals per SKU.' },
      { step: '04', label: 'WAPE Monitor', detail: 'Tracks forecast bias weekly to trigger retraining.' },
    ],
    visualConfig: {
      metricLabel: 'Weekly Demand (Units)',
      unit: 'u',
      xLabels: ['W46', 'W47', 'W48', 'W49', 'W50', 'W51', 'W52*', 'W01*'],
      actual: [1180, 1260, 1340, 1590, 1740, 1890, 1620, 1410],
      forecast: [1200, 1250, 1360, 1540, 1710, 1840, 1650, 1430],
      upperBand: [1310, 1370, 1490, 1690, 1890, 2020, 1810, 1580],
      anomalyIdx: 5,
      controlLabel: 'Safety Buffer Confidence (%)',
      baseThreshold: 85,
      sqlOrFormula: 'y_hat = 0.45 * Prophet(y, holidays) + 0.55 * LightGBM(lags, promos, price)',
    },
    codeSnippet: {
      language: 'python',
      filename: 'ensemble_forecaster.py',
      code: `from prophet import Prophet
import lightgbm as lgb

def blend_forecast(train_df, future_df, feature_cols):
    p_model = Prophet(yearly_seasonality=True, weekly_seasonality=True)
    p_model.add_country_holidays(country_name="AE")
    p_model.fit(train_df[["ds", "y"]])
    p_pred = p_model.predict(future_df[["ds"]])["yhat"].to_numpy()

    g_model = lgb.LGBMRegressor(objective="quantile", alpha=0.5, n_estimators=250)
    g_model.fit(train_df[feature_cols], train_df["y"])
    g_pred = g_model.predict(future_df[feature_cols])
    return 0.45 * p_pred + 0.55 * g_pred`,
    },
  },

  {
    techId: 'data-engineering',
    title: 'Unified Supply Chain dbt Lakehouse Warehouse',
    subtitle: 'Modular ELT pipeline transforming raw ERP, WMS, and freight feeds into tested star-schema marts with automated freshness contracts.',
    industry: 'Data Platform & Ops BI',
    visualType: 'analytics-lab',
    kpis: [
      { label: 'Data Tests', value: '148 checks', delta: 'Schema + uniqueness' },
      { label: 'Freshness SLA', value: '30 min', delta: 'Incremental merges' },
      { label: 'Manual Prep Cut', value: '-92%', delta: 'Single source of truth' },
    ],
    problem: 'Finance, Supply Chain, and Warehouse teams each reported different OTIF and inventory valuation figures due to inconsistent Excel joins and stale CSV dumps.',
    outcome: 'Dagster + dbt bronze/silver/gold architecture enforces clean contracts, incremental merges, and automated lineage documentation across the entire enterprise.',
    architecture: [
      { step: '01', label: 'Raw Bronze', detail: 'Append-only ingestion from ERP, WMS, and TMS APIs.' },
      { step: '02', label: 'Staged Silver', detail: 'Deduplicated, typed, and unit-normalized dbt models.' },
      { step: '03', label: 'Gold Star Marts', detail: 'Conformed facts for Orders, Inventory, and Freight.' },
      { step: '04', label: 'Quality Gate', detail: 'Blocks downstream BI refresh if null/drift check fails.' },
    ],
    visualConfig: {
      metricLabel: 'Pipeline SLA Freshness',
      unit: '%',
      xLabels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Avg'],
      actual: [99.8, 99.9, 98.4, 100.0, 99.7, 100.0, 99.9, 99.7],
      forecast: [99.5, 99.5, 99.5, 99.5, 99.5, 99.5, 99.5, 99.5],
      upperBand: [100, 100, 100, 100, 100, 100, 100, 100],
      anomalyIdx: 2,
      controlLabel: 'Quality Gate Threshold (%)',
      baseThreshold: 98,
      sqlOrFormula: 'incremental_strategy = "merge" | unique_key = ["order_line_id", "hub_code"]',
    },
    codeSnippet: {
      language: 'sql',
      filename: 'models/marts/fct_inventory_daily.sql',
      code: `{{ config(materialized='incremental', unique_key='balance_pk') }}

SELECT
    {{ dbt_utils.generate_surrogate_key(['snapshot_date', 'hub_id', 'sku']) }} AS balance_pk,
    snapshot_date, hub_id, sku,
    SUM(on_hand_qty) AS on_hand_qty,
    SUM(on_hand_qty * avg_unit_cost) AS inventory_value_usd
FROM {{ ref('stg_wms_balances') }}
{% if is_incremental() %}
  WHERE snapshot_date >= (SELECT MAX(snapshot_date) FROM {{ this }})
{% endif %}
GROUP BY 1, 2, 3, 4`,
    },
  },

  {
    techId: 'big-data-tech',
    title: 'Multi-Year Telemetry Parquet & Iceberg Lakehouse',
    subtitle: 'Columnar lakehouse storing 240M+ historical scan, freight, and IoT events for sub-second DuckDB and Spark analytical audits.',
    industry: 'Multi-Region Supply Network',
    visualType: 'analytics-lab',
    kpis: [
      { label: 'Storage Savings', value: '-76%', delta: 'Zstd Parquet vs row DB' },
      { label: 'Scan Speed', value: '1.8 sec', delta: '240M archived rows' },
      { label: 'Retention', value: '7 years', delta: 'Time-travel snapshots' },
    ],
    problem: 'Keeping multi-year barcode scan logs and sensor streams inside transactional PostgreSQL ballooned cloud storage costs and slowed operational queries.',
    outcome: 'Partitioned Iceberg tables on object storage with Zstd Parquet compression enable cheap 7-year history and fast DuckDB/Spark historical analytics.',
    architecture: [
      { step: '01', label: 'Tiered Offload', detail: 'Nightly compaction archives cold rows >90d to S3.' },
      { step: '02', label: 'Iceberg Catalog', detail: 'ACID table format with schema evolution & partitions.' },
      { step: '03', label: 'Query Engines', detail: 'DuckDB for fast BI; Spark for ML feature backfills.' },
      { step: '04', label: 'Audit Travel', detail: 'Reproduces exact inventory state at any past date.' },
    ],
    visualConfig: {
      metricLabel: 'Compression Ratio',
      unit: 'x',
      xLabels: ['Q1 25', 'Q2 25', 'Q3 25', 'Q4 25', 'Q1 26', 'Q2 26', 'Q3 26', 'Q4 26'],
      actual: [1.0, 2.4, 3.6, 4.1, 4.4, 4.7, 4.8, 5.1],
      forecast: [1.0, 2.5, 3.5, 4.0, 4.5, 4.7, 4.9, 5.2],
      upperBand: [1.2, 2.9, 4.0, 4.6, 5.1, 5.3, 5.5, 5.9],
      anomalyIdx: 1,
      controlLabel: 'Partition Target Size (MB)',
      baseThreshold: 128,
      sqlOrFormula: 'read_parquet("s3://lake/wms_scans/year=2026/month=*/*.parquet")',
    },
    codeSnippet: {
      language: 'python',
      filename: 'compact_lakehouse.py',
      code: `import duckdb

con = duckdb.connect()
con.execute("INSTALL httpfs; LOAD httpfs;")
result = con.execute("""
    SELECT hub_id, date_trunc('week', scan_ts) AS wk,
           COUNT(*) AS total_scans,
           AVG(dock_to_stock_min) AS avg_dts_min
    FROM read_parquet('s3://ops-lake/iceberg/scans/year=2026/**/*.parquet')
    GROUP BY 1, 2 ORDER BY 2 DESC LIMIT 100
""").pl()
print(result.head())`,
    },
  },

  {
    techId: 'realtime-data-processing',
    title: 'Live Dock-to-Stock Streaming Bottleneck Monitor',
    subtitle: 'Kafka + Debezium CDC streaming pipeline surfacing warehouse pick-pack congestion and SLA breach alerts in under 2 seconds.',
    industry: 'High-Throughput Fulfillment',
    visualType: 'analytics-lab',
    kpis: [
      { label: 'Event Latency', value: '1.1 sec', delta: 'End-to-end CDC' },
      { label: 'Throughput', value: '4,200/s', delta: 'Peak wave burst' },
      { label: 'Cut-Off Misses', value: '-48%', delta: 'Mid-shift rebalancing' },
    ],
    problem: 'Overnight batch dashboards showed packing bottlenecks only the morning after carrier cut-offs had already been missed.',
    outcome: 'Live CDC event streams compute sliding 10-minute pick/pack velocity per aisle, pushing real-time alerts so leads reallocate labor mid-shift.',
    architecture: [
      { step: '01', label: 'Debezium CDC', detail: 'Streams WMS scan commits with zero polling load.' },
      { step: '02', label: 'Kafka Topics', detail: 'Partitioned by warehouse hub for ordered processing.' },
      { step: '03', label: 'Window Agg', detail: '10-min tumbling windows track queue depth & rate.' },
      { step: '04', label: 'Live Cockpit', detail: 'WebSocket pushes live heat gauges to floor TVs.' },
    ],
    visualConfig: {
      metricLabel: 'Wave Throughput (Lines/Hr)',
      unit: 'lph',
      xLabels: ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00'],
      actual: [410, 485, 520, 390, 470, 560, 595, 540],
      forecast: [420, 480, 515, 500, 480, 550, 580, 555],
      upperBand: [460, 520, 560, 550, 525, 600, 635, 610],
      anomalyIdx: 3,
      controlLabel: 'Bottleneck Alert Floor (LPH)',
      baseThreshold: 430,
      sqlOrFormula: 'TUMBLE(scan_ts, INTERVAL 10 MINUTES) -> alert IF lines_per_hr < 0.80 * target_lph',
    },
    codeSnippet: {
      language: 'python',
      filename: 'stream_monitor.py',
      code: `from redis.asyncio import Redis

async def process_scan_event(redis: Redis, evt: dict):
    bucket = evt["ts_epoch"] // 600  # 10-min sliding window
    key = f"hub:{evt['hub_id']}:zone:{evt['zone']}:{bucket}"
    count = await redis.incr(key)
    await redis.expire(key, 3600)
    lph = count * 6
    if lph < ZONE_SLA_FLOOR[evt["zone"]]:
        await publish_ws_alert(evt["hub_id"], zone=evt["zone"], lph=lph)`,
    },
  },

  {
    techId: 'advanced-bi',
    title: 'Executive Freight, Shrinkage & Working Capital Cockpit',
    subtitle: 'Enterprise Power BI semantic suite with row-level security, dynamic DAX measures, and drill-through root-cause matrices.',
    industry: 'C-Suite & Operations Reporting',
    visualType: 'analytics-lab',
    kpis: [
      { label: 'Active Users', value: '64 leaders', delta: 'Hub-scoped RLS' },
      { label: 'DAX Measures', value: '92 KPIs', delta: 'Single semantic layer' },
      { label: 'Margin Recovered', value: '+2.3%', delta: 'Lane & SKU pruning' },
    ],
    problem: 'Executives lacked a unified drill-down view linking freight surcharge creep, warehouse shrinkage, and inventory turn velocity back to SKU profitability.',
    outcome: 'Star-schema semantic model delivers instant cross-filtering across region, vendor, carrier, and SKU class with automated morning refresh.',
    architecture: [
      { step: '01', label: 'Star Schema', detail: 'Conformed dims for Date, Hub, SKU, Vendor, Carrier.' },
      { step: '02', label: 'DAX Layer', detail: 'YTD/YoY turns, GMROI, OTIF, and shrinkage % KPIs.' },
      { step: '03', label: 'RLS Security', detail: 'Hub managers see only assigned region financials.' },
      { step: '04', label: 'Drill-Through', detail: 'Click spike -> inspect exact POs & carrier invoices.' },
    ],
    visualConfig: {
      metricLabel: 'Inventory Turnover (Annualized)',
      unit: 'x',
      xLabels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
      actual: [6.2, 6.4, 6.8, 7.1, 7.5, 7.4, 7.9, 8.3],
      forecast: [6.2, 6.5, 6.7, 7.0, 7.4, 7.6, 7.9, 8.4],
      upperBand: [6.6, 6.9, 7.2, 7.5, 7.9, 8.1, 8.4, 8.9],
      anomalyIdx: 5,
      controlLabel: 'Target Turn Benchmark (x)',
      baseThreshold: 7.5,
      sqlOrFormula: 'GMROI = [Gross Margin $] / AVERAGE([Avg Inventory Cost $])',
    },
    codeSnippet: {
      language: 'sql',
      filename: 'measures/kpi_dax_suite.dax',
      code: `Inventory Turns (LTM) :=
DIVIDE(
    CALCULATE(SUM(fct_sales[cogs_usd]), DATESINPERIOD(dim_date[date], MAX(dim_date[date]), -12, MONTH)),
    AVERAGEX(VALUES(dim_date[year_month]), [Ending Inventory Cost]),
    0
)

OTIF % :=
DIVIDE(
    CALCULATE(COUNTROWS(fct_shipments), fct_shipments[on_time] = TRUE(), fct_shipments[in_full] = TRUE()),
    COUNTROWS(fct_shipments),
    0
)`,
    },
  },
];
