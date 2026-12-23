import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Code2,
  Copy,
  Layers,
  Sparkles,
  X,
} from 'lucide-react';
import { TechLogoBadge } from './TechLogoBadge';
import { ProjectInteractiveStudio } from './TechProjectVisuals';
import {
  ADVANCED_TECHNOLOGIES,
  LEARNING_STATUS_META,
  TECH_CATEGORIES,
  TECH_CATEGORY_MAP,
} from '../data/advancedTechData';
import { TECH_PROJECTS_BY_ID } from '../data/techProjectsData';

export const TechProjectModal = ({
  techId,
  onSelectTechId,
  onClose,
  themeMode = 'night',
}) => {
  const isDay = themeMode === 'day';
  const [briefTab, setBriefTab] = useState('overview'); // 'overview' | 'blueprint'
  const [copied, setCopied] = useState(false);

  const tech = ADVANCED_TECHNOLOGIES.find((t) => t.id === techId);
  const project = tech ? TECH_PROJECTS_BY_ID[tech.id] : null;
  const cat = tech ? TECH_CATEGORY_MAP[tech.category] || TECH_CATEGORIES[0] : TECH_CATEGORIES[0];
  const statusMeta = tech
    ? LEARNING_STATUS_META[tech.status] || LEARNING_STATUS_META.building
    : LEARNING_STATUS_META.building;

  // Sibling navigation within the same category
  const siblings = tech
    ? ADVANCED_TECHNOLOGIES.filter((t) => t.category === tech.category)
    : [];
  const currentIdx = siblings.findIndex((t) => t.id === techId);
  const prevTech = currentIdx >= 0 ? siblings[(currentIdx - 1 + siblings.length) % siblings.length] : null;
  const nextTech = currentIdx >= 0 ? siblings[(currentIdx + 1) % siblings.length] : null;

  useEffect(() => {
    if (!techId) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [techId, onClose]);

  if (!techId || !tech || !project || typeof document === 'undefined') return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(project.codeSnippet.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable; ignore silently
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${project.title} — Real-World Project Workbench`}
      className={`fixed inset-0 z-[80] flex items-center justify-center p-3 max-md:p-2 sm:p-5 lg:p-8 backdrop-blur-xl ${
        isDay ? 'bg-[#FFF6F8]/88' : 'bg-[#090002]/92'
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className={`relative w-full max-w-6xl max-h-[92vh] max-md:max-h-[92dvh] flex flex-col rounded-2xl border overflow-hidden ${
          isDay
            ? 'border-[#4A0F24]/25 bg-gradient-to-b from-[#FFF6F8] via-[#FFF1F4] to-[#FFEAEE] shadow-[0_28px_80px_rgba(74,15,36,0.22)]'
            : 'border-blush/40 bg-[#1D0008] bg-gradient-to-b from-[#4A0F24] via-[#2A0010] to-[#130004] shadow-[0_28px_96px_rgba(0,0,0,0.96)]'
        }`}
      >
        {/* Top Accent Strip */}
        <div
          className={`h-[2px] w-full shrink-0 ${
            isDay
              ? 'bg-gradient-to-r from-[#4A0F24] via-[#8F2D49] to-[#F6CBD4]'
              : 'bg-gradient-to-r from-[#4A0F24] via-rose to-blush'
          }`}
        />

        {/* Modal Header */}
        <div
          className={`px-5 sm:px-7 py-4 border-b flex flex-wrap items-start justify-between gap-4 shrink-0 ${
            isDay ? 'border-[#4A0F24]/15' : 'border-white/10'
          }`}
        >
          <div className="flex items-start gap-3 min-w-0 max-w-3xl">
            <TechLogoBadge logoKey={tech.logoKey} accent={cat.accent} isDay={isDay} size="md" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.15em] mb-1">
                <span className={isDay ? 'text-[#8F2D49] font-semibold' : 'text-rose'}>
                  {cat.shortLabel} · {tech.name}
                </span>
                <span className={isDay ? 'text-[#4A0F24]/30' : 'text-white/25'}>·</span>
                <span className={isDay ? 'text-[#6E3B49]' : 'text-text-muted'}>
                  {project.industry}
                </span>
                <span className={isDay ? 'text-[#4A0F24]/30' : 'text-white/25'}>·</span>
                <span
                  className="font-semibold"
                  style={{ color: isDay ? statusMeta.dayColor : statusMeta.nightColor }}
                >
                  {statusMeta.label}
                </span>
              </div>
              <h2
                className={`font-display text-lg sm:text-2xl font-semibold leading-tight tracking-[-0.02em] ${
                  isDay ? 'text-[#4A0F24]' : 'text-white'
                }`}
              >
                {project.title}
              </h2>
              <p className={`text-xs sm:text-sm mt-1 leading-relaxed ${isDay ? 'text-[#592333]' : 'text-text-main/85'}`}>
                {project.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {prevTech && (
              <button
                type="button"
                onClick={() => onSelectTechId?.(prevTech.id)}
                title={`Previous: ${prevTech.name}`}
                className={`p-2 border transition-colors ${
                  isDay
                    ? 'border-[#4A0F24]/20 bg-white/80 text-[#4A0F24] hover:border-[#4A0F24]'
                    : 'border-white/20 bg-white/5 text-white hover:border-blush'
                }`}
                aria-label="Previous skill project"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            {nextTech && (
              <button
                type="button"
                onClick={() => onSelectTechId?.(nextTech.id)}
                title={`Next: ${nextTech.name}`}
                className={`p-2 border transition-colors ${
                  isDay
                    ? 'border-[#4A0F24]/20 bg-white/80 text-[#4A0F24] hover:border-[#4A0F24]'
                    : 'border-white/20 bg-white/5 text-white hover:border-blush'
                }`}
                aria-label="Next skill project"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close project workbench"
              className={`inline-flex items-center gap-1.5 px-3 py-2 border font-mono text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors ${
                isDay
                  ? 'border-[#4A0F24]/25 bg-white/85 text-[#4A0F24] hover:border-[#4A0F24]'
                  : 'border-white/20 bg-white/5 text-white hover:border-blush'
              }`}
            >
              <X className="w-3.5 h-3.5" />
              <span>Close</span>
            </button>
          </div>
        </div>

        {/* Scrollable Project Workbench Body */}
        <div className="p-5 sm:p-7 overflow-y-auto flex-1 space-y-5">
          {/* 3-Column Operational Impact KPI Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {project.kpis.map((kpi) => (
              <div
                key={kpi.label}
                className={`p-3.5 rounded-xl border ${
                  isDay
                    ? 'border-[#4A0F24]/15 bg-white/80'
                    : 'border-blush/25 bg-[#1D0008]/75'
                }`}
              >
                <div
                  className={`font-mono text-[9.5px] uppercase tracking-[0.15em] mb-1 ${
                    isDay ? 'text-[#6E3B49]' : 'text-text-muted'
                  }`}
                >
                  {kpi.label}
                </div>
                <div
                  className={`font-display text-2xl font-bold tabular-nums leading-none ${
                    isDay ? 'text-[#4A0F24]' : 'text-white'
                  }`}
                >
                  {kpi.value}
                </div>
                <div
                  className={`font-mono text-[10px] font-semibold mt-1 ${
                    isDay ? 'text-[#125E10]' : 'text-kelly'
                  }`}
                >
                  {kpi.delta}
                </div>
              </div>
            ))}
          </div>

          {/* Interactive Live Project Studio */}
          <section
            className={`p-4 sm:p-5 rounded-xl border ${
              isDay
                ? 'border-[#4A0F24]/20 bg-white/65'
                : 'border-blush/25 bg-[#1D0008]/55'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3
                className={`inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] ${
                  isDay ? 'text-[#4A0F24]' : 'text-blush-light'
                }`}
              >
                <Sparkles className={`w-3.5 h-3.5 ${isDay ? 'text-[#125E10]' : 'text-kelly'}`} />
                Interactive Simulation Studio
              </h3>
              <span
                className={`font-mono text-[9.5px] uppercase tracking-[0.14em] ${
                  isDay ? 'text-[#6E3B49]' : 'text-text-muted'
                }`}
              >
                Illustrative realistic dataset
              </span>
            </div>
            <ProjectInteractiveStudio project={project} isDay={isDay} />
          </section>

          {/* Visual System Architecture Pipeline */}
          <section className="space-y-2.5">
            <h3
              className={`font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] ${
                isDay ? 'text-[#8F2D49]' : 'text-rose'
              }`}
            >
              System Architecture Pipeline
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {project.architecture.map((stage) => (
                <div
                  key={stage.step}
                  className={`p-3.5 rounded-xl border ${
                    isDay
                      ? 'border-[#4A0F24]/15 bg-white/80'
                      : 'border-white/12 bg-[#130004]/60'
                  }`}
                >
                  <div
                    className={`font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] mb-1 ${
                      isDay ? 'text-[#125E10]' : 'text-kelly'
                    }`}
                  >
                    Stage {stage.step}
                  </div>
                  <div
                    className={`text-sm font-display font-semibold mb-1 ${
                      isDay ? 'text-[#4A0F24]' : 'text-white'
                    }`}
                  >
                    {stage.label}
                  </div>
                  <p className={`text-xs leading-relaxed ${isDay ? 'text-[#592333]' : 'text-text-muted'}`}>
                    {stage.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 2-Tab Technical Brief */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 border-b pb-2.5 border-white/10">
              <button
                type="button"
                onClick={() => setBriefTab('overview')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 border font-mono text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors ${
                  briefTab === 'overview'
                    ? isDay
                      ? 'border-[#4A0F24] bg-[#4A0F24] text-[#FFF1F4]'
                      : 'border-blush bg-blush text-[#130004]'
                    : isDay
                      ? 'border-[#4A0F24]/20 bg-white/75 text-[#4A0F24]'
                      : 'border-white/15 bg-[#1D0008]/75 text-text-main'
                }`}
              >
                <Layers className="w-3.5 h-3.5" /> Executive Overview
              </button>
              <button
                type="button"
                onClick={() => setBriefTab('blueprint')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 border font-mono text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors ${
                  briefTab === 'blueprint'
                    ? isDay
                      ? 'border-[#4A0F24] bg-[#4A0F24] text-[#FFF1F4]'
                      : 'border-blush bg-blush text-[#130004]'
                    : isDay
                      ? 'border-[#4A0F24]/20 bg-white/75 text-[#4A0F24]'
                      : 'border-white/15 bg-[#1D0008]/75 text-text-main'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" /> Implementation Blueprint
              </button>
            </div>

            {briefTab === 'overview' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div
                  className={`p-4 rounded-xl border ${
                    isDay ? 'border-[#4A0F24]/15 bg-white/80' : 'border-white/12 bg-[#1D0008]/65'
                  }`}
                >
                  <div
                    className={`font-mono text-[9.5px] font-bold uppercase tracking-[0.15em] mb-1.5 ${
                      isDay ? 'text-[#8F2D49]' : 'text-rose'
                    }`}
                  >
                    Real-World Business Challenge
                  </div>
                  <p className={`text-xs sm:text-sm leading-relaxed ${isDay ? 'text-[#4A0F24]' : 'text-text-main/90'}`}>
                    {project.problem}
                  </p>
                </div>

                <div
                  className={`p-4 rounded-xl border ${
                    isDay ? 'border-[#125E10]/25 bg-[#125E10]/5' : 'border-kelly/30 bg-kelly/5'
                  }`}
                >
                  <div
                    className={`font-mono text-[9.5px] font-bold uppercase tracking-[0.15em] mb-1.5 ${
                      isDay ? 'text-[#125E10]' : 'text-kelly'
                    }`}
                  >
                    Delivered Production Outcome
                  </div>
                  <p className={`text-xs sm:text-sm leading-relaxed ${isDay ? 'text-[#4A0F24]' : 'text-white/95'}`}>
                    {project.outcome}
                  </p>
                </div>

                <div className="md:col-span-2 flex flex-wrap items-center gap-1.5">
                  <span
                    className={`font-mono text-[9.5px] uppercase tracking-[0.14em] mr-1 ${
                      isDay ? 'text-[#6E3B49]' : 'text-text-muted'
                    }`}
                  >
                    Production Stack:
                  </span>
                  {tech.stack.map((tool) => (
                    <span
                      key={tool}
                      className={`px-2.5 py-0.5 rounded-full border font-mono text-[10px] font-semibold uppercase tracking-wider ${
                        isDay
                          ? 'border-[#4A0F24]/20 bg-[#FFEAEE] text-[#4A0F24]'
                          : 'border-blush/35 bg-[#130004]/80 text-blush-light'
                      }`}
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div
                className={`rounded-xl border overflow-hidden ${
                  isDay ? 'border-[#4A0F24]/25 bg-[#1D0008]' : 'border-blush/30 bg-[#0B0002]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-white/10 font-mono text-[10px]">
                  <span className="text-blush-light font-semibold">
                    {project.codeSnippet.filename}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="uppercase text-blush/65">{project.codeSnippet.language}</span>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-blush/35 hover:border-kelly text-blush-light hover:text-kelly transition-colors"
                    >
                      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
                <pre className="p-4 font-mono text-xs leading-relaxed overflow-x-auto text-[#FFEAEE]">
                  <code>{project.codeSnippet.code}</code>
                </pre>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>,
    document.body
  );
};
