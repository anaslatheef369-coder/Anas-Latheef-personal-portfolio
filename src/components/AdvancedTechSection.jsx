import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  ChevronDown,
  Compass,
  Cpu,
  Layers,
  Play,
  Rocket,
  Search,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { IridiumCard } from './IridiumCard';
import { TechLogoBadge } from './TechLogoBadge';
import { ProjectMiniVisual } from './TechProjectVisuals';
import { TechProjectModal } from './TechProjectModal';
import {
  ADVANCED_TECHNOLOGIES,
  LEARNING_STATUS_META,
  PRACTICAL_APPLICATIONS,
  ROADMAP_PHASES,
  TECH_CATEGORIES,
  TECH_CATEGORY_MAP,
} from '../data/advancedTechData';
import { ALL_TECH_PROJECTS, TECH_PROJECTS_BY_ID } from '../data/techProjectsData';

const VIEW_TABS = [
  { id: 'technologies', label: 'Technologies', count: ADVANCED_TECHNOLOGIES.length, icon: Cpu },
  { id: 'projects', label: 'Projects', count: ALL_TECH_PROJECTS.length, icon: Rocket },
  { id: 'applications', label: 'Applications', count: PRACTICAL_APPLICATIONS.length, icon: Layers },
  { id: 'roadmap', label: 'Future Roadmap', count: ROADMAP_PHASES.length, icon: Compass },
];

// Qualitative 3-segment learning stage indicator (replaces fake percentage bars)
const LearningStatusPill = ({ statusKey, isDay, compact = false }) => {
  const meta = LEARNING_STATUS_META[statusKey] || LEARNING_STATUS_META.building;
  const color = isDay ? meta.dayColor : meta.nightColor;

  return (
    <span
      title={`${meta.label}: ${meta.description}`}
      className="inline-flex items-center gap-1.5 px-2 py-0.5 border font-mono text-[9px] font-semibold uppercase tracking-[0.13em] shrink-0"
      style={
        isDay
          ? {
              borderColor: `${color}40`,
              backgroundColor: statusKey === 'active' ? 'rgba(18, 94, 16, 0.08)' : '#FFF6F8',
              color,
            }
          : {
              borderColor: `${color}55`,
              backgroundColor: statusKey === 'active' ? 'rgba(45, 201, 42, 0.12)' : 'rgba(19, 0, 4, 0.55)',
              color,
            }
      }
    >
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3].map((dot) => (
          <span
            key={dot}
            className="w-1.5 h-1.5 rounded-full"
            style={{
              backgroundColor: dot <= meta.step ? color : 'transparent',
              border: `1px solid ${color}`,
              opacity: dot <= meta.step ? 1 : 0.38,
            }}
          />
        ))}
      </span>
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </span>
  );
};

