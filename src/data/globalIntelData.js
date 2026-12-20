// ============================================================================
// GLOBAL INTELLIGENCE CATEGORIES & CURATED FALLBACK BRIEFINGS
// Covers Current Affairs, Global Supply Chain, Business, and Operations.
// Serves instant zero-latency briefings while /api/intel streams live RSS feeds.
// ============================================================================

export const INTEL_CATEGORIES = [
  {
    id: 'all',
    label: 'All',
    shortLabel: 'ALL',
    accent: '#F6CBD4',
    glow: 'rgba(246, 203, 212, 0.30)',
  },
  {
    id: 'affairs',
    label: 'Current Affairs',
    shortLabel: 'AFFAIRS',
    accent: '#EA89A2',
    glow: 'rgba(234, 137, 162, 0.30)',
  },
  {
    id: 'supply-chain',
    label: 'Supply Chain',
    shortLabel: 'SUPPLY CHAIN',
    accent: '#FFEAEE',
    glow: 'rgba(255, 234, 238, 0.28)',
  },
  {
    id: 'business',
    label: 'Business',
    shortLabel: 'BUSINESS',
    accent: '#F1AABA',
    glow: 'rgba(241, 170, 186, 0.30)',
  },
  {
    id: 'operations',
    label: 'Operations',
    shortLabel: 'OPERATIONS',
    accent: '#D8B2BA',
    glow: 'rgba(216, 178, 186, 0.28)',
  },
];

export const CATEGORY_META = INTEL_CATEGORIES.reduce((acc, item) => {
  acc[item.id] = item;
  return acc;
}, {});

