import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, RefreshCw, Search, X, Radio } from 'lucide-react';
import { IridiumCard } from './IridiumCard';
import {
  CATEGORY_META,
  FALLBACK_INTEL_ITEMS,
  INTEL_CATEGORIES,
  formatRelativeTime,
} from '../data/globalIntelData';

const PILLAR_ORDER = ['affairs', 'supply-chain', 'business', 'operations'];

// Module-level deduplicated promise + 15m memory cache (React StrictMode-safe, zero duplicate fetches!)
let sharedIntelPromise = null;
let sharedIntelCache = { data: null, ts: 0 };

function fetchIntelShared(force = false) {
  const isFresh =
    !force && sharedIntelCache.data && Date.now() - sharedIntelCache.ts < 15 * 60 * 1000;
  if (isFresh) return Promise.resolve(sharedIntelCache.data);
  if (!force && sharedIntelPromise) return sharedIntelPromise;

  const p = fetch(force ? '/api/intel?refresh=1' : '/api/intel', {
    cache: force ? 'no-store' : 'default',
  })
    .then((resp) => (resp.ok ? resp.json() : null))
    .then((data) => {
      if (data && Array.isArray(data.items) && data.items.length > 0) {
        sharedIntelCache = { data, ts: Date.now() };
      }
      return data;
    })
    .catch(() => null)
    .finally(() => {
      if (sharedIntelPromise === p) sharedIntelPromise = null;
    });

  sharedIntelPromise = p;
  return p;
}

// Merge live RSS items with curated fallbacks so every pillar always has rich coverage
function mergeWithFallback(liveItems) {
  if (!Array.isArray(liveItems) || liveItems.length === 0) {
    return FALLBACK_INTEL_ITEMS;
  }
  const byCat = {
    affairs: [],
    'supply-chain': [],
    business: [],
    operations: [],
  };
  for (const item of liveItems) {
    if (byCat[item.category]) byCat[item.category].push(item);
  }
  const merged = [];
  for (const cat of PILLAR_ORDER) {
    const liveCat = byCat[cat];
    merged.push(...liveCat);
    if (liveCat.length < 4) {
      const fb = FALLBACK_INTEL_ITEMS.filter((x) => x.category === cat).slice(0, 4 - liveCat.length);
      merged.push(...fb);
    }
  }
  return merged;
}