// Expandable Technology Card (used in both inline station preview and Full Explorer modal)
const TechnologyCard = ({ tech, isExpanded, onToggle, onOpenProject, isDay }) => {
  const cat = TECH_CATEGORY_MAP[tech.category] || TECH_CATEGORIES[0];
  const project = TECH_PROJECTS_BY_ID[tech.id];

  return (
    <IridiumCard
      className="transition-all duration-200"
      glowColor={cat.glow}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isExpanded}
        className="w-full text-left p-3.5 sm:p-4 focus:outline-none"
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <TechLogoBadge
              logoKey={tech.logoKey}
              accent={cat.accent}
              isDay={isDay}
              size="md"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                <span
                  className={`font-mono text-[9px] font-semibold uppercase tracking-[0.14em] ${
                    isDay ? 'text-[#8F2D49]' : 'text-blush/85'
                  }`}
                >
                  {cat.shortLabel}
                </span>
                <span className={isDay ? 'text-[#4A0F24]/30' : 'text-white/25'}>·</span>
                <span
                  className={`font-mono text-[9px] uppercase tracking-[0.12em] ${
                    isDay ? 'text-[#6E3B49]' : 'text-text-muted'
                  }`}
                >
                  {tech.priority}
                </span>
              </div>
              <h3
                className={`text-sm font-display font-semibold leading-snug ${
                  isDay ? 'text-[#4A0F24]' : 'text-white'
                }`}
              >
                {tech.name}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <LearningStatusPill statusKey={tech.status} isDay={isDay} compact />
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isExpanded ? 'rotate-180' : ''
              } ${isDay ? 'text-[#6E3B49]' : 'text-blush/80'}`}
            />
          </div>
        </div>

        <p
          className={`mt-2 text-xs leading-relaxed ${
            isDay ? 'text-[#592333]' : 'text-text-main/85'
          }`}
        >
          {tech.summary}
        </p>
      </button>

      {isExpanded && (
        <div
          className={`px-3.5 sm:px-4 pb-4 pt-3 border-t space-y-2.5 ${
            isDay ? 'border-[#4A0F24]/15 bg-white/50' : 'border-white/10 bg-[#130004]/45'
          }`}
        >
          <div className="grid grid-cols-1 gap-2">
            <div>
              <span
                className={`block font-mono text-[9px] font-semibold uppercase tracking-[0.15em] mb-0.5 ${
                  isDay ? 'text-[#8F2D49]' : 'text-blush'
                }`}
              >
                What It Does
              </span>
              <p className={`text-xs leading-relaxed ${isDay ? 'text-[#4A0F24]' : 'text-text-main/90'}`}>
                {tech.whatItDoes}
              </p>
            </div>

            <div>
              <span
                className={`block font-mono text-[9px] font-semibold uppercase tracking-[0.15em] mb-0.5 ${
                  isDay ? 'text-[#8F2D49]' : 'text-blush'
                }`}
              >
                Why It Matters
              </span>
              <p className={`text-xs leading-relaxed ${isDay ? 'text-[#4A0F24]' : 'text-text-main/90'}`}>
                {tech.whyItMatters}
              </p>
            </div>

            <div>
              <span
                className={`block font-mono text-[9px] font-semibold uppercase tracking-[0.15em] mb-0.5 ${
                  isDay ? 'text-[#8F2D49]' : 'text-blush'
                }`}
              >
                How It Works
              </span>
              <p className={`text-xs leading-relaxed ${isDay ? 'text-[#4A0F24]' : 'text-text-main/90'}`}>
                {tech.howItWorks}
              </p>
            </div>

            <div
              className={`p-2.5 rounded-lg border ${
                isDay
                  ? 'border-[#125E10]/25 bg-[#125E10]/5'
                  : 'border-kelly/30 bg-kelly/5'
              }`}
            >
              <span
                className={`block font-mono text-[9px] font-semibold uppercase tracking-[0.15em] mb-0.5 ${
                  isDay ? 'text-[#125E10]' : 'text-kelly'
                }`}
              >
                Real-World Business Application
              </span>
              <p className={`text-xs leading-relaxed ${isDay ? 'text-[#4A0F24]' : 'text-white/95'}`}>
                {tech.businessApplication}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {tech.stack.map((tool) => (
              <span
                key={tool}
                className={`px-2 py-0.5 rounded-full border font-mono text-[9.5px] font-medium tracking-wider uppercase ${
                  isDay
                    ? 'border-[#4A0F24]/20 bg-[#FFEAEE] text-[#4A0F24]'
                    : 'border-blush/30 bg-[#1D0008]/80 text-blush-light'
                }`}
              >
                {tool}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 1-Click Real-World Project Launch Strip (always visible on every skill card) */}
      {project && (
        <div
          className={`px-3.5 sm:px-4 py-2.5 border-t flex items-center justify-between gap-2.5 ${
            isDay
              ? 'border-[#4A0F24]/15 bg-[#FFF6F8]/85'
              : 'border-white/10 bg-[#130004]/60'
          }`}
        >
          <div className="min-w-0">
            <div
              className={`font-mono text-[8.5px] font-semibold uppercase tracking-[0.14em] truncate ${
                isDay ? 'text-[#8F2D49]' : 'text-rose'
              }`}
            >
              Project · {project.kpis[0]?.label}: {project.kpis[0]?.value}
            </div>
            <div
              className={`text-xs font-display font-semibold truncate ${
                isDay ? 'text-[#4A0F24]' : 'text-blush-light'
              }`}
            >
              {project.title}
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenProject?.(tech.id);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 border font-mono text-[9.5px] font-bold uppercase tracking-[0.12em] shrink-0 transition-colors ${
              isDay
                ? 'border-[#4A0F24]/30 bg-white hover:bg-[#4A0F24] hover:text-[#FFF1F4] text-[#4A0F24]'
                : 'border-kelly/45 bg-kelly/10 hover:bg-kelly hover:text-[#4A0F24] text-kelly'
            }`}
          >
            <Play className="w-2.5 h-2.5" />
            <span>Open</span>
          </button>
        </div>
      )}
    </IridiumCard>
  );
};

// Visual Real-World Project Gallery Card (with bespoke SVG/UI thumbnail preview)
const ProjectGalleryCard = ({ tech, project, onOpenProject, isDay }) => {
  const cat = TECH_CATEGORY_MAP[tech.category] || TECH_CATEGORIES[0];
  return (
    <IridiumCard className="p-3.5 flex flex-col gap-2.5 h-full" glowColor={cat.glow}>
      <button
        type="button"
        onClick={() => onOpenProject?.(tech.id)}
        className="w-full text-left flex flex-col gap-2.5 flex-1 focus:outline-none group"
      >
        <ProjectMiniVisual project={project} isDay={isDay} />

        <div className="flex items-start gap-2 min-w-0">
          <TechLogoBadge logoKey={tech.logoKey} accent={cat.accent} isDay={isDay} size="sm" />
          <div className="min-w-0">
            <div
              className={`font-mono text-[9px] font-semibold uppercase tracking-[0.13em] truncate ${
                isDay ? 'text-[#8F2D49]' : 'text-rose'
              }`}
            >
              {cat.shortLabel} · {tech.name}
            </div>
            <h3
              className={`text-sm font-display font-semibold leading-snug group-hover:underline decoration-blush/50 underline-offset-2 ${
                isDay ? 'text-[#4A0F24]' : 'text-white'
              }`}
            >
              {project.title}
            </h3>
          </div>
        </div>

        <p className={`text-xs leading-relaxed line-clamp-2 ${isDay ? 'text-[#592333]' : 'text-text-main/80'}`}>
          {project.subtitle}
        </p>

        <div className="mt-auto pt-2 border-t border-white/10 flex items-center justify-between gap-2 w-full">
          <span
            className={`font-mono text-[9.5px] font-semibold tabular-nums truncate ${
              isDay ? 'text-[#125E10]' : 'text-kelly'
            }`}
          >
            {project.kpis[0]?.label}: {project.kpis[0]?.value}
          </span>
          <span
            className={`inline-flex items-center gap-1 font-mono text-[9.5px] font-bold uppercase tracking-[0.12em] shrink-0 ${
              isDay ? 'text-[#4A0F24]' : 'text-blush-light'
            }`}
          >
            Launch <ArrowUpRight className="w-3 h-3" />
          </span>
        </div>
      </button>
    </IridiumCard>
  );
};