export const FALLBACK_INTEL_ITEMS = [
  // CURRENT AFFAIRS
  {
    id: 'fb-affairs-1',
    category: 'affairs',
    catLabel: 'Current Affairs',
    title: 'UNCTAD: Maritime Chokepoints Drive Longer Global Voyages Despite Flat Cargo Volumes',
    summary:
      'Red Sea, Panama Canal, and Strait of Hormuz security detours push global ton-mile demand higher and keep container insurance elevated.',
    source: 'UNCTAD Maritime Review',
    link: 'https://unctad.org/topic/transport-and-trade-logistics/review-of-maritime-transport',
    publishedAt: null,
  },
  {
    id: 'fb-affairs-2',
    category: 'affairs',
    catLabel: 'Current Affairs',
    title: 'Escalating Tariff Regimes & Carbon Border Rules Accelerate Regional Trade Blocs',
    summary:
      'EU CBAM financial compliance, Section 301 revisions, and shifting trade treaties reshape cross-border landed-cost strategies.',
    source: 'BBC World Trade',
    link: 'https://www.bbc.com/news/world',
    publishedAt: null,
  },
  {
    id: 'fb-affairs-3',
    category: 'affairs',
    catLabel: 'Current Affairs',
    title: 'Geopolitical Risk Monitoring Moves to the Boardroom Across Global Trade Corridors',
    summary:
      'Policy volatility across strategic minerals, energy lanes, and export controls prompts sovereign and private stockpiling.',
    source: 'Global Affairs Desk',
    link: 'https://www.bbc.com/news/business',
    publishedAt: null,
  },
  {
    id: 'fb-affairs-4',
    category: 'affairs',
    catLabel: 'Current Affairs',
    title: 'National Logistics Master Plans Expand Across India, Gulf Hubs & Southeast Asia',
    summary:
      'Unified port-rail-air transport authorities aim to compress customs dwell times and lower national freight-to-GDP ratios.',
    source: 'World Trade Brief',
    link: 'https://unctad.org/news',
    publishedAt: null,
  },

  // GLOBAL SUPPLY CHAIN
  {
    id: 'fb-sc-1',
    category: 'supply-chain',
    catLabel: 'Supply Chain',
    title: 'Ocean Carriers Balance Vessel Overcapacity Against Persistent Cape of Good Hope Detours',
    summary:
      'Blank sailings, alliance reshuffles, and emergency surcharges force shippers toward multi-carrier contract agility.',
    source: 'Supply Chain Dive',
    link: 'https://www.supplychaindive.com/',
    publishedAt: null,
  },
  {
    id: 'fb-sc-2',
    category: 'supply-chain',
    catLabel: 'Supply Chain',
    title: 'China-Plus-Two & Nearshoring Corridors Cement Mexico, Vietnam & India Manufacturing Hubs',
    summary:
      'Dual-sourcing footprints reduce single-country exposure while creating new cross-border customs and port bottlenecks.',
    source: 'Freight & Trade Desk',
    link: 'https://www.supplychaindive.com/topic/logistics/',
    publishedAt: null,
  },
  {
    id: 'fb-sc-3',
    category: 'supply-chain',
    catLabel: 'Supply Chain',
    title: 'Tier-N Supplier Visibility Becomes Mandatory Under New ESG & Cyber Resilience Rules',
    summary:
      'Enterprises map sub-tier raw materials and vendor cyber posture to prevent cascading line-down disruptions.',
    source: 'Global Supply Chain',
    link: 'https://www.supplychaindive.com/topic/sourcing/',
    publishedAt: null,
  },
  {
    id: 'fb-sc-4',
    category: 'supply-chain',
    catLabel: 'Supply Chain',
    title: 'Air-Sea Hybrid Freight Gains Share for High-Value Electronics & Time-Critical SKUs',
    summary:
      'Sea-air transshipment via Dubai and Singapore trims weeks off rerouted ocean transit at a fraction of pure air cost.',
    source: 'Maritime & Air Wire',
    link: 'https://www.supplychaindive.com/topic/logistics/',
    publishedAt: null,
  },

  // BUSINESS
  {
    id: 'fb-biz-1',
    category: 'business',
    catLabel: 'Business',
    title: 'Corporate CFOs Prioritize Working Capital Velocity & Dynamic Supply Chain Finance',
    summary:
      'Higher borrowing costs push enterprises toward reverse factoring, tighter inventory turns, and cash-conversion discipline.',
    source: 'CNBC Business',
    link: 'https://www.cnbc.com/business/',
    publishedAt: null,
  },
  {
    id: 'fb-biz-2',
    category: 'business',
    catLabel: 'Business',
    title: 'Enterprise AI Spend Shifts From Pilot Demos to Measurable Margin & Productivity ROI',
    summary:
      'Boards scrutinize automation deployments for verified labor savings, faster quote-to-cash cycles, and procurement leverage.',
    source: 'BBC Business',
    link: 'https://www.bbc.com/news/business',
    publishedAt: null,
  },
  {
    id: 'fb-biz-3',
    category: 'business',
    catLabel: 'Business',
    title: 'Omnichannel Retail Margins Hinge on Micro-Fulfillment & Reverse-Logistics Control',
    summary:
      'Returns management and localized inventory placement emerge as key profit levers across e-commerce and distribution.',
    source: 'Global Markets',
    link: 'https://www.cnbc.com/economy/',
    publishedAt: null,
  },
  {
    id: 'fb-biz-4',
    category: 'business',
    catLabel: 'Business',
    title: 'M&A Activity Consolidates Freight Tech, Cold-Chain Networks & Regional 3PL Operators',
    summary:
      'Strategic acquirers target integrated customs brokerage, temperature-controlled storage, and AI routing platforms.',
    source: 'Business Strategy',
    link: 'https://www.bbc.com/news/business',
    publishedAt: null,
  },

  // OPERATIONS
  {
    id: 'fb-ops-1',
    category: 'operations',
    catLabel: 'Operations',
    title: 'Agentic AI Moves Into Core ERP, WMS & Exception-Handling Operations Workflows',
    summary:
      'Autonomous agents monitor stock thresholds, flag supplier delays, and trigger purchase orders before stockouts occur.',
    source: 'Operations Brief',
    link: 'https://www.supplychaindive.com/topic/operations/',
    publishedAt: null,
  },
  {
    id: 'fb-ops-2',
    category: 'operations',
    catLabel: 'Operations',
    title: 'AMR Fleets & Velocity-Based Slotting Slash Warehouse Pick-Path Travel by Over 35%',
    summary:
      'High-throughput distribution centers combine autonomous mobile robots with real-time SKU heatmaps and WMS orchestration.',
    source: 'Logistics Ops',
    link: 'https://www.supplychaindive.com/topic/warehouse/',
    publishedAt: null,
  },
  {
    id: 'fb-ops-3',
    category: 'operations',
    catLabel: 'Operations',
    title: 'Digital Inventory Twins Power Live What-If Stress Testing Across Multi-Echelon Networks',
    summary:
      'Operations leaders simulate port closures, demand spikes, and lead-time drift to optimize safety stock continuously.',
    source: 'Industrial Ops',
    link: 'https://www.supplychaindive.com/topic/technology/',
    publishedAt: null,
  },
  {
    id: 'fb-ops-4',
    category: 'operations',
    catLabel: 'Operations',
    title: 'Predictive Fleet Routing & Telemetry Trim Last-Mile Fuel Burn and Idle Yard Time',
    summary:
      'Dynamic route re-sequencing paired with live dock scheduling improves on-time-in-full (OTIF) delivery reliability.',
    source: 'Fleet & Fulfillment',
    link: 'https://www.supplychaindive.com/topic/logistics/',
    publishedAt: null,
  },
];

export function formatRelativeTime(isoString) {
  if (!isoString) return 'Briefing';
  const ts = Date.parse(isoString);
  if (!Number.isFinite(ts)) return 'Briefing';
  const diffMin = Math.max(1, Math.round((Date.now() - ts) / 60000));
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  if (diffDay <= 7) return `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