export const GlobalIntelSection = ({ active = false, onModalToggle }) => {
  const [selectedCat, setSelectedCat] = useState('all');
  const [items, setItems] = useState(FALLBACK_INTEL_ITEMS);
  const [feedMode, setFeedMode] = useState('loading'); // 'loading' | 'live' | 'fallback'
  const [updatedAt, setUpdatedAt] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [deskOpen, setDeskOpen] = useState(false);
  const [deskCat, setDeskCat] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const applyFeedPayload = useCallback((data) => {
    if (data && Array.isArray(data.items) && data.items.length > 0) {
      setItems(mergeWithFallback(data.items));
      setFeedMode(data.mode === 'live' ? 'live' : 'fallback');
      setUpdatedAt(data.updatedAt || new Date().toISOString());
    } else {
      setItems(FALLBACK_INTEL_ITEMS);
      setFeedMode('fallback');
    }
  }, []);

  const handleManualRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const data = await fetchIntelShared(true);
      applyFeedPayload(data);
    } finally {
      setIsRefreshing(false);
    }
  }, [applyFeedPayload]);

  // Fetch live intelligence once (StrictMode-safe shared promise) and quietly refresh if >15m stale on revisit
  useEffect(() => {
    let alive = true;
    fetchIntelShared(false).then((data) => {
      if (alive) applyFeedPayload(data);
    });
    return () => {
      alive = false;
    };
  }, [active, applyFeedPayload]);

  // Notify App so custom companion & background scrolling pause cleanly while reading the full desk
  useEffect(() => {
    onModalToggle?.(deskOpen);
  }, [deskOpen, onModalToggle]);

  useEffect(() => {
    if (!deskOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setDeskOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [deskOpen]);

  // 4 spotlight cards for Station 05 (1 per pillar on 'all', or top 4 for a chosen pillar)
  const previewCards = useMemo(() => {
    if (selectedCat === 'all') {
      const picks = [];
      for (const cat of PILLAR_ORDER) {
        const first = items.find((item) => item.category === cat);
        if (first) picks.push(first);
      }
      return picks.slice(0, 4);
    }
    return items.filter((item) => item.category === selectedCat).slice(0, 4);
  }, [items, selectedCat]);

  // Full filtered list for the Global Intelligence Desk modal
  const deskItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (deskCat !== 'all' && item.category !== deskCat) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.summary && item.summary.toLowerCase().includes(q)) ||
        item.source.toLowerCase().includes(q) ||
        item.catLabel.toLowerCase().includes(q)
      );
    });
  }, [items, deskCat, searchQuery]);

  const countsByCat = useMemo(() => {
    const map = { all: items.length };
    for (const cat of PILLAR_ORDER) {
      map[cat] = items.filter((i) => i.category === cat).length;
    }
    return map;
  }, [items]);

  const openFullDesk = () => {
    setDeskCat(selectedCat);
    setDeskOpen(true);
  };

  return (
    <>
      <div className="my-auto w-full max-w-[548px]">
        <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-candy-tangerine mb-1.5">
          05 · JUPITER · GLOBAL INTELLIGENCE
        </p>
        <p className="font-mono text-[11px] tracking-[0.15em] uppercase text-candy-gold mb-3">
          CURRENT AFFAIRS · SUPPLY CHAIN · BUSINESS &amp; OPERATIONS
        </p>

        {/* Heading + Live Status + Full Desk Trigger */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3.5">
          <h2 className="text-[clamp(28px,3.8vw,52px)] font-display font-extralight leading-[1.05] tracking-[-0.03em] text-white whitespace-nowrap">
            Global <span className="text-candy-gold-gradient font-semibold">Briefings.</span>
          </h2>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              title={
                feedMode === 'live'
                  ? 'Live global wire — click to refresh'
                  : 'Refresh global briefings'
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-2 border border-white/15 bg-[#0D0818]/85 hover:border-candy-mint text-candy-mint font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] transition-colors disabled:opacity-60"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  feedMode === 'live'
                    ? 'bg-candy-mint shadow-[0_0_8px_#38F2D6] animate-pulse'
                    : 'bg-candy-gold'
                }`}
              />
              <span>{feedMode === 'live' ? 'LIVE' : 'INTEL'}</span>
              <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={openFullDesk}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-candy-gold/45 bg-candy-gold/10 hover:bg-candy-gold hover:text-[#07050E] font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-candy-goldLight transition-colors"
            >
              Full Desk <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Interactive 5-Pillar Category Filter Strip */}
        <div className="flex flex-wrap items-center gap-1.5 mb-3.5">
          {INTEL_CATEGORIES.map((cat) => {
            const isSel = selectedCat === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCat(cat.id)}
                style={{
                  borderColor: isSel ? cat.accent : 'rgba(255,255,255,0.14)',
                  color: isSel ? '#07050E' : '#FFF9F2',
                  backgroundColor: isSel ? cat.accent : 'rgba(13, 8, 24, 0.78)',
                  boxShadow: isSel ? `0 0 16px ${cat.glow}` : 'none',
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 border font-mono text-[9.5px] font-semibold tracking-[0.13em] uppercase transition-all"
              >
                {!isSel && (
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: cat.accent }}
                  />
                )}
                <span>{cat.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* 2x2 Global Intelligence Dispatch Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {previewCards.map((item) => {
            const meta = CATEGORY_META[item.category] || CATEGORY_META.affairs;
            return (
              <a
                key={item.id}
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="group block"
              >
                <IridiumCard
                  className="p-3.5 sm:p-4 h-full flex flex-col justify-between"
                  glowColor={meta.glow}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className="inline-block px-2 py-0.5 border font-mono text-[8.5px] font-semibold uppercase tracking-[0.16em] whitespace-nowrap"
                        style={{
                          borderColor: `${meta.accent}66`,
                          backgroundColor: `${meta.accent}1A`,
                          color: meta.accent,
                        }}
                      >
                        {item.catLabel}
                      </span>
                      <span className="font-mono text-[9.5px] text-text-muted/85 whitespace-nowrap tabular-nums">
                        {formatRelativeTime(item.publishedAt)}
                      </span>
                    </div>

                    <h3 className="text-[13px] sm:text-[13.5px] font-display font-semibold text-white group-hover:text-candy-gold transition-colors leading-snug line-clamp-3">
                      {item.title}
                    </h3>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-[10.5px] font-mono text-text-muted">
                    <span className="truncate uppercase tracking-[0.1em]">{item.source}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-candy-gold group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </div>
                </IridiumCard>
              </a>
            );
          })}
        </div>
      </div>

      {/* FULL-SCREEN GLOBAL INTELLIGENCE DESK MODAL (Portal mounted above all fixed layers) */}
      {deskOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Global Intelligence Desk"
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6 lg:p-10 bg-[#05030A]/90 backdrop-blur-xl"
            onClick={(e) => {
              if (e.target === e.currentTarget) setDeskOpen(false);
            }}
          >
            <div className="relative w-full max-w-6xl max-h-[88vh] flex flex-col rounded-2xl border border-candy-gold/35 bg-[#0A0714] bg-gradient-to-b from-[#110B1E] to-[#07050E] shadow-[0_28px_90px_rgba(0,0,0,0.95)] overflow-hidden">
              {/* Top Candy Energy Bar */}
              <div className="h-[2px] w-full bg-gradient-to-r from-candy-tangerine via-candy-gold to-candy-mint shrink-0" />

              {/* Desk Header */}
              <div className="px-5 sm:px-7 py-4 sm:py-5 border-b border-white/10 flex flex-wrap items-center justify-between gap-4 shrink-0">
                <div>
                  <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] uppercase text-candy-tangerine mb-1">
                    <Radio className="w-3.5 h-3.5 text-candy-mint" />
                    <span>
                      {feedMode === 'live' ? 'LIVE GLOBAL WIRE' : 'CURATED INTELLIGENCE WIRE'}
                    </span>
                    {updatedAt && (
                      <span className="text-text-muted">
                        · SYNCED {formatRelativeTime(updatedAt).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-light tracking-[-0.02em] text-white">
                    Current Affairs, Supply Chain,{' '}
                    <span className="text-candy-gold-gradient font-semibold">
                      Business &amp; Operations.
                    </span>
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleManualRefresh}
                    disabled={isRefreshing}
                    className="inline-flex items-center gap-1.5 px-3 py-2 border border-candy-mint/40 bg-candy-mint/10 hover:bg-candy-mint hover:text-[#07050E] font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-candy-mint transition-colors disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeskOpen(false)}
                    aria-label="Close Global Intelligence Desk"
                    className="inline-flex items-center gap-1.5 px-3 py-2 border border-white/20 hover:border-candy-gold bg-white/5 text-white hover:text-candy-gold font-mono text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Close</span>
                  </button>
                </div>
              </div>

              {/* Filter Tabs + Search Row */}
              <div className="px-5 sm:px-7 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-[#090612]/65 shrink-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  {INTEL_CATEGORIES.map((cat) => {
                    const isSel = deskCat === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setDeskCat(cat.id)}
                        style={{
                          borderColor: isSel ? cat.accent : 'rgba(255,255,255,0.14)',
                          color: isSel ? '#07050E' : '#FFF9F2',
                          backgroundColor: isSel ? cat.accent : 'rgba(15, 10, 26, 0.85)',
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border font-mono text-[10px] font-semibold tracking-[0.13em] uppercase transition-all"
                      >
                        <span>{cat.label}</span>
                        <span className="opacity-75 tabular-nums">({countsByCat[cat.id] || 0})</span>
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter tariffs, freight, AI, ERP..."
                    className="w-full pl-8 pr-3 py-1.5 bg-[#0D0818] border border-white/15 focus:border-candy-gold rounded text-xs font-mono text-white placeholder:text-text-muted/60 outline-none transition-colors"
                  />
                </div>
              </div>

              {/* Scrollable Dispatches Grid */}
              <div className="p-5 sm:p-7 overflow-y-auto flex-1">
                {deskItems.length === 0 ? (
                  <div className="py-16 text-center font-mono text-xs uppercase tracking-[0.16em] text-text-muted">
                    No briefings match &ldquo;{searchQuery}&rdquo;.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {deskItems.map((item) => {
                      const meta = CATEGORY_META[item.category] || CATEGORY_META.affairs;
                      return (
                        <a
                          key={item.id}
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group block"
                        >
                          <IridiumCard
                            className="p-4 h-full flex flex-col justify-between"
                            glowColor={meta.glow}
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-2.5">
                                <span
                                  className="inline-block px-2 py-0.5 border font-mono text-[9px] font-semibold uppercase tracking-[0.15em]"
                                  style={{
                                    borderColor: `${meta.accent}66`,
                                    backgroundColor: `${meta.accent}1A`,
                                    color: meta.accent,
                                  }}
                                >
                                  {item.catLabel}
                                </span>
                                <span className="font-mono text-[10px] text-text-muted tabular-nums">
                                  {formatRelativeTime(item.publishedAt)}
                                </span>
                              </div>
                              <h3 className="text-sm font-display font-semibold text-white group-hover:text-candy-gold transition-colors leading-snug mb-2">
                                {item.title}
                              </h3>
                              {item.summary && (
                                <p className="text-xs text-text-muted/90 leading-relaxed line-clamp-3">
                                  {item.summary}
                                </p>
                              )}
                            </div>

                            <div className="mt-3.5 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-[10.5px] font-mono text-text-muted">
                              <span className="truncate uppercase tracking-[0.1em]">
                                {item.source}
                              </span>
                              <span className="inline-flex items-center gap-1 text-candy-gold shrink-0">
                                <span>READ</span>
                                <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                              </span>
                            </div>
                          </IridiumCard>
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
