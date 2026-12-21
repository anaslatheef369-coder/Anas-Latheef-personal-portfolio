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

export const GlobalIntelSection = ({ active = false, onModalToggle, themeMode = 'night' }) => {
  const isDay = themeMode === 'day';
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
        <p
          className={`font-mono text-[10px] tracking-[0.22em] uppercase mb-1.5 ${
            isDay
              ? 'text-blush drop-shadow-[0_1px_6px_rgba(2,3,8,0.85)]'
              : 'text-rose'
          }`}
        >
          05 · JUPITER · GLOBAL INTELLIGENCE
        </p>
        <p
          className={`font-mono text-[11px] tracking-[0.15em] uppercase mb-3 ${
            isDay
              ? 'text-blush-light drop-shadow-[0_1px_6px_rgba(2,3,8,0.85)]'
              : 'text-blush'
          }`}
        >
          CURRENT AFFAIRS · SUPPLY CHAIN · BUSINESS &amp; OPERATIONS
        </p>

        {/* Heading + Live Status + Full Desk Trigger */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3.5">
          <h2
            className={`text-[clamp(28px,3.8vw,52px)] font-display font-extralight leading-[1.05] tracking-[-0.03em] whitespace-nowrap text-white ${
              isDay ? 'drop-shadow-[0_2px_12px_rgba(2,3,8,0.85)]' : ''
            }`}
          >
            Global <span className="text-blush-gradient font-semibold">Briefings.</span>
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
              className={`inline-flex items-center gap-1.5 px-2.5 py-2 border font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] transition-colors disabled:opacity-60 ${
                isDay
                  ? 'border-[#125E10]/30 bg-white/85 hover:border-[#125E10] text-[#125E10]'
                  : 'border-white/15 bg-[#1D0008]/85 hover:border-kelly text-kelly'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  feedMode === 'live'
                    ? 'bg-kelly shadow-[0_0_8px_#2DC92A] animate-pulse'
                    : isDay
                      ? 'bg-[#8F2D49]'
                      : 'bg-blush'
                }`}
              />
              <span>{feedMode === 'live' ? 'LIVE' : 'INTEL'}</span>
              <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={openFullDesk}
              className={`inline-flex items-center gap-1.5 px-3 py-2 border font-mono text-[10px] font-bold uppercase tracking-[0.15em] transition-colors ${
                isDay
                  ? 'border-[#4A0F24]/35 bg-[#FFEAEE] hover:bg-[#4A0F24] hover:text-[#FFF1F4] text-[#4A0F24]'
                  : 'border-blush/45 bg-blush/10 hover:bg-blush hover:text-[#130004] text-blush-light'
              }`}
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
                  borderColor: isDay
                    ? isSel
                      ? '#4A0F24'
                      : 'rgba(74, 15, 36, 0.22)'
                    : isSel
                      ? cat.accent
                      : 'rgba(255,255,255,0.14)',
                  color: isDay
                    ? isSel
                      ? '#FFF1F4'
                      : '#4A0F24'
                    : isSel
                      ? '#130004'
                      : '#FFF1F4',
                  backgroundColor: isDay
                    ? isSel
                      ? '#4A0F24'
                      : 'rgba(255, 255, 255, 0.85)'
                    : isSel
                      ? cat.accent
                      : 'rgba(29, 0, 8, 0.78)',
                  boxShadow: isSel ? (isDay ? '0 6px 18px rgba(74,15,36,0.18)' : `0 0 16px ${cat.glow}`) : 'none',
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 border font-mono text-[9.5px] font-semibold tracking-[0.13em] uppercase transition-all"
              >
                {!isSel && (
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: isDay ? '#8F2D49' : cat.accent }}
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
                        style={
                          isDay
                            ? {
                                borderColor: 'rgba(74, 15, 36, 0.25)',
                                backgroundColor: '#FFEAEE',
                                color: '#4A0F24',
                              }
                            : {
                                borderColor: `${meta.accent}66`,
                                backgroundColor: `${meta.accent}1A`,
                                color: meta.accent,
                              }
                        }
                      >
                        {item.catLabel}
                      </span>
                      <span
                        className={`font-mono text-[9.5px] whitespace-nowrap tabular-nums ${
                          isDay ? 'text-[#6E3B49]' : 'text-text-muted/85'
                        }`}
                      >
                        {formatRelativeTime(item.publishedAt)}
                      </span>
                    </div>

                    <h3
                      className={`text-[13px] sm:text-[13.5px] font-display font-semibold transition-colors leading-snug line-clamp-3 ${
                        isDay
                          ? 'text-[#4A0F24] group-hover:text-[#8F2D49]'
                          : 'text-white group-hover:text-blush'
                      }`}
                    >
                      {item.title}
                    </h3>
                  </div>

                  <div
                    className={`mt-3 pt-2.5 border-t flex items-center justify-between gap-2 text-[10.5px] font-mono ${
                      isDay ? 'border-[#4A0F24]/15 text-[#6E3B49]' : 'border-white/10 text-text-muted'
                    }`}
                  >
                    <span className="truncate uppercase tracking-[0.1em]">{item.source}</span>
                    <ArrowUpRight
                      className={`w-3.5 h-3.5 shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform ${
                        isDay ? 'text-[#8F2D49]' : 'text-blush'
                      }`}
                    />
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
            className={`fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6 lg:p-10 backdrop-blur-xl ${
              isDay ? 'bg-[#FFF6F8]/85' : 'bg-[#0C0002]/90'
            }`}
            onClick={(e) => {
              if (e.target === e.currentTarget) setDeskOpen(false);
            }}
          >
            <div
              className={`relative w-full max-w-6xl max-h-[88vh] flex flex-col rounded-2xl border overflow-hidden ${
                isDay
                  ? 'border-[#4A0F24]/25 bg-gradient-to-b from-[#FFF6F8] via-[#FFF1F4] to-[#FFEAEE] shadow-[0_28px_80px_rgba(74,15,36,0.18)]'
                  : 'border-blush/35 bg-[#1D0008] bg-gradient-to-b from-[#4A0F24] via-[#300012] to-[#130004] shadow-[0_28px_90px_rgba(0,0,0,0.95)]'
              }`}
            >
              {/* Top Accent Bar (same-hue ramp — avoids Blush-to-Kelly gray dead zone) */}
              <div
                className={`h-[2px] w-full shrink-0 ${
                  isDay
                    ? 'bg-gradient-to-r from-[#4A0F24] via-[#8F2D49] to-[#F6CBD4]'
                    : 'bg-gradient-to-r from-[#4A0F24] via-rose to-blush'
                }`}
              />

              {/* Desk Header */}
              <div
                className={`px-5 sm:px-7 py-4 sm:py-5 border-b flex flex-wrap items-center justify-between gap-4 shrink-0 ${
                  isDay ? 'border-[#4A0F24]/15' : 'border-white/10'
                }`}
              >
                <div>
                  <div
                    className={`flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] uppercase mb-1 ${
                      isDay ? 'text-[#8F2D49]' : 'text-rose'
                    }`}
                  >
                    <Radio className={`w-3.5 h-3.5 ${isDay ? 'text-[#125E10]' : 'text-kelly'}`} />
                    <span>
                      {feedMode === 'live' ? 'LIVE GLOBAL WIRE' : 'CURATED INTELLIGENCE WIRE'}
                    </span>
                    {updatedAt && (
                      <span className={isDay ? 'text-[#6E3B49]' : 'text-text-muted'}>
                        · SYNCED {formatRelativeTime(updatedAt).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <h2
                    className={`font-display text-xl sm:text-2xl font-light tracking-[-0.02em] ${
                      isDay ? 'text-[#4A0F24]' : 'text-white'
                    }`}
                  >
                    Current Affairs, Supply Chain,{' '}
                    <span
                      className={
                        isDay
                          ? 'bg-gradient-to-r from-[#4A0F24] via-[#7A1F3D] to-[#B53D60] bg-clip-text text-transparent font-semibold'
                          : 'text-blush-gradient font-semibold'
                      }
                    >
                      Business &amp; Operations.
                    </span>
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleManualRefresh}
                    disabled={isRefreshing}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 border font-mono text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors disabled:opacity-50 ${
                      isDay
                        ? 'border-[#125E10]/35 bg-[#125E10]/10 hover:bg-[#125E10] hover:text-white text-[#125E10]'
                        : 'border-kelly/40 bg-kelly/10 hover:bg-kelly hover:text-[#130004] text-kelly'
                    }`}
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeskOpen(false)}
                    aria-label="Close Global Intelligence Desk"
                    className={`inline-flex items-center gap-1.5 px-3 py-2 border font-mono text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors ${
                      isDay
                        ? 'border-[#4A0F24]/25 hover:border-[#4A0F24] bg-white/80 text-[#4A0F24] hover:bg-[#FFEAEE]'
                        : 'border-white/20 hover:border-blush bg-white/5 text-white hover:text-blush'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Close</span>
                  </button>
                </div>
              </div>

              {/* Filter Tabs + Search Row */}
              <div
                className={`px-5 sm:px-7 py-3.5 border-b flex flex-wrap items-center justify-between gap-3 shrink-0 ${
                  isDay ? 'border-[#4A0F24]/15 bg-white/55' : 'border-white/10 bg-[#1D0008]/65'
                }`}
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  {INTEL_CATEGORIES.map((cat) => {
                    const isSel = deskCat === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setDeskCat(cat.id)}
                        style={{
                          borderColor: isDay
                            ? isSel
                              ? '#4A0F24'
                              : 'rgba(74, 15, 36, 0.22)'
                            : isSel
                              ? cat.accent
                              : 'rgba(255,255,255,0.14)',
                          color: isDay
                            ? isSel
                              ? '#FFF1F4'
                              : '#4A0F24'
                            : isSel
                              ? '#130004'
                              : '#FFF1F4',
                          backgroundColor: isDay
                            ? isSel
                              ? '#4A0F24'
                              : 'rgba(255, 255, 255, 0.85)'
                            : isSel
                              ? cat.accent
                              : 'rgba(29, 0, 8, 0.85)',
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
                  <Search
                    className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${
                      isDay ? 'text-[#6E3B49]' : 'text-text-muted'
                    }`}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter tariffs, freight, AI, ERP..."
                    className={`w-full pl-8 pr-3 py-1.5 border rounded text-xs font-mono outline-none transition-colors ${
                      isDay
                        ? 'bg-white border-[#4A0F24]/25 focus:border-[#4A0F24] text-[#4A0F24] placeholder:text-[#6E3B49]/70'
                        : 'bg-[#1D0008] border-white/15 focus:border-blush text-white placeholder:text-text-muted/60'
                    }`}
                  />
                </div>
              </div>

              {/* Scrollable Dispatches Grid */}
              <div className="p-5 sm:p-7 overflow-y-auto flex-1">
                {deskItems.length === 0 ? (
                  <div
                    className={`py-16 text-center font-mono text-xs uppercase tracking-[0.16em] ${
                      isDay ? 'text-[#6E3B49]' : 'text-text-muted'
                    }`}
                  >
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
                                  style={
                                    isDay
                                      ? {
                                          borderColor: 'rgba(74, 15, 36, 0.25)',
                                          backgroundColor: '#FFEAEE',
                                          color: '#4A0F24',
                                        }
                                      : {
                                          borderColor: `${meta.accent}66`,
                                          backgroundColor: `${meta.accent}1A`,
                                          color: meta.accent,
                                        }
                                  }
                                >
                                  {item.catLabel}
                                </span>
                                <span
                                  className={`font-mono text-[10px] tabular-nums ${
                                    isDay ? 'text-[#6E3B49]' : 'text-text-muted'
                                  }`}
                                >
                                  {formatRelativeTime(item.publishedAt)}
                                </span>
                              </div>
                              <h3
                                className={`text-sm font-display font-semibold transition-colors leading-snug mb-2 ${
                                  isDay
                                    ? 'text-[#4A0F24] group-hover:text-[#8F2D49]'
                                    : 'text-white group-hover:text-blush'
                                }`}
                              >
                                {item.title}
                              </h3>
                              {item.summary && (
                                <p
                                  className={`text-xs leading-relaxed line-clamp-3 ${
                                    isDay ? 'text-[#592333]' : 'text-text-muted/90'
                                  }`}
                                >
                                  {item.summary}
                                </p>
                              )}
                            </div>

                            <div
                              className={`mt-3.5 pt-2.5 border-t flex items-center justify-between gap-2 text-[10.5px] font-mono ${
                                isDay
                                  ? 'border-[#4A0F24]/15 text-[#6E3B49]'
                                  : 'border-white/10 text-text-muted'
                              }`}
                            >
                              <span className="truncate uppercase tracking-[0.1em]">
                                {item.source}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 shrink-0 ${
                                  isDay ? 'text-[#8F2D49]' : 'text-blush'
                                }`}
                              >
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
