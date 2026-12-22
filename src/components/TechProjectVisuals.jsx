import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Terminal,
  Zap,
} from 'lucide-react';

// ============================================================================
// COMPACT PROJECT THUMBNAIL VISUAL (For Gallery & Technology Cards)
// Distinct, data-driven SVG/UI visual matching each project's domain & data.
// ============================================================================
export const ProjectMiniVisual = ({ project, isDay = false }) => {
  const accent = isDay ? '#4A0F24' : '#F6CBD4';
  const secondary = isDay ? '#8F2D49' : '#EA89A2';
  const signal = isDay ? '#125E10' : '#2DC92A';
  const surface = isDay ? 'rgba(255, 255, 255, 0.72)' : 'rgba(19, 0, 4, 0.62)';
  const line = isDay ? 'rgba(74, 15, 36, 0.14)' : 'rgba(246, 203, 212, 0.16)';
  const muted = isDay ? '#6E3B49' : 'rgba(194, 170, 175, 0.85)';

  if (!project) return null;
  const { visualType, visualConfig } = project;

  return (
    <div
      className="relative h-24 w-full rounded-lg border overflow-hidden select-none"
      style={{ backgroundColor: surface, borderColor: line }}
      aria-hidden="true"
    >
      {/* Subtle architectural dot grid */}
      <div
        className="absolute inset-0 opacity-35"
        style={{
          backgroundImage: `radial-gradient(${isDay ? 'rgba(74,15,36,0.22)' : 'rgba(246,203,212,0.24)'} 0.7px, transparent 0.7px)`,
          backgroundSize: '12px 12px',
        }}
      />

      {visualType === 'ai-console' && (
        <div className="relative h-full p-2.5 flex flex-col justify-between font-mono">
          <div className="flex items-center justify-between text-[8.5px] uppercase tracking-[0.14em]" style={{ color: muted }}>
            <span className="truncate flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: signal }} />
              {visualConfig.model}
            </span>
            <span className="tabular-nums shrink-0">{visualConfig.latencyMs}ms</span>
          </div>
          <div className="space-y-1.5">
            {(visualConfig.scenarios?.[0]?.steps || []).slice(0, 3).map((st, idx) => (
              <div key={idx} className="flex items-center gap-1.5 text-[8.5px]">
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: st.status === 'warn' ? secondary : signal }}
                />
                <span className="font-semibold shrink-0" style={{ color: accent }}>
                  {st.agent}
                </span>
                <span className="truncate opacity-80" style={{ color: muted }}>
                  {st.action}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {visualType === 'automation-flow' && (
        <div className="relative h-full p-2.5 flex flex-col justify-between">
          <div className="flex items-center justify-between font-mono text-[8.5px] uppercase tracking-[0.14em]" style={{ color: muted }}>
            <span className="truncate">{visualConfig.throughput}</span>
            <span style={{ color: signal }}>LIVE</span>
          </div>
          <div className="flex items-center justify-between gap-1 my-auto">
            {(visualConfig.nodes || []).slice(0, 5).map((node, i, arr) => (
              <React.Fragment key={node.id}>
                <div
                  className="flex-1 min-w-0 rounded border px-1 py-1.5 text-center"
                  style={{
                    borderColor: i === 0 ? signal : line,
                    backgroundColor: isDay ? '#FFF6F8' : 'rgba(74, 15, 36, 0.52)',
                  }}
                >
                  <div
                    className="w-1.5 h-1.5 rounded-full mx-auto mb-0.5"
                    style={{ backgroundColor: i === 0 || i === arr.length - 1 ? signal : secondary }}
                  />
                  <div
                    className="font-mono text-[7px] font-semibold truncate uppercase"
                    style={{ color: accent }}
                  >
                    {node.label.split(' ')[0]}
                  </div>
                </div>
                {i < arr.length - 1 && (
                  <span className="w-2 h-[1.5px] shrink-0 rounded-full" style={{ backgroundColor: secondary }} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {visualType === 'analytics-lab' && (() => {
        const vals = visualConfig.actual || [1, 2, 3, 4];
        const fc = visualConfig.forecast || vals;
        const min = Math.min(...vals, ...fc);
        const max = Math.max(...vals, ...fc);
        const range = Math.max(1e-6, max - min);
        const toPts = (arr) =>
          arr
            .map((v, idx) => {
              const x = (idx / Math.max(1, arr.length - 1)) * 220 + 10;
              const y = 56 - ((v - min) / range) * 38;
              return `${x.toFixed(1)},${y.toFixed(1)}`;
            })
            .join(' ');
        const anomalyIdx = Math.min(vals.length - 1, visualConfig.anomalyIdx ?? 2);
        const ax = (anomalyIdx / Math.max(1, vals.length - 1)) * 220 + 10;
        const ay = 56 - ((vals[anomalyIdx] - min) / range) * 38;
        return (
          <div className="relative h-full p-2 flex flex-col justify-between">
            <div className="flex items-center justify-between font-mono text-[8.5px] uppercase tracking-[0.14em]" style={{ color: muted }}>
              <span className="truncate">{visualConfig.metricLabel}</span>
              <span className="tabular-nums font-semibold" style={{ color: accent }}>
                {vals[vals.length - 1]}{visualConfig.unit}
              </span>
            </div>
            <svg viewBox="0 0 240 66" className="w-full h-14 overflow-visible">
              <polyline
                fill="none"
                stroke={secondary}
                strokeWidth="1.5"
                strokeDasharray="3 3"
                opacity="0.7"
                points={toPts(fc)}
              />
              <polyline
                fill="none"
                stroke={accent}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={toPts(vals)}
              />
              <circle cx={ax} cy={ay} r="3.5" fill={signal} />
            </svg>
          </div>
        );
      })()}

      {visualType === 'cloud-topology' && (
        <div className="relative h-full p-2.5 flex flex-col justify-between">
          <div className="flex items-center justify-between font-mono text-[8.5px] uppercase tracking-[0.14em]" style={{ color: muted }}>
            <span className="truncate">{visualConfig.region}</span>
            <span className="tabular-nums font-semibold" style={{ color: signal }}>
              {visualConfig.baseRps} rps
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5 my-auto">
            {(visualConfig.tiers || []).slice(0, 4).map((t) => (
              <div
                key={t.name}
                className="rounded border p-1.5 text-center"
                style={{
                  borderColor: line,
                  backgroundColor: isDay ? '#FFF6F8' : 'rgba(74, 15, 36, 0.5)',
                }}
              >
                <div className="font-mono text-[7px] uppercase truncate mb-1" style={{ color: muted }}>
                  {t.name.split(' ')[0]}
                </div>
                <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ backgroundColor: line }}>
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.min(100, t.cpuPct * 1.6)}%`, backgroundColor: signal }}
                  />
                </div>
                <div className="font-mono text-[7px] tabular-nums mt-0.5 font-semibold" style={{ color: accent }}>
                  ×{t.replicas}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {visualType === 'security-soc' && (
        <div className="relative h-full p-2.5 flex flex-col justify-between font-mono">
          <div className="flex items-center justify-between text-[8.5px] uppercase tracking-[0.14em]" style={{ color: muted }}>
            <span className="truncate">{visualConfig.standard}</span>
            <span className="font-bold tabular-nums" style={{ color: signal }}>
              {visualConfig.postureScore}/100
            </span>
          </div>
          <div className="space-y-1.5">
            {(visualConfig.vectors || []).slice(0, 2).map((v, i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-2 px-2 py-1 rounded border text-[8px]"
                style={{
                  borderColor: line,
                  backgroundColor: isDay ? '#FFF6F8' : 'rgba(74, 15, 36, 0.45)',
                }}
              >
                <span className="truncate font-semibold" style={{ color: accent }}>
                  {v.label}
                </span>
                <span className="shrink-0 font-bold" style={{ color: signal }}>
                  BLOCKED
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {visualType === 'iot-twin' && (
        <div className="relative h-full p-2.5 flex flex-col justify-between">
          <div className="flex items-center justify-between font-mono text-[8.5px] uppercase tracking-[0.14em]" style={{ color: muted }}>
            <span className="truncate">{visualConfig.protocol}</span>
            <span style={{ color: signal }}>SYNCED</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 my-auto">
            {(visualConfig.zones || []).slice(0, 4).map((z) => (
              <div
                key={z.id}
                className="flex items-center justify-between gap-1 px-1.5 py-1 rounded border font-mono text-[7.5px]"
                style={{
                  borderColor: line,
                  backgroundColor: isDay ? '#FFF6F8' : 'rgba(74, 15, 36, 0.5)',
                }}
              >
                <span className="truncate flex items-center gap-1" style={{ color: accent }}>
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: z.status === 'warn' ? secondary : signal }}
                  />
                  {z.name.split(' ').slice(0, 2).join(' ')}
                </span>
                <span className="tabular-nums font-bold shrink-0" style={{ color: muted }}>
                  {z.value}{z.unit}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 1. AI CONSOLE STUDIO (Runnable multi-step agent/LLM trace + JSON output)
// ============================================================================
const AiConsoleStudio = ({ config, isDay }) => {
  const scenarios = config.scenarios || [];
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [visibleSteps, setVisibleSteps] = useState(scenarios[0]?.steps?.length || 0);
  const [isRunning, setIsRunning] = useState(false);

  const scenario = scenarios[scenarioIdx] || scenarios[0];

  const runTrace = (idx = scenarioIdx) => {
    const target = scenarios[idx];
    if (!target) return;
    setScenarioIdx(idx);
    setIsRunning(true);
    setVisibleSteps(0);
    const total = target.steps.length;
    let step = 0;
    const timer = window.setInterval(() => {
      step += 1;
      setVisibleSteps(step);
      if (step >= total) {
        window.clearInterval(timer);
        setIsRunning(false);
      }
    }, 320);
  };

  if (!scenario) return null;

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {scenarios.map((sc, idx) => (
            <button
              key={sc.label}
              type="button"
              onClick={() => runTrace(idx)}
              className={`px-2.5 py-1.5 border font-mono text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                scenarioIdx === idx
                  ? isDay
                    ? 'border-[#4A0F24] bg-[#4A0F24] text-[#FFF1F4]'
                    : 'border-blush bg-blush text-[#130004]'
                  : isDay
                    ? 'border-[#4A0F24]/20 bg-white/80 text-[#4A0F24] hover:border-[#4A0F24]'
                    : 'border-white/15 bg-[#1D0008]/80 text-text-main hover:border-blush/50'
              }`}
            >
              {sc.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => runTrace(scenarioIdx)}
          disabled={isRunning}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-kelly hover:bg-kelly-light font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#4A0F24] transition-colors disabled:opacity-65"
        >
          {isRunning ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
          <span>{isRunning ? 'Executing...' : 'Run Live Trace'}</span>
        </button>
      </div>

      {/* Input Prompt Strip */}
      <div
        className={`p-3 rounded-lg border font-mono text-xs ${
          isDay ? 'border-[#4A0F24]/15 bg-white/80 text-[#4A0F24]' : 'border-white/10 bg-[#130004]/75 text-blush-light'
        }`}
      >
        <div className="flex items-center justify-between gap-2 text-[9px] uppercase tracking-[0.16em] opacity-70 mb-1">
          <span className="inline-flex items-center gap-1.5">
            <Terminal className="w-3 h-3" /> Input Request
          </span>
          <span>
            {config.model} · {config.latencyMs}ms · {(scenario.confidence * 100).toFixed(1)}% conf
          </span>
        </div>
        <p className="leading-relaxed">{scenario.input}</p>
      </div>

      {/* Trace Timeline + Structured JSON Output */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div
          className={`p-3.5 rounded-lg border space-y-2 ${
            isDay ? 'border-[#4A0F24]/15 bg-white/70' : 'border-white/10 bg-[#1D0008]/65'
          }`}
        >
          <div
            className={`font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] mb-1 ${
              isDay ? 'text-[#8F2D49]' : 'text-rose'
            }`}
          >
            Execution Trace ({Math.min(visibleSteps, scenario.steps.length)}/{scenario.steps.length})
          </div>
          {scenario.steps.map((st, idx) => {
            const shown = idx < visibleSteps;
            return (
              <div
                key={idx}
                className={`flex items-start gap-2.5 p-2 rounded border text-xs transition-opacity duration-200 ${
                  shown ? 'opacity-100' : 'opacity-30'
                } ${isDay ? 'border-[#4A0F24]/12 bg-[#FFF6F8]' : 'border-white/10 bg-[#130004]/55'}`}
              >
                {st.status === 'warn' ? (
                  <AlertTriangle className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${isDay ? 'text-[#8F2D49]' : 'text-rose'}`} />
                ) : (
                  <CheckCircle2 className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${isDay ? 'text-[#125E10]' : 'text-kelly'}`} />
                )}
                <div className="min-w-0">
                  <div className={`font-mono text-[10px] font-bold uppercase ${isDay ? 'text-[#4A0F24]' : 'text-blush-light'}`}>
                    {st.agent}
                  </div>
                  <p className={`text-[11px] leading-snug ${isDay ? 'text-[#592333]' : 'text-text-main/85'}`}>
                    {st.action}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div
          className={`p-3.5 rounded-lg border flex flex-col ${
            isDay ? 'border-[#4A0F24]/20 bg-[#1D0008] text-[#FFF1F4]' : 'border-blush/25 bg-[#0D0003] text-blush-light'
          }`}
        >
          <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.15em] text-blush/80 mb-2">
            <span>Structured JSON Output</span>
            <span className="text-kelly">{isRunning ? 'STREAMING' : 'VALIDATED'}</span>
          </div>
          <pre className="font-mono text-[11px] leading-relaxed overflow-x-auto flex-1 whitespace-pre-wrap break-words text-[#FFEAEE]">
            {visibleSteps >= scenario.steps.length ? scenario.outputJson : '// Executing reasoning & tool chain...'}
          </pre>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. AUTOMATION FLOW STUDIO (Node traversal + Normal/Exception payloads)
// ============================================================================
const AutomationFlowStudio = ({ config, isDay }) => {
  const payloads = config.payloads || [];
  const [payloadIdx, setPayloadIdx] = useState(0);
  const [activeNode, setActiveNode] = useState((config.nodes?.length || 1) - 1);
  const [running, setRunning] = useState(false);

  const payload = payloads[payloadIdx] || payloads[0];
  const nodes = config.nodes || [];

  const triggerRun = (idx = payloadIdx) => {
    setPayloadIdx(idx);
    setRunning(true);
    setActiveNode(0);
    let step = 0;
    const timer = window.setInterval(() => {
      step += 1;
      setActiveNode(step);
      if (step >= nodes.length - 1) {
        window.clearInterval(timer);
        setRunning(false);
      }
    }, 280);
  };

  if (!payload) return null;

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {payloads.map((p, idx) => (
            <button
              key={p.label}
              type="button"
              onClick={() => triggerRun(idx)}
              className={`px-2.5 py-1.5 border font-mono text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                payloadIdx === idx
                  ? isDay
                    ? 'border-[#4A0F24] bg-[#4A0F24] text-[#FFF1F4]'
                    : 'border-blush bg-blush text-[#130004]'
                  : isDay
                    ? 'border-[#4A0F24]/20 bg-white/80 text-[#4A0F24]'
                    : 'border-white/15 bg-[#1D0008]/80 text-text-main'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => triggerRun(payloadIdx)}
          disabled={running}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-kelly hover:bg-kelly-light font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#4A0F24] transition-colors"
        >
          <Zap className="w-3 h-3" />
          <span>{running ? 'Traversing...' : 'Replay Workflow'}</span>
        </button>
      </div>

      {/* Connected Node Canvas */}
      <div
        className={`p-4 rounded-lg border ${
          isDay ? 'border-[#4A0F24]/15 bg-white/75' : 'border-white/10 bg-[#130004]/70'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[9.5px] uppercase tracking-[0.15em] opacity-75 mb-3">
          <span className={isDay ? 'text-[#4A0F24]' : 'text-blush'}>Trigger: {config.triggerName}</span>
          <span className={isDay ? 'text-[#125E10]' : 'text-kelly'}>{config.throughput}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {nodes.map((node, idx) => {
            const isFail = payload.failedNodeIdx === idx;
            const reached = idx <= activeNode;
            return (
              <div
                key={node.id}
                className={`relative rounded-lg border p-2.5 text-center transition-all ${
                  isFail && reached
                    ? isDay
                      ? 'border-[#8F2D49] bg-[#FFEAEE]'
                      : 'border-rose bg-rose/15'
                    : reached
                      ? isDay
                        ? 'border-[#125E10]/50 bg-[#125E10]/8'
                        : 'border-kelly/55 bg-kelly/10'
                      : isDay
                        ? 'border-[#4A0F24]/15 bg-white/60 opacity-50'
                        : 'border-white/10 bg-[#1D0008]/50 opacity-50'
                }`}
              >
                <div className="font-mono text-[8.5px] uppercase tracking-[0.14em] opacity-70">
                  {node.type}
                </div>
                <div
                  className={`text-xs font-display font-semibold my-0.5 truncate ${
                    isDay ? 'text-[#4A0F24]' : 'text-white'
                  }`}
                >
                  {node.label}
                </div>
                <div className="font-mono text-[9px] tabular-nums opacity-80">
                  {isFail && reached ? 'RETRY/ROUTE' : node.latency}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Outcome Summary + JSON Payload */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-3">
        <div
          className={`lg:col-span-2 p-3.5 rounded-lg border ${
            isDay ? 'border-[#4A0F24]/15 bg-white/80' : 'border-white/10 bg-[#1D0008]/65'
          }`}
        >
          <span
            className={`inline-block px-2 py-0.5 border font-mono text-[9px] font-bold uppercase tracking-[0.14em] mb-2 ${
              payload.status === 'retry'
                ? isDay
                  ? 'border-[#8F2D49]/40 bg-[#FFEAEE] text-[#8F2D49]'
                  : 'border-rose/50 bg-rose/15 text-rose'
                : isDay
                  ? 'border-[#125E10]/35 bg-[#125E10]/10 text-[#125E10]'
                  : 'border-kelly/45 bg-kelly/15 text-kelly'
            }`}
          >
            {payload.status === 'retry' ? 'RECOVERED / GUARDED' : 'EXECUTION OK'}
          </span>
          <p className={`text-xs leading-relaxed ${isDay ? 'text-[#4A0F24]' : 'text-text-main/90'}`}>
            {payload.summary}
          </p>
        </div>

        <div
          className={`lg:col-span-3 p-3.5 rounded-lg border ${
            isDay ? 'border-[#4A0F24]/20 bg-[#1D0008] text-[#FFF1F4]' : 'border-blush/25 bg-[#0D0003] text-blush-light'
          }`}
        >
          <div className="font-mono text-[9px] uppercase tracking-[0.15em] text-blush/75 mb-1.5">
            Live Event Payload
          </div>
          <pre className="font-mono text-[11px] leading-relaxed overflow-x-auto whitespace-pre-wrap break-words text-[#FFEAEE]">
            {payload.eventJson}
          </pre>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. ANALYTICS LAB STUDIO (Interactive SVG forecast chart + threshold slider)
// ============================================================================
const AnalyticsLabStudio = ({ config, isDay }) => {
  const base = config.baseThreshold ?? 50;
  const minVal = useMemo(() => {
    const all = [...(config.actual || []), ...(config.upperBand || [])];
    return Math.floor(Math.min(...all, base) * 0.9);
  }, [config, base]);
  const maxVal = useMemo(() => {
    const all = [...(config.actual || []), ...(config.upperBand || [])];
    return Math.ceil(Math.max(...all, base) * 1.05);
  }, [config, base]);

  const [threshold, setThreshold] = useState(base);

  const labels = config.xLabels || [];
  const actual = config.actual || [];
  const forecast = config.forecast || actual;
  const upper = config.upperBand || forecast;
  const span = Math.max(1e-6, maxVal - minVal);

  const W = 560;
  const H = 190;
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xOf = (i) => padL + (i / Math.max(1, labels.length - 1)) * plotW;
  const yOf = (v) => padT + plotH - ((v - minVal) / span) * plotH;

  const linePts = (arr) => arr.map((v, i) => `${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(' ');
  const bandPts = [
    ...upper.map((v, i) => `${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`),
    ...forecast
      .map((v, i) => [v - (upper[i] - v) * 0.85, i])
      .reverse()
      .map(([v, i]) => `${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`),
  ].join(' ');

  const threshY = yOf(Math.max(minVal, Math.min(maxVal, threshold)));
  const pointsAbove = actual.filter((v) => v >= threshold).length;
  const accent = isDay ? '#4A0F24' : '#F6CBD4';
  const secondary = isDay ? '#8F2D49' : '#EA89A2';
  const signal = isDay ? '#125E10' : '#2DC92A';

  return (
    <div className="space-y-3">
      <div
        className={`p-3.5 rounded-lg border ${
          isDay ? 'border-[#4A0F24]/15 bg-white/80' : 'border-white/10 bg-[#130004]/75'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className={`font-mono text-[10px] font-semibold uppercase tracking-[0.15em] ${isDay ? 'text-[#4A0F24]' : 'text-blush-light'}`}>
            {config.metricLabel} ({config.unit})
          </span>
          <div className="flex items-center gap-3 font-mono text-[9.5px] uppercase tracking-[0.12em]">
            <span className="inline-flex items-center gap-1" style={{ color: accent }}>
              <span className="w-2.5 h-0.5 inline-block" style={{ backgroundColor: accent }} /> Actual
            </span>
            <span className="inline-flex items-center gap-1" style={{ color: secondary }}>
              <span className="w-2.5 h-0.5 inline-block border-t border-dashed" style={{ borderColor: secondary }} /> Forecast
            </span>
            <span className="inline-flex items-center gap-1" style={{ color: signal }}>
              <span className="w-2.5 h-0.5 inline-block" style={{ backgroundColor: signal }} /> Threshold
            </span>
          </div>
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-44 sm:h-48 overflow-visible">
          {/* Y-axis ticks */}
          {[0, 0.5, 1].map((t) => {
            const val = minVal + span * t;
            const y = yOf(val);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  x2={W - padR}
                  y1={y}
                  y2={y}
                  stroke={isDay ? 'rgba(74,15,36,0.12)' : 'rgba(255,255,255,0.1)'}
                  strokeDasharray="3 4"
                />
                <text
                  x={padL - 8}
                  y={y + 3}
                  textAnchor="end"
                  fill={isDay ? '#6E3B49' : '#C2AAAF'}
                  fontSize="10"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {val.toFixed(span < 15 ? 1 : 0)}
                </text>
              </g>
            );
          })}

          {/* Shaded prediction band */}
          <polygon
            points={bandPts}
            fill={isDay ? 'rgba(143, 45, 73, 0.12)' : 'rgba(234, 137, 162, 0.14)'}
          />

          {/* Interactive Threshold Line */}
          <line
            x1={padL}
            x2={W - padR}
            y1={threshY}
            y2={threshY}
            stroke={signal}
            strokeWidth="1.6"
            strokeDasharray="6 4"
          />

          {/* Forecast curve */}
          <polyline
            fill="none"
            stroke={secondary}
            strokeWidth="1.8"
            strokeDasharray="4 4"
            points={linePts(forecast)}
          />

          {/* Actual curve */}
          <polyline
            fill="none"
            stroke={accent}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={linePts(actual)}
          />

          {/* Data nodes */}
          {actual.map((v, i) => (
            <circle
              key={i}
              cx={xOf(i)}
              cy={yOf(v)}
              r={i === config.anomalyIdx ? 5 : 3}
              fill={i === config.anomalyIdx ? signal : accent}
              stroke={isDay ? '#FFFFFF' : '#130004'}
              strokeWidth="1.5"
            />
          ))}

          {/* X-axis labels */}
          {labels.map((lbl, i) => (
            <text
              key={lbl}
              x={xOf(i)}
              y={H - 8}
              textAnchor="middle"
              fill={isDay ? '#6E3B49' : '#C2AAAF'}
              fontSize="10"
              fontFamily="IBM Plex Mono, monospace"
            >
              {lbl}
            </text>
          ))}
        </svg>
      </div>

      {/* Interactive Threshold Sensitivity Control */}
      <div
        className={`p-3 rounded-lg border flex flex-wrap items-center justify-between gap-4 ${
          isDay ? 'border-[#4A0F24]/15 bg-white/75' : 'border-white/10 bg-[#1D0008]/70'
        }`}
      >
        <div className="flex-1 min-w-[210px]">
          <div className="flex items-center justify-between font-mono text-[10px] mb-1">
            <span className={`inline-flex items-center gap-1.5 uppercase tracking-[0.13em] ${isDay ? 'text-[#4A0F24]' : 'text-blush'}`}>
              <SlidersHorizontal className="w-3 h-3" /> {config.controlLabel}
            </span>
            <span className={`font-bold tabular-nums ${isDay ? 'text-[#125E10]' : 'text-kelly'}`}>
              {threshold.toFixed(span < 15 ? 1 : 0)}{config.unit}
            </span>
          </div>
          <input
            type="range"
            min={minVal}
            max={maxVal}
            step={span < 15 ? 0.2 : 1}
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="w-full accent-[#2DC92A] cursor-pointer"
          />
        </div>

        <div className="font-mono text-[10.5px] text-right shrink-0">
          <div className={isDay ? 'text-[#6E3B49]' : 'text-text-muted'}>Periods &ge; Threshold</div>
          <div className={`font-bold text-sm tabular-nums ${isDay ? 'text-[#4A0F24]' : 'text-white'}`}>
            {pointsAbove} / {actual.length}
          </div>
        </div>
      </div>

      <div
        className={`px-3 py-2 rounded border font-mono text-[10.5px] overflow-x-auto ${
          isDay ? 'border-[#4A0F24]/15 bg-[#1D0008] text-[#FFEAEE]' : 'border-blush/20 bg-[#0D0003] text-blush-light'
        }`}
      >
        {config.sqlOrFormula}
      </div>
    </div>
  );
};

// ============================================================================
// 4. CLOUD TOPOLOGY STUDIO (Load multiplier slider + failover toggle)
// ============================================================================
const CloudTopologyStudio = ({ config, isDay }) => {
  const [loadFactor, setLoadFactor] = useState(1);
  const [failover, setFailover] = useState(false);

  const effectiveRps = Math.round((config.baseRps || 500) * loadFactor);
  const estMonthlyCost = Math.round((config.baseCostUsd || 300) * (0.65 + loadFactor * 0.35) * (failover ? 1.18 : 1));
  const estLatency = Math.round((24 + loadFactor * 8) * (failover ? 1.25 : 1));

  return (
    <div className="space-y-3.5">
      {/* Controls */}
      <div
        className={`p-3 rounded-lg border flex flex-wrap items-center justify-between gap-4 ${
          isDay ? 'border-[#4A0F24]/15 bg-white/80' : 'border-white/10 bg-[#1D0008]/70'
        }`}
      >
        <div className="flex-1 min-w-[200px]">
          <div className="flex items-center justify-between font-mono text-[10px] mb-1">
            <span className={`uppercase tracking-[0.13em] ${isDay ? 'text-[#4A0F24]' : 'text-blush'}`}>
              Traffic Load Multiplier
            </span>
            <span className={`font-bold tabular-nums ${isDay ? 'text-[#125E10]' : 'text-kelly'}`}>
              {loadFactor.toFixed(1)}× ({effectiveRps.toLocaleString()} rps)
            </span>
          </div>
          <input
            type="range"
            min="1"
            max="5"
            step="0.5"
            value={loadFactor}
            onChange={(e) => setLoadFactor(Number(e.target.value))}
            className="w-full accent-[#2DC92A] cursor-pointer"
          />
        </div>

        <button
          type="button"
          onClick={() => setFailover((f) => !f)}
          className={`px-3 py-1.5 border font-mono text-[10px] font-bold uppercase tracking-[0.13em] transition-colors ${
            failover
              ? 'border-kelly bg-kelly text-[#4A0F24]'
              : isDay
                ? 'border-[#4A0F24]/30 bg-white text-[#4A0F24] hover:border-[#4A0F24]'
                : 'border-blush/40 bg-[#130004]/70 text-blush-light hover:border-blush'
          }`}
        >
          {failover ? 'Failover Active ✓' : 'Simulate Region Failover'}
        </button>
      </div>

      {/* Live Multi-Tier Architecture Diagram */}
      <div
        className={`p-4 rounded-lg border ${
          isDay ? 'border-[#4A0F24]/15 bg-white/75' : 'border-white/10 bg-[#130004]/70'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[9.5px] uppercase tracking-[0.14em] mb-3">
          <span className={isDay ? 'text-[#4A0F24] font-semibold' : 'text-blush-light'}>
            Active Region: {failover ? config.failoverRegion : config.region}
          </span>
          <span className={isDay ? 'text-[#125E10]' : 'text-kelly'}>
            p95 {estLatency}ms · Est. ${estMonthlyCost}/mo
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {(config.tiers || []).map((tier) => {
            const scaledReplicas = Math.min(16, Math.max(tier.replicas, Math.ceil(tier.replicas * (0.6 + loadFactor * 0.45))));
            const scaledCpu = Math.min(92, Math.round(tier.cpuPct * (0.75 + loadFactor * 0.25)));
            const highLoad = scaledCpu >= 70;
            return (
              <div
                key={tier.name}
                className={`p-3 rounded-lg border ${
                  isDay ? 'border-[#4A0F24]/15 bg-[#FFF6F8]' : 'border-blush/20 bg-[#1D0008]/75'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`font-mono text-[9px] uppercase tracking-[0.13em] ${isDay ? 'text-[#8F2D49]' : 'text-rose'}`}>
                    {tier.name}
                  </span>
                  <Activity className={`w-3.5 h-3.5 ${highLoad ? (isDay ? 'text-[#8F2D49]' : 'text-rose') : (isDay ? 'text-[#125E10]' : 'text-kelly')}`} />
                </div>
                <div className={`text-xs font-display font-semibold truncate mb-2 ${isDay ? 'text-[#4A0F24]' : 'text-white'}`}>
                  {tier.service}
                </div>
                <div className="h-1.5 w-full rounded-full overflow-hidden bg-black/15 mb-1.5">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${scaledCpu}%`,
                      backgroundColor: highLoad ? '#EA89A2' : isDay ? '#125E10' : '#2DC92A',
                    }}
                  />
                </div>
                <div className="flex items-center justify-between font-mono text-[9.5px] tabular-nums opacity-80">
                  <span>CPU {scaledCpu}%</span>
                  <span className="font-bold">×{scaledReplicas} pods</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 5. SECURITY SOC STUDIO (Interactive attack vector & policy enforcement test)
// ============================================================================
const SecuritySocStudio = ({ config, isDay }) => {
  const vectors = config.vectors || [];
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [testedCount, setTestedCount] = useState(1);

  const vec = vectors[selectedIdx] || vectors[0];
  if (!vec) return null;

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {vectors.map((v, idx) => (
            <button
              key={v.label}
              type="button"
              onClick={() => {
                setSelectedIdx(idx);
                setTestedCount((c) => c + 1);
              }}
              className={`px-2.5 py-1.5 border font-mono text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                selectedIdx === idx
                  ? isDay
                    ? 'border-[#4A0F24] bg-[#4A0F24] text-[#FFF1F4]'
                    : 'border-blush bg-blush text-[#130004]'
                  : isDay
                    ? 'border-[#4A0F24]/20 bg-white/80 text-[#4A0F24]'
                    : 'border-white/15 bg-[#1D0008]/80 text-text-main'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 border font-mono text-[10px] font-bold uppercase tracking-[0.13em] ${
            isDay
              ? 'border-[#125E10]/35 bg-[#125E10]/10 text-[#125E10]'
              : 'border-kelly/45 bg-kelly/15 text-kelly'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" /> {config.standard} · {config.postureScore}/100
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div
          className={`p-3.5 rounded-lg border ${
            isDay ? 'border-[#4A0F24]/20 bg-[#1D0008] text-[#FFF1F4]' : 'border-rose/35 bg-[#0D0003] text-[#FFEAEE]'
          }`}
        >
          <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.14em] text-rose mb-1.5">
            <span className="inline-flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" /> Simulated Test Vector
            </span>
            <span>{vec.severity}</span>
          </div>
          <code className="block font-mono text-[11px] leading-relaxed break-all whitespace-pre-wrap">
            {vec.payload}
          </code>
        </div>

        <div
          className={`p-3.5 rounded-lg border space-y-2 ${
            isDay ? 'border-[#125E10]/30 bg-white/85' : 'border-kelly/35 bg-[#1D0008]/75'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] ${
                isDay ? 'bg-[#125E10] text-white' : 'bg-kelly text-[#4A0F24]'
              }`}
            >
              {vec.action}
            </span>
            <span className="font-mono text-[9.5px] tabular-nums opacity-75">
              {vec.latencyMs}ms · Probe #{testedCount}
            </span>
          </div>
          <div className={`font-mono text-[10px] font-semibold ${isDay ? 'text-[#8F2D49]' : 'text-blush'}`}>
            Rule: {vec.ruleTriggered}
          </div>
          <p className={`text-xs leading-relaxed ${isDay ? 'text-[#4A0F24]' : 'text-text-main/90'}`}>
            {vec.details}
          </p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 6. IOT / DIGITAL TWIN STUDIO (Mode switcher + clickable zone telemetry)
// ============================================================================
const IotTwinStudio = ({ config, isDay }) => {
  const modes = config.modes || {};
  const modeKeys = Object.keys(modes);
  const [modeKey, setModeKey] = useState(modeKeys[0] || 'normal');
  const [selectedZoneId, setSelectedZoneId] = useState(config.zones?.[0]?.id || null);

  const activeMode = modes[modeKey] || { label: 'Normal', deltas: {}, note: '' };
  const zones = config.zones || [];
  const selectedZone = zones.find((z) => z.id === selectedZoneId) || zones[0];

  const getZoneState = (z) => {
    const override = activeMode.deltas?.[z.id];
    return {
      val: override ? override[0] : z.value,
      status: override ? override[1] : z.status,
    };
  };

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {modeKeys.map((mk) => (
            <button
              key={mk}
              type="button"
              onClick={() => setModeKey(mk)}
              className={`px-2.5 py-1.5 border font-mono text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                modeKey === mk
                  ? mk === 'alert'
                    ? isDay
                      ? 'border-[#8F2D49] bg-[#8F2D49] text-white'
                      : 'border-rose bg-rose text-[#130004]'
                    : isDay
                      ? 'border-[#4A0F24] bg-[#4A0F24] text-[#FFF1F4]'
                      : 'border-blush bg-blush text-[#130004]'
                  : isDay
                    ? 'border-[#4A0F24]/20 bg-white/80 text-[#4A0F24]'
                    : 'border-white/15 bg-[#1D0008]/80 text-text-main'
              }`}
            >
              {modes[mk].label}
            </button>
          ))}
        </div>

        <span className={`font-mono text-[9.5px] uppercase tracking-[0.14em] ${isDay ? 'text-[#6E3B49]' : 'text-text-muted'}`}>
          {config.protocol}
        </span>
      </div>

      {/* Live Floorplan Zone Matrix */}
      <div
        className={`p-4 rounded-lg border ${
          isDay ? 'border-[#4A0F24]/15 bg-white/80' : 'border-white/10 bg-[#130004]/70'
        }`}
      >
        <div className={`font-mono text-[10px] font-semibold uppercase tracking-[0.14em] mb-3 flex items-center gap-1.5 ${isDay ? 'text-[#4A0F24]' : 'text-blush-light'}`}>
          <Cpu className="w-3.5 h-3.5" /> {config.facilityName}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {zones.map((z) => {
            const st = getZoneState(z);
            const isSel = selectedZone?.id === z.id;
            const statusColor =
              st.status === 'alert'
                ? isDay ? '#8F2D49' : '#EA89A2'
                : st.status === 'warn'
                  ? isDay ? '#6E3B49' : '#F6CBD4'
                  : isDay ? '#125E10' : '#2DC92A';
            return (
              <button
                key={z.id}
                type="button"
                onClick={() => setSelectedZoneId(z.id)}
                className={`text-left p-3 rounded-lg border transition-all ${
                  isSel
                    ? isDay
                      ? 'border-[#4A0F24] bg-[#FFEAEE]'
                      : 'border-blush bg-[#4A0F24]/85'
                    : isDay
                      ? 'border-[#4A0F24]/15 bg-[#FFF6F8] hover:border-[#4A0F24]/45'
                      : 'border-white/12 bg-[#1D0008]/65 hover:border-blush/45'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-[9px] uppercase tracking-[0.13em] opacity-75">{z.id}</span>
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: statusColor }} />
                </div>
                <div className={`text-xs font-display font-semibold truncate mb-1 ${isDay ? 'text-[#4A0F24]' : 'text-white'}`}>
                  {z.name}
                </div>
                <div className="font-mono text-base font-bold tabular-nums" style={{ color: statusColor }}>
                  {st.val}
                  <span className="text-[10px] font-normal ml-0.5">{z.unit}</span>
                </div>
                <div className="font-mono text-[9px] uppercase tracking-[0.12em] opacity-70">{z.metric}</div>
              </button>
            );
          })}
        </div>
      </div>

      <div
        className={`px-3.5 py-2.5 rounded-lg border text-xs leading-relaxed flex flex-wrap items-center justify-between gap-2 ${
          modeKey === 'alert'
            ? isDay
              ? 'border-[#8F2D49]/35 bg-[#FFEAEE] text-[#4A0F24] font-medium'
              : 'border-rose/45 bg-rose/10 text-blush-light'
            : isDay
              ? 'border-[#4A0F24]/15 bg-white/75 text-[#4A0F24]'
              : 'border-white/12 bg-[#1D0008]/70 text-text-main/90'
        }`}
      >
        <span>{activeMode.note}</span>
        {selectedZone && (
          <span className={`font-mono text-[10px] font-semibold uppercase tracking-[0.12em] shrink-0 ${isDay ? 'text-[#8F2D49]' : 'text-blush'}`}>
            Focus: {selectedZone.id} · {selectedZone.name} ({getZoneState(selectedZone).val}{selectedZone.unit})
          </span>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// DISPATCHER EXPORT
// ============================================================================
export const ProjectInteractiveStudio = ({ project, isDay = false }) => {
  if (!project) return null;
  const { visualType, visualConfig } = project;

  switch (visualType) {
    case 'ai-console':
      return <AiConsoleStudio key={project.techId} config={visualConfig} isDay={isDay} />;
    case 'automation-flow':
      return <AutomationFlowStudio key={project.techId} config={visualConfig} isDay={isDay} />;
    case 'analytics-lab':
      return <AnalyticsLabStudio key={project.techId} config={visualConfig} isDay={isDay} />;
    case 'cloud-topology':
      return <CloudTopologyStudio key={project.techId} config={visualConfig} isDay={isDay} />;
    case 'security-soc':
      return <SecuritySocStudio key={project.techId} config={visualConfig} isDay={isDay} />;
    case 'iot-twin':
      return <IotTwinStudio key={project.techId} config={visualConfig} isDay={isDay} />;
    default:
      return null;
  }
};
