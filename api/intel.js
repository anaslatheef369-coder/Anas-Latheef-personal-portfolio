// ============================================================================
// LIVE GLOBAL INTELLIGENCE RSS AGGREGATOR (Vercel Serverless + Vite Dev)
// Aggregates real-time Current Affairs, Global Supply Chain, Business, and
// Operations dispatches from public RSS feeds with edge caching (15 min).
// ============================================================================

const FEED_SOURCES = [
  // 1. CURRENT AFFAIRS (Geopolitics, World Events, Global Trade Policy)
  {
    category: 'affairs',
    label: 'Current Affairs',
    defaultSource: 'BBC World',
    url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
    limit: 5,
  },
  {
    category: 'affairs',
    label: 'Current Affairs',
    defaultSource: 'Global Affairs',
    url: 'https://news.google.com/rss/search?q=(global+trade+OR+tariffs+OR+geopolitics+OR+world+economy)+when:14d&hl=en-US&gl=US&ceid=US:en',
    isGoogleNews: true,
    limit: 5,
  },

  // 2. GLOBAL SUPPLY CHAIN (Maritime, Freight, Ports, Logistics)
  {
    category: 'supply-chain',
    label: 'Supply Chain',
    defaultSource: 'Supply Chain Dive',
    url: 'https://www.supplychaindive.com/feeds/news/',
    limit: 6,
  },
  {
    category: 'supply-chain',
    label: 'Supply Chain',
    defaultSource: 'Supply Chain Wire',
    url: 'https://news.google.com/rss/search?q=(global+supply+chain+OR+maritime+freight+OR+container+shipping)+when:14d&hl=en-US&gl=US&ceid=US:en',
    isGoogleNews: true,
    limit: 5,
  },

  // 3. BUSINESS (Markets, Corporate Strategy, Economy)
  {
    category: 'business',
    label: 'Business',
    defaultSource: 'BBC Business',
    url: 'https://feeds.bbci.co.uk/news/business/rss.xml',
    limit: 5,
  },
  {
    category: 'business',
    label: 'Business',
    defaultSource: 'CNBC Business',
    url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10001147',
    limit: 5,
  },

  // 4. OPERATIONS (Manufacturing, Warehouse Automation, ERP, Inventory Ops)
  {
    category: 'operations',
    label: 'Operations',
    defaultSource: 'Manufacturing Dive',
    url: 'https://www.manufacturingdive.com/feeds/news/',
    limit: 6,
  },
  {
    category: 'operations',
    label: 'Operations',
    defaultSource: 'Operations Wire',
    url: 'https://news.google.com/rss/search?q=(business+operations+OR+warehouse+automation+OR+manufacturing+operations+OR+inventory+management)+when:14d&hl=en-US&gl=US&ceid=US:en',
    isGoogleNews: true,
    limit: 5,
  },
];

function decodeHtmlEntities(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&#39;|&apos;/g, "'")
    .replace(/&#8217;|&rsquo;/g, '’')
    .replace(/&#8216;|&lsquo;/g, '‘')
    .replace(/&#8220;|&ldquo;/g, '“')
    .replace(/&#8221;|&rdquo;/g, '”')
    .replace(/&#8211;|&ndash;/g, '–')
    .replace(/&#8212;|&mdash;/g, '—')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 31 && code < 65535 ? String.fromCharCode(code) : '';
    });
}

function cleanText(raw = '') {
  // Double-decode handles RSS feeds with escaped HTML inside descriptions (e.g. &lt;p&gt;...&lt;/p&gt;)
  const once = decodeHtmlEntities(raw);
  const stripped = once.replace(/<[^>]*>/g, ' ');
  return decodeHtmlEntities(stripped).replace(/\s+/g, ' ').trim();
}

function extractTag(block, tag) {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = block.match(re);
  return m ? m[1].trim() : '';
}

function safeHttpsUrl(rawUrl = '') {
  const cleaned = decodeHtmlEntities(rawUrl).trim();
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  return '';
}

function parseRssXml(xml, feed) {
  const items = [];
  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];

  for (let i = 0; i < itemMatches.length && items.length < feed.limit; i++) {
    const block = itemMatches[i];
    let title = cleanText(extractTag(block, 'title'));
    const link = safeHttpsUrl(extractTag(block, 'link'));
    if (!title || !link) continue;

    let source = cleanText(extractTag(block, 'source')) || feed.defaultSource;

    // Google News titles often end with " - Publisher Name"; extract clean headline + publisher
    if (feed.isGoogleNews) {
      const dashIdx = title.lastIndexOf(' - ');
      if (dashIdx > 20) {
        const trailing = title.slice(dashIdx + 3).trim();
        if (!extractTag(block, 'source') && trailing.length > 1 && trailing.length < 44) {
          source = trailing;
        }
        title = title.slice(0, dashIdx).trim();
      }
    }

    const rawDesc = extractTag(block, 'description');
    let summary = cleanText(rawDesc);
    // Avoid repeating identical Google News link lists as summaries
    if (feed.isGoogleNews && summary.length > 160) {
      summary = `${summary.slice(0, 156).trim()}…`;
    } else if (summary.length > 185) {
      summary = `${summary.slice(0, 181).trim()}…`;
    }
    if (summary.toLowerCase().startsWith(title.toLowerCase().slice(0, 36))) {
      summary = '';
    }

    const rawDate = extractTag(block, 'pubDate') || extractTag(block, 'dc:date');
    const parsedTime = rawDate ? Date.parse(rawDate) : NaN;
    const publishedAt = Number.isFinite(parsedTime) ? new Date(parsedTime).toISOString() : null;

    items.push({
      id: `${feed.category}-${i}-${title.slice(0, 24).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      category: feed.category,
      catLabel: feed.label,
      title,
      summary,
      source: source || feed.defaultSource,
      link,
      publishedAt,
    });
  }

  return items;
}

async function fetchSingleFeed(feed) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6500);
  try {
    const resp = await fetch(feed.url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AnasLatheefGlobalIntel/1.0)',
        Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
      },
    });
    if (!resp.ok) return [];
    const xml = await resp.text();
    return parseRssXml(xml, feed);
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchLiveIntel() {
  const results = await Promise.allSettled(FEED_SOURCES.map((f) => fetchSingleFeed(f)));
  const all = [];
  const seen = new Set();

  for (const res of results) {
    if (res.status !== 'fulfilled') continue;
    for (const item of res.value) {
      const key = item.title.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 56);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      all.push(item);
    }
  }

  // Sort newest first while keeping clean per-category balance
  all.sort((a, b) => {
    const ta = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const tb = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    return tb - ta;
  });

  // Cap to 8 freshest items per category (max 32 total)
  const counts = {};
  const balanced = [];
  for (const item of all) {
    counts[item.category] = (counts[item.category] || 0) + 1;
    if (counts[item.category] <= 8) {
      balanced.push(item);
    }
  }

  return {
    mode: balanced.length >= 4 ? 'live' : 'fallback',
    updatedAt: new Date().toISOString(),
    items: balanced,
  };
}

export default async function handler(_req, res) {
  try {
    const payload = await fetchLiveIntel();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=1800');
    res.status(200).json(payload);
  } catch {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.status(200).json({
      mode: 'fallback',
      updatedAt: new Date().toISOString(),
      items: [],
    });
  }
}
