import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  X,
  RotateCcw,
  Play,
  Pause,
  ZoomIn,
  ZoomOut,
  Sun,
  Moon,
  Sunrise,
} from 'lucide-react';
import { CELESTIAL_ORDER, PLANET_FOCUS_DATA } from './PlanetFocusData';

const MIN_ZOOM = 0.72;
const MAX_ZOOM = 3.2;

const LIGHT_MODES = [
  { id: 'day', label: 'Sunlit', icon: Sun, dir: [0.82, 0.34, 0.78] },
  { id: 'twilight', label: 'Terminator', icon: Sunrise, dir: [0.96, 0.14, 0.12] },
  { id: 'night', label: 'Nightside', icon: Moon, dir: [-0.72, 0.18, -0.78] },
];

export const PlanetFocusOverlay = ({
  planetId,
  onSelectPlanet,
  onClose,
  focusOrbitRef,
  focusZoomRef,
  focusLightRef,
  autoSpinRef,
  themeMode = 'night',
}) => {
  const isDay = themeMode === 'day';
  const data = PLANET_FOCUS_DATA[planetId] || PLANET_FOCUS_DATA.earth;
  const initZoom = data.defaultZoom ?? 1.05;

  const [zoomVal, setZoomVal] = useState(initZoom);
  const [autoSpin, setAutoSpin] = useState(true);
  const [lightModeIdx, setLightModeIdx] = useState(0);
  const stageRef = useRef(null);
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0, pinchDist: 0 });

  useEffect(() => {
    if (autoSpinRef) autoSpinRef.current = autoSpin;
  }, [autoSpin, autoSpinRef]);

  // Lock background page scroll while inspecting a full-view planet so wheel zooms smoothly!
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const applyZoom = useCallback(
    (next) => {
      const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, next));
      setZoomVal(clamped);
      if (focusZoomRef) focusZoomRef.current = clamped;
    },
    [focusZoomRef]
  );

  // Non-passive wheel zoom right on the full-viewport stage
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      const curr = focusZoomRef ? focusZoomRef.current : initZoom;
      const factor = Math.exp(-e.deltaY * 0.0014);
      applyZoom(curr * factor);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [applyZoom, focusZoomRef, initZoom]);

  // Keyboard shortcuts: Esc closes, Left/Right switch planets, +/- zoom, Space toggles spin
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      } else if (e.key === 'ArrowRight') {
        const idx = CELESTIAL_ORDER.indexOf(planetId);
        onSelectPlanet?.(CELESTIAL_ORDER[(idx + 1) % CELESTIAL_ORDER.length]);
      } else if (e.key === 'ArrowLeft') {
        const idx = CELESTIAL_ORDER.indexOf(planetId);
        onSelectPlanet?.(CELESTIAL_ORDER[(idx - 1 + CELESTIAL_ORDER.length) % CELESTIAL_ORDER.length]);
      } else if (e.key === '+' || e.key === '=') {
        applyZoom((focusZoomRef?.current ?? initZoom) + 0.25);
      } else if (e.key === '-' || e.key === '_') {
        applyZoom((focusZoomRef?.current ?? initZoom) - 0.25);
      } else if (e.key === ' ') {
        e.preventDefault();
        setAutoSpin((s) => !s);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, onSelectPlanet, planetId, applyZoom, focusZoomRef, initZoom]);

  const cycleLighting = () => {
    const nextIdx = (lightModeIdx + 1) % LIGHT_MODES.length;
    setLightModeIdx(nextIdx);
    const ld = LIGHT_MODES[nextIdx].dir;
    if (focusLightRef?.current) {
      focusLightRef.current.x = ld[0];
      focusLightRef.current.y = ld[1];
      focusLightRef.current.z = ld[2];
    }
  };

  const handleResetView = () => {
    setAutoSpin(true);
    setLightModeIdx(0);
    applyZoom(initZoom);
    if (focusOrbitRef?.current) {
      focusOrbitRef.current.yaw = data.initialYaw ?? -0.45;
      focusOrbitRef.current.pitch = data.initialPitch ?? 0.14;
    }
    if (focusLightRef?.current) {
      const ld = LIGHT_MODES[0].dir;
      focusLightRef.current.x = ld[0];
      focusLightRef.current.y = ld[1];
      focusLightRef.current.z = ld[2];
    }
  };

  // Smooth 360° drag-to-inspect planet surface (zoom-aware sensitivity for fine close-up inspection!)
  const onStageDown = (e) => {
    dragRef.current.active = true;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    setAutoSpin(false);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onStageMove = (e) => {
    if (!dragRef.current.active || !focusOrbitRef?.current) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    const zoomScale = 1 / Math.max(0.85, focusZoomRef?.current ?? 1);
    focusOrbitRef.current.yaw += dx * 0.0072 * zoomScale;
    focusOrbitRef.current.pitch = Math.max(
      -1.35,
      Math.min(1.35, focusOrbitRef.current.pitch + dy * 0.0064 * zoomScale)
    );
  };
  const onStageUp = () => {
    dragRef.current.active = false;
  };

  // Two-finger pinch-to-zoom for mobile touchscreens (no effect on PC/laptop mouse)
  const onStageTouchStart = (e) => {
    if (e.touches.length === 2) {
      dragRef.current.active = false;
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      dragRef.current.pinchDist = Math.hypot(dx, dy);
      setAutoSpin(false);
    }
  };
  const onStageTouchMove = (e) => {
    if (e.touches.length === 2 && dragRef.current.pinchDist > 0) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const scale = dist / dragRef.current.pinchDist;
      dragRef.current.pinchDist = dist;
      const curr = focusZoomRef ? focusZoomRef.current : initZoom;
      applyZoom(curr * scale);
    }
  };
  const onStageTouchEnd = () => {
    dragRef.current.pinchDist = 0;
  };

  const LightIcon = LIGHT_MODES[lightModeIdx].icon;

  return (
    <div
      role="dialog"
      aria-label={`${data.name} Full-View 3D Explorer`}
      className="fixed inset-0 z-[45] pointer-events-none flex flex-col justify-between"
    >
      {/* Full-viewport 360° Drag + Scroll-Zoom Stage (100% unobstructed!) */}
      <div
        ref={stageRef}
        onPointerDown={onStageDown}
        onPointerMove={onStageMove}
        onPointerUp={onStageUp}
        onPointerCancel={onStageUp}
        onTouchStart={onStageTouchStart}
        onTouchMove={onStageTouchMove}
        onTouchEnd={onStageTouchEnd}
        onTouchCancel={onStageTouchEnd}
        title="Drag 360° to inspect · Scroll to zoom in"
        className="absolute inset-0 z-0 pointer-events-auto cursor-grab active:cursor-grabbing max-md:touch-none"
      />

      {/* TOP EDGE BAR: Back + Minimal Single-Line Planet Label + Compact Controls */}
      <div className="relative z-20 flex items-center justify-between px-4 sm:px-7 lg:px-[4vw] pt-4 max-md:pt-[calc(1rem+env(safe-area-inset-top))] sm:pt-5 pointer-events-none gap-2">
        <button
          type="button"
          onClick={onClose}
          className={`pointer-events-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-full border backdrop-blur-md font-mono text-[10px] font-semibold tracking-[0.16em] uppercase transition-colors ${
            isDay
              ? 'border-[#4A0F24]/25 bg-[#FFF6F8]/90 text-[#4A0F24] hover:bg-[#4A0F24] hover:text-[#FFF1F4] shadow-[0_8px_24px_rgba(74,15,36,0.12)]'
              : 'border-blush/45 bg-[#1D0008]/80 hover:bg-blush hover:text-[#130004] text-blush-light shadow-[0_8px_24px_rgba(0,0,0,0.6)]'
          }`}
        >
          <X className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Back to Solar System</span>
          <span className="sm:hidden">Back</span>
        </button>

        {/* Minimal Single-Line Celestial Identification */}
        <div
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border backdrop-blur-md font-mono text-[10px] tracking-[0.16em] uppercase ${
            isDay
              ? 'border-[#4A0F24]/20 bg-[#FFF6F8]/90 text-[#4A0F24] shadow-[0_8px_24px_rgba(74,15,36,0.12)]'
              : 'border-white/20 bg-[#130004]/90 text-white shadow-[0_8px_24px_rgba(0,0,0,0.65)]'
          }`}
        >
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: data.accent, boxShadow: `0 0 8px ${data.accent}` }}
          />
          <span className={`font-semibold ${isDay ? 'text-[#4A0F24]' : 'text-white'}`}>{data.name}</span>
          <span className={`hidden md:inline ${isDay ? 'text-[#4A0F24]/30' : 'text-white/35'}`}>·</span>
          <span className={`hidden md:inline ${isDay ? 'text-[#6E3B49]' : 'text-white/80'}`}>{data.distanceAu}</span>
          <span className={`hidden lg:inline ${isDay ? 'text-[#4A0F24]/30' : 'text-white/35'}`}>·</span>
          <span className={`hidden lg:inline ${isDay ? 'text-[#6E3B49]' : 'text-white/80'}`}>Ø {data.diameterKm}</span>
        </div>

        {/* Ultra-Compact Floating Inspection Controls */}
        <div
          className={`pointer-events-auto inline-flex items-center gap-1 p-1 rounded-full border backdrop-blur-md ${
            isDay
              ? 'border-[#4A0F24]/20 bg-[#FFF6F8]/90 shadow-[0_8px_24px_rgba(74,15,36,0.12)]'
              : 'border-white/20 bg-[#130004]/90 shadow-[0_8px_24px_rgba(0,0,0,0.65)]'
          }`}
        >
          <button
            type="button"
            onClick={() => applyZoom(zoomVal - 0.3)}
            disabled={zoomVal <= MIN_ZOOM + 0.01}
            title="Zoom out (-)"
            className={`p-1.5 rounded-full disabled:opacity-35 transition-colors ${
              isDay
                ? 'text-[#6E3B49] hover:text-[#4A0F24] hover:bg-[#FFEAEE]'
                : 'text-text-muted hover:text-white hover:bg-white/10'
            }`}
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span
            className={`hidden sm:inline font-mono text-[10px] tabular-nums px-1 min-w-[38px] text-center ${
              isDay ? 'text-[#4A0F24]' : 'text-blush-light'
            }`}
          >
            {zoomVal.toFixed(1)}×
          </span>
          <button
            type="button"
            onClick={() => applyZoom(zoomVal + 0.3)}
            disabled={zoomVal >= MAX_ZOOM - 0.01}
            title="Zoom in (+)"
            className={`p-1.5 rounded-full disabled:opacity-35 transition-colors ${
              isDay
                ? 'text-[#6E3B49] hover:text-[#4A0F24] hover:bg-[#FFEAEE]'
                : 'text-text-muted hover:text-white hover:bg-white/10'
            }`}
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          {data.id !== 'sun' && (
            <>
              <span className={`w-[1px] h-4 mx-0.5 ${isDay ? 'bg-[#4A0F24]/15' : 'bg-white/15'}`} />
              <button
                type="button"
                onClick={cycleLighting}
                title={`Lighting: ${LIGHT_MODES[lightModeIdx].label} (click to cycle Day / Terminator / Night)`}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-full font-mono text-[9.5px] uppercase tracking-[0.12em] transition-colors ${
                  isDay
                    ? 'text-[#4A0F24] hover:bg-[#FFEAEE]'
                    : 'text-blush-light hover:text-white hover:bg-white/10'
                }`}
              >
                <LightIcon className={`w-3.5 h-3.5 ${isDay ? 'text-[#8F2D49]' : 'text-blush'}`} />
                <span className="hidden md:inline">{LIGHT_MODES[lightModeIdx].label}</span>
              </button>
            </>
          )}

          <span className={`w-[1px] h-4 mx-0.5 ${isDay ? 'bg-[#4A0F24]/15' : 'bg-white/15'}`} />
          <button
            type="button"
            onClick={() => setAutoSpin((s) => !s)}
            title={autoSpin ? 'Pause rotation (Space)' : 'Resume rotation (Space)'}
            className={`p-1.5 rounded-full transition-colors ${
              isDay
                ? 'text-[#6E3B49] hover:text-[#4A0F24] hover:bg-[#FFEAEE]'
                : 'text-text-muted hover:text-blush hover:bg-white/10'
            }`}
          >
            {autoSpin ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={handleResetView}
            title="Reset view"
            className={`p-1.5 rounded-full transition-colors ${
              isDay
                ? 'text-[#6E3B49] hover:text-[#4A0F24] hover:bg-[#FFEAEE]'
                : 'text-text-muted hover:text-blush hover:bg-white/10'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* BOTTOM EDGE BAR: Compact 9-Body Switcher + Subtle Hint */}
      <div className="relative z-20 px-4 sm:px-8 pb-4 max-md:pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2 pointer-events-none flex flex-col items-center gap-2">
        <div
          className={`hidden sm:block px-2.5 py-0.5 rounded-full backdrop-blur-sm font-mono text-[9.5px] tracking-[0.18em] uppercase ${
            isDay
              ? 'bg-[#FFF6F8]/80 text-[#4A0F24]/80 border border-[#4A0F24]/15'
              : 'bg-[#130004]/65 text-white/75'
          }`}
        >
          Drag 360° · Scroll to Zoom · ← / → Switch Planet
        </div>
        <div
          className={`pointer-events-auto inline-flex items-center gap-1 p-1.5 rounded-full border backdrop-blur-xl overflow-x-auto mobile-no-scrollbar max-w-full ${
            isDay
              ? 'border-[#4A0F24]/20 bg-[#FFF6F8]/90 shadow-[0_12px_36px_rgba(74,15,36,0.14)]'
              : 'border-blush/30 bg-[#130004]/90 shadow-[0_12px_36px_rgba(0,0,0,0.75)]'
          }`}
        >
          {CELESTIAL_ORDER.map((id) => {
            const item = PLANET_FOCUS_DATA[id];
            const isCurr = id === planetId;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectPlanet(id)}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full font-mono text-[10px] font-semibold tracking-[0.14em] uppercase whitespace-nowrap transition-all ${
                  isCurr
                    ? isDay
                      ? 'bg-[#4A0F24] text-[#FFF1F4] shadow-[0_4px_14px_rgba(74,15,36,0.28)]'
                      : 'bg-blush text-[#130004] shadow-[0_0_18px_rgba(246,203,212,0.45)]'
                    : isDay
                      ? 'text-[#6E3B49] hover:text-[#4A0F24] hover:bg-[#FFEAEE]'
                      : 'text-text-muted hover:text-white hover:bg-white/10'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: isCurr ? (isDay ? '#F6CBD4' : '#130004') : item.accent,
                    boxShadow: isCurr ? 'none' : `0 0 8px ${item.accent}`,
                  }}
                />
                <span>{item.shortName}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