// Expandable Practical Business Application Card
const ApplicationCard = ({ app, isExpanded, onToggle, isDay }) => (
  <IridiumCard className="transition-all duration-200" glowColor="rgba(234, 137, 162, 0.28)">
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={isExpanded}
      className="w-full text-left p-3.5 sm:p-4 focus:outline-none"
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <TechLogoBadge logoKey={app.iconKey} accent="#EA89A2" isDay={isDay} size="md" />
          <div className="min-w-0">
            <span
              className={`block font-mono text-[9px] font-semibold uppercase tracking-[0.15em] mb-0.5 ${
                isDay ? 'text-[#8F2D49]' : 'text-rose'
              }`}
            >
              {app.domain}
            </span>
            <h3
              className={`text-sm font-display font-semibold leading-snug ${
                isDay ? 'text-[#4A0F24]' : 'text-white'
              }`}
            >
              {app.title}
            </h3>
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
            isExpanded ? 'rotate-180' : ''
          } ${isDay ? 'text-[#6E3B49]' : 'text-blush/80'}`}
        />
      </div>

      <p
        className={`mt-2 text-xs leading-relaxed ${
          isDay ? 'text-[#592333]' : 'text-text-main/85'
        }`}
      >
        {app.impact}
      </p>
    </button>

    {isExpanded && (
      <div
        className={`px-3.5 sm:px-4 pb-4 pt-3 border-t space-y-2.5 ${
          isDay ? 'border-[#4A0F24]/15 bg-white/50' : 'border-white/10 bg-[#130004]/45'
        }`}
      >
        <div>
          <span
            className={`block font-mono text-[9px] font-semibold uppercase tracking-[0.15em] mb-0.5 ${
              isDay ? 'text-[#8F2D49]' : 'text-rose'
            }`}
          >
            Business Problem
          </span>
          <p className={`text-xs leading-relaxed ${isDay ? 'text-[#4A0F24]' : 'text-text-main/90'}`}>
            {app.challenge}
          </p>
        </div>

        <div>
          <span
            className={`block font-mono text-[9px] font-semibold uppercase tracking-[0.15em] mb-0.5 ${
              isDay ? 'text-[#125E10]' : 'text-kelly'
            }`}
          >
            Technical Architecture
          </span>
          <p className={`text-xs leading-relaxed ${isDay ? 'text-[#4A0F24]' : 'text-text-main/90'}`}>
            {app.solution}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {app.technologies.map((t) => (
            <span
              key={t}
              className={`px-2 py-0.5 rounded-full border font-mono text-[9.5px] font-semibold tracking-wider uppercase ${
                isDay
                  ? 'border-[#4A0F24]/20 bg-[#FFEAEE] text-[#4A0F24]'
                  : 'border-rose/40 bg-[#1D0008]/80 text-blush-light'
              }`}
            >
              {t}
            </span>
          ))}
        </div>
      </div>
    )}
  </IridiumCard>
);

export const AdvancedTechSection = ({ onModalToggle, themeMode = 'night' }) => {
  const isDay = themeMode === 'day';

  // Inline Orbital Station State
  const [stationTab, setStationTab] = useState('technologies'); // 'technologies' | 'applications' | 'roadmap'
  const [selectedCat, setSelectedCat] = useState('ai');
  const [expandedTechId, setExpandedTechId] = useState('gen-ai-llms');
  const [expandedAppId, setExpandedAppId] = useState('app-inventory-forecasting');
  const [selectedPhaseId, setSelectedPhaseId] = useState('phase-1');

  // Full Explorer Modal State + Live Project Workbench State
  const [explorerOpen, setExplorerOpen] = useState(false);
  const [activeProjectTechId, setActiveProjectTechId] = useState(null);
  const [modalTab, setModalTab] = useState('technologies');
  const [modalCat, setModalCat] = useState('all');
  const [modalStatus, setModalStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [modalExpandedIds, setModalExpandedIds] = useState(() => new Set(['gen-ai-llms']));
  const [modalExpandedApps, setModalExpandedApps] = useState(
    () => new Set(['app-inventory-forecasting'])
  );

  const anyModalOpen = explorerOpen || Boolean(activeProjectTechId);

  // Sync modal state with App (pauses cursor companion & background scroll)
  useEffect(() => {
    onModalToggle?.(anyModalOpen);
  }, [anyModalOpen, onModalToggle]);

  useEffect(() => {
    if (!anyModalOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape' && !activeProjectTechId) setExplorerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [anyModalOpen, activeProjectTechId]);

  const activeCategoryMeta = useMemo(
    () => TECH_CATEGORY_MAP[selectedCat] || TECH_CATEGORIES[0],
    [selectedCat]
  );

  const inlineTechs = useMemo(
    () => ADVANCED_TECHNOLOGIES.filter((t) => t.category === selectedCat),
    [selectedCat]
  );

  const activePhase = useMemo(
    () => ROADMAP_PHASES.find((p) => p.id === selectedPhaseId) || ROADMAP_PHASES[0],
    [selectedPhaseId]
  );

  const countsByCategory = useMemo(() => {
    const counts = { all: ADVANCED_TECHNOLOGIES.length };
    for (const c of TECH_CATEGORIES) {
      counts[c.id] = ADVANCED_TECHNOLOGIES.filter((t) => t.category === c.id).length;
    }
    return counts;
  }, []);

  const filteredModalTechs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ADVANCED_TECHNOLOGIES.filter((t) => {
      if (modalCat !== 'all' && t.category !== modalCat) return false;
      if (modalStatus !== 'all' && t.status !== modalStatus) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.businessApplication.toLowerCase().includes(q) ||
        t.stack.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [modalCat, modalStatus, searchQuery]);

  const toggleModalTech = (id) => {
    setModalExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleModalApp = (id) => {
    setModalExpandedApps((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openFullExplorer = (tab = stationTab) => {
    setModalTab(tab);
    if (tab === 'technologies' || tab === 'projects') setModalCat(selectedCat);
    setExplorerOpen(true);
  };

  return (
    <>
      <div className="my-auto w-full max-w-[548px] pt-2">
        {/* Station Identity Header */}
        <p
          className={`font-mono text-[10px] tracking-[0.22em] uppercase mb-1.5 ${
            isDay ? 'text-[#6E1835] font-semibold' : 'text-blush'
          }`}
        >
          06 · URANUS · DIGITAL TRANSFORMATION ARSENAL
        </p>
        <p
          className={`font-mono text-[11px] tracking-[0.15em] uppercase mb-2.5 ${
            isDay ? 'text-[#4A0F24] font-semibold' : 'text-rose'
          }`}
        >
          FUTURE-READY TECHNOLOGY &amp; DIGITAL TRANSFORMATION
        </p>

        <div className="flex flex-wrap items-end justify-between gap-2.5 mb-3">
          <h2
            className={`text-[clamp(24px,3.2vw,42px)] font-display font-extralight leading-[1.06] tracking-[-0.03em] ${
              isDay ? 'text-[#4A0F24]' : 'text-white'
            }`}
          >
            Advanced Technology &amp;{' '}
            <span className="text-blush-gradient font-semibold">Future-Ready Skills.</span>
          </h2>
        </div>

        {/* Mode Switcher + Full Explorer Trigger */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {VIEW_TABS.map((tab) => {
              const Icon = tab.icon;
              const isSel = stationTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStationTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border font-mono text-[10px] font-semibold uppercase tracking-[0.13em] transition-all ${
                    isSel
                      ? isDay
                        ? 'border-[#4A0F24] bg-[#4A0F24] text-[#FFF1F4]'
                        : 'border-blush bg-blush text-[#130004] shadow-[0_0_16px_rgba(246,203,212,0.3)]'
                      : isDay
                        ? 'border-[#4A0F24]/20 bg-white/80 text-[#4A0F24] hover:border-[#4A0F24]/50'
                        : 'border-white/15 bg-[#1D0008]/80 text-text-main hover:border-blush/50'
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span>{tab.label}</span>
                  <span className="opacity-75 tabular-nums">({tab.count})</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => openFullExplorer(stationTab)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 border font-mono text-[10px] font-bold uppercase tracking-[0.15em] transition-colors ${
              isDay
                ? 'border-[#4A0F24]/35 bg-[#FFEAEE] hover:bg-[#4A0F24] hover:text-[#FFF1F4] text-[#4A0F24]'
                : 'border-blush/45 bg-blush/10 hover:bg-blush hover:text-[#130004] text-blush-light'
            }`}
          >
            Full Matrix <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* ================================================================
            INLINE VIEW 1: 6 ADVANCED TECHNOLOGY CATEGORIES + EXPANDABLE CARDS
           ================================================================ */}
        {stationTab === 'technologies' && (
          <div>
            {/* 6-Category Filter Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 mb-3">
              {TECH_CATEGORIES.map((cat) => {
                const isSel = selectedCat === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCat(cat.id);
                      const first = ADVANCED_TECHNOLOGIES.find((t) => t.category === cat.id);
                      if (first) setExpandedTechId(first.id);
                    }}
                    className={`flex items-center justify-between gap-1.5 px-2.5 py-2 border font-mono text-[9.5px] font-semibold uppercase tracking-[0.11em] transition-all text-left ${
                      isSel
                        ? isDay
                          ? 'border-[#4A0F24] bg-[#4A0F24] text-[#FFF1F4]'
                          : 'border-blush bg-[#4A0F24]/95 text-blush-light shadow-[0_0_14px_rgba(246,203,212,0.22)]'
                        : isDay
                          ? 'border-[#4A0F24]/20 bg-white/80 text-[#4A0F24] hover:border-[#4A0F24]/50'
                          : 'border-white/15 bg-[#1D0008]/75 text-text-main/90 hover:border-blush/40'
                    }`}
                  >
                    <span className="truncate">{cat.shortLabel}</span>
                    <span className="opacity-70 tabular-nums shrink-0">
                      {countsByCategory[cat.id]}
                    </span>
                  </button>
                );
              })}
            </div>

            <p
              className={`text-xs mb-2.5 leading-relaxed ${
                isDay ? 'text-[#592333]' : 'text-text-muted'
              }`}
            >
              {activeCategoryMeta.tagline}
            </p>

            {/* Scrollable Compact Stack of Expandable Tech Cards */}
            <div className="space-y-2 max-h-[290px] max-md:max-h-[42dvh] sm:max-h-[320px] overflow-y-auto pr-1">
              {inlineTechs.map((tech) => (
                <TechnologyCard
                  key={tech.id}
                  tech={tech}
                  isExpanded={expandedTechId === tech.id}
                  onToggle={() =>
                    setExpandedTechId((prev) => (prev === tech.id ? null : tech.id))
                  }
                  onOpenProject={setActiveProjectTechId}
                  isDay={isDay}
                />
              ))}
            </div>
          </div>
        )}

        {/* ================================================================
            INLINE VIEW 1.5: 48 INTERACTIVE REAL-WORLD SKILL PROJECTS
           ================================================================ */}
        {stationTab === 'projects' && (
          <div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 mb-3">
              {TECH_CATEGORIES.map((cat) => {
                const isSel = selectedCat === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCat(cat.id)}
                    className={`flex items-center justify-between gap-1.5 px-2.5 py-2 border font-mono text-[9.5px] font-semibold uppercase tracking-[0.11em] transition-all text-left ${
                      isSel
                        ? isDay
                          ? 'border-[#4A0F24] bg-[#4A0F24] text-[#FFF1F4]'
                          : 'border-blush bg-[#4A0F24]/95 text-blush-light shadow-[0_0_14px_rgba(246,203,212,0.22)]'
                        : isDay
                          ? 'border-[#4A0F24]/20 bg-white/80 text-[#4A0F24] hover:border-[#4A0F24]/50'
                          : 'border-white/15 bg-[#1D0008]/75 text-text-main/90 hover:border-blush/40'
                    }`}
                  >
                    <span className="truncate">{cat.shortLabel}</span>
                    <span className="opacity-70 tabular-nums shrink-0">
                      {countsByCategory[cat.id]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5 max-h-[300px] sm:max-h-[330px] overflow-y-auto pr-1">
              {inlineTechs.map((tech) => {
                const proj = TECH_PROJECTS_BY_ID[tech.id];
                if (!proj) return null;
                return (
                  <ProjectGalleryCard
                    key={tech.id}
                    tech={tech}
                    project={proj}
                    onOpenProject={setActiveProjectTechId}
                    isDay={isDay}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================
            INLINE VIEW 2: 10 REAL-WORLD PRACTICAL BUSINESS APPLICATIONS
           ================================================================ */}
        {stationTab === 'applications' && (
          <div>
            <p
              className={`text-xs mb-2.5 leading-relaxed ${
                isDay ? 'text-[#592333]' : 'text-text-muted'
              }`}
            >
              How AI, intelligent automation, data engineering, cloud, and IoT combine to solve concrete operational challenges.
            </p>
            <div className="space-y-2 max-h-[310px] sm:max-h-[350px] overflow-y-auto pr-1">
              {PRACTICAL_APPLICATIONS.map((app) => (
                <ApplicationCard
                  key={app.id}
                  app={app}
                  isExpanded={expandedAppId === app.id}
                  onToggle={() =>
                    setExpandedAppId((prev) => (prev === app.id ? null : app.id))
                  }
                  isDay={isDay}
                />
              ))}
            </div>
          </div>
        )}

        {/* ================================================================
            INLINE VIEW 3: INTERACTIVE FUTURE SKILLS ROADMAP
           ================================================================ */}
        {stationTab === 'roadmap' && (
          <div>
            {/* 4 Interactive Phase Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-3">
              {ROADMAP_PHASES.map((phase) => {
                const isSel = selectedPhaseId === phase.id;
                return (
                  <button
                    key={phase.id}
                    type="button"
                    onClick={() => setSelectedPhaseId(phase.id)}
                    className={`px-2.5 py-2 border font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-left transition-all ${
                      isSel
                        ? isDay
                          ? 'border-[#4A0F24] bg-[#4A0F24] text-[#FFF1F4]'
                          : 'border-blush bg-blush text-[#130004]'
                        : isDay
                          ? 'border-[#4A0F24]/20 bg-white/80 text-[#4A0F24] hover:border-[#4A0F24]/50'
                          : 'border-white/15 bg-[#1D0008]/75 text-text-main hover:border-blush/45'
                    }`}
                  >
                    <span className="block opacity-75 text-[8.5px]">PHASE {phase.phaseNumber}</span>
                    <span className="block truncate">{phase.tier}</span>
                  </button>
                );
              })}
            </div>

            <IridiumCard className="p-4 space-y-3 max-h-[310px] sm:max-h-[340px] overflow-y-auto">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`font-mono text-[10px] font-semibold uppercase tracking-[0.16em] ${
                    isDay ? 'text-[#8F2D49]' : 'text-rose'
                  }`}
                >
                  PHASE {activePhase.phaseNumber} · {activePhase.horizon}
                </span>
                <LearningStatusPill statusKey={activePhase.statusKey} isDay={isDay} />
              </div>

              <div>
                <h3
                  className={`text-base font-display font-semibold leading-snug mb-1 ${
                    isDay ? 'text-[#4A0F24]' : 'text-white'
                  }`}
                >
                  {activePhase.focusTitle}
                </h3>
                <p className={`text-xs leading-relaxed ${isDay ? 'text-[#592333]' : 'text-text-main/85'}`}>
                  {activePhase.rationale}
                </p>
              </div>

              <div>
                <span
                  className={`block font-mono text-[9.5px] font-semibold uppercase tracking-[0.15em] mb-1.5 ${
                    isDay ? 'text-[#6E1835]' : 'text-blush'
                  }`}
                >
                  Priority Skills
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {activePhase.highPrioritySkills.map((sk) => (
                    <div
                      key={sk}
                      className={`px-2.5 py-1.5 border text-[11px] font-medium ${
                        isDay
                          ? 'border-[#4A0F24]/15 bg-white/75 text-[#4A0F24]'
                          : 'border-white/12 bg-[#1D0008]/70 text-text-main/95'
                      }`}
                    >
                      {sk}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <span
                  className={`block font-mono text-[9.5px] font-semibold uppercase tracking-[0.15em] mb-1.5 ${
                    isDay ? 'text-[#125E10]' : 'text-kelly'
                  }`}
                >
                  Practical Learning Projects
                </span>
                <div className="space-y-1.5">
                  {activePhase.practicalProjects.map((proj) => (
                    <div
                      key={proj.name}
                      className={`p-2.5 rounded-lg border ${
                        isDay
                          ? 'border-[#4A0F24]/15 bg-[#FFF6F8]'
                          : 'border-blush/20 bg-[#130004]/60'
                      }`}
                    >
                      <div
                        className={`text-xs font-semibold mb-0.5 ${
                          isDay ? 'text-[#4A0F24]' : 'text-white'
                        }`}
                      >
                        {proj.name}
                      </div>
                      <p className={`text-[11px] leading-relaxed ${isDay ? 'text-[#592333]' : 'text-text-muted'}`}>
                        {proj.outcome}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <span
                  className={`block font-mono text-[9.5px] font-semibold uppercase tracking-[0.15em] mb-1.5 ${
                    isDay ? 'text-[#6E1835]' : 'text-blush'
                  }`}
                >
                  Recommended Tech Stack
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {activePhase.recommendedStack.map((tool) => (
                    <span
                      key={tool}
                      className={`px-2.5 py-0.5 rounded-full border font-mono text-[9.5px] font-semibold uppercase tracking-wider ${
                        isDay
                          ? 'border-[#4A0F24]/20 bg-[#FFEAEE] text-[#4A0F24]'
                          : 'border-blush/35 bg-[#1D0008]/80 text-blush-light'
                      }`}
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
            </IridiumCard>
          </div>
        )}
      </div>

      {/* ====================================================================
          FULL-SCREEN INTERACTIVE TECHNOLOGY & ROADMAP EXPLORER MODAL
         ==================================================================== */}
      {explorerOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Advanced Technology and Future-Ready Skills Explorer"
            className={`fixed inset-0 z-[70] flex items-center justify-center p-3 max-md:p-2 sm:p-6 lg:p-8 backdrop-blur-xl ${
              isDay ? 'bg-[#FFF6F8]/88' : 'bg-[#0C0002]/92'
            }`}
            onClick={(e) => {
              if (e.target === e.currentTarget) setExplorerOpen(false);
            }}
          >
            <div
              className={`relative w-full max-w-7xl max-h-[90vh] max-md:max-h-[92dvh] flex flex-col rounded-2xl border overflow-hidden ${
                isDay
                  ? 'border-[#4A0F24]/25 bg-gradient-to-b from-[#FFF6F8] via-[#FFF1F4] to-[#FFEAEE] shadow-[0_28px_80px_rgba(74,15,36,0.18)]'
                  : 'border-blush/35 bg-[#1D0008] bg-gradient-to-b from-[#4A0F24] via-[#300012] to-[#130004] shadow-[0_28px_90px_rgba(0,0,0,0.95)]'
              }`}
            >
              {/* Top Accent Bar */}
              <div
                className={`h-[2px] w-full shrink-0 ${
                  isDay
                    ? 'bg-gradient-to-r from-[#4A0F24] via-[#8F2D49] to-[#F6CBD4]'
                    : 'bg-gradient-to-r from-[#4A0F24] via-rose to-blush'
                }`}
              />

              {/* Modal Header */}
              <div
                className={`px-5 sm:px-7 py-4 border-b flex flex-wrap items-center justify-between gap-4 shrink-0 ${
                  isDay ? 'border-[#4A0F24]/15' : 'border-white/10'
                }`}
              >
                <div>
                  <div
                    className={`flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] uppercase mb-1 ${
                      isDay ? 'text-[#8F2D49]' : 'text-rose'
                    }`}
                  >
                    <Sparkles className={`w-3.5 h-3.5 ${isDay ? 'text-[#125E10]' : 'text-kelly'}`} />
                    <span>FUTURE-READY TECHNOLOGY &amp; DIGITAL TRANSFORMATION</span>
                  </div>
                  <h2
                    className={`font-display text-xl sm:text-2xl font-light tracking-[-0.02em] ${
                      isDay ? 'text-[#4A0F24]' : 'text-white'
                    }`}
                  >
                    Advanced Technology &amp;{' '}
                    <span
                      className={
                        isDay
                          ? 'bg-gradient-to-r from-[#4A0F24] via-[#7A1F3D] to-[#B53D60] bg-clip-text text-transparent font-semibold'
                          : 'text-blush-gradient font-semibold'
                      }
                    >
                      Future-Ready Skills.
                    </span>
                  </h2>
                </div>

                <div className="flex flex-wrap max-md:flex-nowrap max-md:overflow-x-auto max-md:w-full max-md:pb-1 mobile-no-scrollbar items-center gap-2">
                  {VIEW_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const isSel = modalTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setModalTab(tab.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 border font-mono text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors ${
                          isSel
                            ? isDay
                              ? 'border-[#4A0F24] bg-[#4A0F24] text-[#FFF1F4]'
                              : 'border-blush bg-blush text-[#130004]'
                            : isDay
                              ? 'border-[#4A0F24]/25 bg-white/80 text-[#4A0F24] hover:border-[#4A0F24]'
                              : 'border-white/20 bg-white/5 text-white hover:border-blush'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{tab.label}</span>
                        <span className="opacity-75 tabular-nums">({tab.count})</span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => setExplorerOpen(false)}
                    aria-label="Close Advanced Technology Explorer"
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

              {/* Filter & Search Bar (Technologies & Projects Tabs) */}
              {(modalTab === 'technologies' || modalTab === 'projects') && (
                <div
                  className={`px-5 sm:px-7 py-3 border-b flex flex-col gap-2.5 shrink-0 ${
                    isDay ? 'border-[#4A0F24]/15 bg-white/55' : 'border-white/10 bg-[#1D0008]/65'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setModalCat('all')}
                        className={`px-2.5 py-1.5 border font-mono text-[10px] font-semibold uppercase tracking-[0.12em] transition-all ${
                          modalCat === 'all'
                            ? isDay
                              ? 'border-[#4A0F24] bg-[#4A0F24] text-[#FFF1F4]'
                              : 'border-blush bg-blush text-[#130004]'
                            : isDay
                              ? 'border-[#4A0F24]/20 bg-white/85 text-[#4A0F24]'
                              : 'border-white/15 bg-[#1D0008]/85 text-text-main'
                        }`}
                      >
                        All ({countsByCategory.all})
                      </button>
                      {TECH_CATEGORIES.map((cat) => {
                        const isSel = modalCat === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setModalCat(cat.id)}
                            className={`px-2.5 py-1.5 border font-mono text-[10px] font-semibold uppercase tracking-[0.12em] transition-all ${
                              isSel
                                ? isDay
                                  ? 'border-[#4A0F24] bg-[#4A0F24] text-[#FFF1F4]'
                                  : 'border-blush bg-blush text-[#130004]'
                                : isDay
                                  ? 'border-[#4A0F24]/20 bg-white/85 text-[#4A0F24] hover:border-[#4A0F24]/50'
                                  : 'border-white/15 bg-[#1D0008]/85 text-text-main hover:border-blush/50'
                            }`}
                          >
                            {cat.shortLabel} ({countsByCategory[cat.id]})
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
                        placeholder="Search RAG, n8n, AWS, RFID..."
                        className={`w-full pl-8 pr-3 py-1.5 border rounded text-xs max-md:text-base font-mono outline-none transition-colors ${
                          isDay
                            ? 'bg-white border-[#4A0F24]/25 focus:border-[#4A0F24] text-[#4A0F24] placeholder:text-[#6E3B49]/70'
                            : 'bg-[#1D0008] border-white/15 focus:border-blush text-white placeholder:text-text-muted/60'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Learning Status Filter Chips */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`font-mono text-[9.5px] uppercase tracking-[0.14em] mr-1 ${
                        isDay ? 'text-[#6E3B49]' : 'text-text-muted'
                      }`}
                    >
                      Learning Status:
                    </span>
                    {['all', 'active', 'building', 'next', 'horizon'].map((st) => {
                      const isSel = modalStatus === st;
                      const label =
                        st === 'all' ? 'All Stages' : LEARNING_STATUS_META[st].label;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setModalStatus(st)}
                          className={`px-2 py-0.5 rounded-full border font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                            isSel
                              ? isDay
                                ? 'border-[#4A0F24] bg-[#4A0F24] text-white'
                                : 'border-blush bg-blush/20 text-blush-light'
                              : isDay
                                ? 'border-[#4A0F24]/20 bg-white/70 text-[#592333]'
                                : 'border-white/15 bg-transparent text-text-muted hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Scrollable Main Explorer Canvas */}
              <div className="p-5 sm:p-7 overflow-y-auto flex-1">
                {modalTab === 'technologies' && (
                  <>
                    {filteredModalTechs.length === 0 ? (
                      <div
                        className={`py-16 text-center font-mono text-xs uppercase tracking-[0.16em] ${
                          isDay ? 'text-[#6E3B49]' : 'text-text-muted'
                        }`}
                      >
                        No technologies match your current filter.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 items-start">
                        {filteredModalTechs.map((tech) => (
                          <TechnologyCard
                            key={tech.id}
                            tech={tech}
                            isExpanded={modalExpandedIds.has(tech.id)}
                            onToggle={() => toggleModalTech(tech.id)}
                            onOpenProject={setActiveProjectTechId}
                            isDay={isDay}
                          />
                        ))}
                      </div>
                    )}
                  </>
                )}

                {modalTab === 'projects' && (
                  <>
                    {filteredModalTechs.length === 0 ? (
                      <div
                        className={`py-16 text-center font-mono text-xs uppercase tracking-[0.16em] ${
                          isDay ? 'text-[#6E3B49]' : 'text-text-muted'
                        }`}
                      >
                        No projects match your current filter.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 items-stretch">
                        {filteredModalTechs.map((tech) => {
                          const proj = TECH_PROJECTS_BY_ID[tech.id];
                          if (!proj) return null;
                          return (
                            <ProjectGalleryCard
                              key={tech.id}
                              tech={tech}
                              project={proj}
                              onOpenProject={setActiveProjectTechId}
                              isDay={isDay}
                            />
                          );
                        })}
                      </div>
                    )}
                  </>
                )}

                {modalTab === 'applications' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-start">
                    {PRACTICAL_APPLICATIONS.map((app) => (
                      <ApplicationCard
                        key={app.id}
                        app={app}
                        isExpanded={modalExpandedApps.has(app.id)}
                        onToggle={() => toggleModalApp(app.id)}
                        isDay={isDay}
                      />
                    ))}
                  </div>
                )}

                {modalTab === 'roadmap' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {ROADMAP_PHASES.map((phase) => (
                      <IridiumCard key={phase.id} className="p-5 flex flex-col justify-between gap-4">
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] ${
                                isDay ? 'text-[#8F2D49]' : 'text-rose'
                              }`}
                            >
                              <Target className="w-3.5 h-3.5" />
                              PHASE {phase.phaseNumber} · {phase.horizon}
                            </span>
                            <LearningStatusPill statusKey={phase.statusKey} isDay={isDay} />
                          </div>

                          <div>
                            <h3
                              className={`text-lg font-display font-semibold leading-snug mb-1 ${
                                isDay ? 'text-[#4A0F24]' : 'text-white'
                              }`}
                            >
                              {phase.focusTitle}
                            </h3>
                            <p
                              className={`text-xs leading-relaxed ${
                                isDay ? 'text-[#592333]' : 'text-text-main/85'
                              }`}
                            >
                              {phase.rationale}
                            </p>
                          </div>

                          <div>
                            <span
                              className={`block font-mono text-[9.5px] font-semibold uppercase tracking-[0.15em] mb-1.5 ${
                                isDay ? 'text-[#6E1835]' : 'text-blush'
                              }`}
                            >
                              Priority Capabilities
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              {phase.highPrioritySkills.map((sk) => (
                                <div
                                  key={sk}
                                  className={`px-2.5 py-1.5 border text-xs ${
                                    isDay
                                      ? 'border-[#4A0F24]/15 bg-white/80 text-[#4A0F24]'
                                      : 'border-white/12 bg-[#1D0008]/75 text-text-main/95'
                                  }`}
                                >
                                  {sk}
                                </div>
                              ))}
                            </div>
                          </div>

                          <div>
                            <span
                              className={`block font-mono text-[9.5px] font-semibold uppercase tracking-[0.15em] mb-1.5 ${
                                isDay ? 'text-[#125E10]' : 'text-kelly'
                              }`}
                            >
                              Practical Capstone Projects
                            </span>
                            <div className="space-y-2">
                              {phase.practicalProjects.map((proj) => (
                                <div
                                  key={proj.name}
                                  className={`p-3 rounded-lg border ${
                                    isDay
                                      ? 'border-[#4A0F24]/15 bg-[#FFF6F8]'
                                      : 'border-blush/20 bg-[#130004]/60'
                                  }`}
                                >
                                  <div
                                    className={`text-xs font-semibold mb-0.5 ${
                                      isDay ? 'text-[#4A0F24]' : 'text-white'
                                    }`}
                                  >
                                    {proj.name}
                                  </div>
                                  <p
                                    className={`text-[11px] leading-relaxed ${
                                      isDay ? 'text-[#592333]' : 'text-text-muted'
                                    }`}
                                  >
                                    {proj.outcome}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div
                          className={`pt-3 border-t ${
                            isDay ? 'border-[#4A0F24]/15' : 'border-white/10'
                          }`}
                        >
                          <span
                            className={`block font-mono text-[9px] font-semibold uppercase tracking-[0.15em] mb-1.5 ${
                              isDay ? 'text-[#6E3B49]' : 'text-text-muted'
                            }`}
                          >
                            Recommended Production Stack
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {phase.recommendedStack.map((tool) => (
                              <span
                                key={tool}
                                className={`px-2.5 py-0.5 rounded-full border font-mono text-[9.5px] font-semibold uppercase tracking-wider ${
                                  isDay
                                    ? 'border-[#4A0F24]/20 bg-[#FFEAEE] text-[#4A0F24]'
                                    : 'border-blush/35 bg-[#1D0008]/80 text-blush-light'
                                }`}
                              >
                                {tool}
                              </span>
                            ))}
                          </div>
                        </div>
                      </IridiumCard>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* LIVE INTERACTIVE PROJECT WORKBENCH MODAL (z-[80] — sits above Full Matrix) */}
      <TechProjectModal
        key={activeProjectTechId || 'closed'}
        techId={activeProjectTechId}
        onSelectTechId={setActiveProjectTechId}
        onClose={() => setActiveProjectTechId(null)}
        themeMode={themeMode}
      />
    </>
  );
};
