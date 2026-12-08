import { useEffect, useState } from 'react';
import {
  Bot,
  BookOpen,
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  Info,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sliders,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AppView, HotspotInfo, Language, ModalityData } from '../types';
import { UI_COPY } from '../data/modalities';
import { ThreeViewport, CameraCommand } from './ThreeViewport';
import { BrainSliceCanvas } from './BrainSliceCanvas';

interface ModuleViewer3DProps {
  modality: ModalityData;
  language: Language;
  onToggleLanguage: () => void;
  stageNumber: number;
  onStageChange: (stage: number) => void;
  onNavigate: (view: AppView) => void;
  initialTimeBanner?: string | null;
}

export function ModuleViewer3D({
  modality,
  language,
  onToggleLanguage,
  stageNumber,
  onStageChange,
  onNavigate,
  initialTimeBanner,
}: ModuleViewer3DProps) {
  const t = UI_COPY[language];
  const currentStage =
    modality.stages[Math.min(Math.max(stageNumber - 1, 0), modality.stages.length - 1)];

  const [accuracyOpen, setAccuracyOpen] = useState(false);
  const [selectedHotspot, setSelectedHotspot] = useState<HotspotInfo | null>(null);
  const [tutorOpen, setTutorOpen] = useState(true);
  const [tutorLevel, setTutorLevel] = useState<'y1' | 'y4'>('y1');
  const [isPlaying, setIsPlaying] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [scrubPercent, setScrubPercent] = useState(currentStage.timelinePercent);
  const [cameraCommand, setCameraCommand] = useState<{ type: CameraCommand; seq: number }>({
    type: null,
    seq: 0,
  });

  const [activeLayers, setActiveLayers] = useState<Record<string, boolean>>({
    housing: true,
    primary: true,
    waves: true,
    protons: true,
  });

  useEffect(() => {
    setScrubPercent(currentStage.timelinePercent);
    setSelectedHotspot(null);
  }, [modality.id, stageNumber, currentStage.timelinePercent]);

  // Scrub playback timer
  useEffect(() => {
    if (!isPlaying) return;
    const interval = window.setInterval(() => {
      setScrubPercent((prev) => (prev >= 100 ? 0 : +(prev + 0.5 * speedMultiplier).toFixed(1)));
    }, 250);
    return () => window.clearInterval(interval);
  }, [isPlaying, speedMultiplier]);

  const toggleLayer = (id: string) => {
    setActiveLayers((prev) => ({ ...prev, [id]: prev[id] === false }));
  };

  const triggerCam = (type: CameraCommand) => {
    setCameraCommand((prev) => ({ type, seq: prev.seq + 1 }));
  };

  const formattedCurrentTime = (() => {
    const totalSec = Math.round((scrubPercent / 100) * 50);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  })();

  const hotspotColorMap = {
    primary: 'border-[#8aebff]/70 text-[#8aebff]',
    'rf-orange': 'border-[#F97316]/70 text-[#F97316]',
    tertiary: 'border-[#6af2de]/70 text-[#6af2de]',
  };

  const hotspotDotMap = {
    primary: 'bg-[#22d3ee]',
    'rf-orange': 'bg-[#F97316]',
    tertiary: 'bg-[#6af2de]',
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0f131d] text-[#dfe2f0]">
      {/* Top Navigation Bar with Breadcrumb & Fidelity Controls */}
      <header className="sticky top-0 z-50 w-full bg-[#0F172A]/85 backdrop-blur-md border-b border-[#3c494c]/30 shadow-lg">
        <div className="flex items-center justify-between w-full px-4 sm:px-6 py-3 max-w-full mx-auto gap-4">
          {/* Left: Brand + Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="flex items-center gap-2.5 shrink-0 group cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-[#22d3ee]/20 border border-[#8aebff]/40 flex items-center justify-center text-[#8aebff]">
                <Box className="w-4 h-4" />
              </div>
              <span className="font-display text-lg sm:text-xl text-[#dfe2f0] font-bold tracking-tight whitespace-nowrap">
                MedImaging3D
              </span>
            </button>

            <div className="hidden md:flex items-center gap-2 text-[#bbc9cd] text-xs truncate">
              <span className="text-[#859397]">/</span>
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="hover:text-[#dfe2f0] transition-colors cursor-pointer"
              >
                {t.navModalities}
              </button>
              <span className="text-[#859397]">/</span>
              <span className="font-medium">{modality.shortName}</span>
              <span className="text-[#859397]">/</span>
              <span className="text-[#8aebff] font-medium truncate">
                {currentStage.name[language]}
              </span>
            </div>
          </div>

          {/* Right: Educational Model Info, How accurate is this?, EN/BM, Profile */}
          <div className="flex items-center gap-2.5 shrink-0 relative">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 text-[#bbc9cd] font-mono-label text-[11px]">
              <Info className="w-3.5 h-3.5 text-[#8aebff]" />
              <span>{t.educationalModel}</span>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setAccuracyOpen((prev) => !prev)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A]/80 border border-[#3c494c]/60 text-[#dfe2f0] hover:bg-[#262a34]/60 transition-all duration-200 active:scale-95 font-mono-label text-[11px] cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck className="w-4 h-4 text-[#6af2de]" />
                <span className="hidden lg:inline">{t.howAccurate}</span>
              </button>

              {accuracyOpen && (
                <div className="absolute right-0 mt-2 w-80 p-4 rounded-xl bg-[#0F172A]/95 backdrop-blur-xl border border-[#3c494c]/80 shadow-2xl z-50">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="font-display text-sm font-semibold text-[#dfe2f0]">
                      {t.modelFidelityTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAccuracyOpen(false)}
                      className="text-[#bbc9cd] hover:text-[#dfe2f0]"
                      aria-label="Close"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#bbc9cd] leading-relaxed mb-3">
                    {modality.fidelitySummary[language]}
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t border-[#3c494c]/40 font-mono-label text-[11px] text-[#8aebff]">
                    <span>UniKL BMI • BMET Curriculum</span>
                    <span>{modality.shortName}</span>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleLanguage}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#262a34]/70 border border-[#3c494c]/60 text-[#dfe2f0] hover:border-[#8aebff]/60 transition-all duration-200 active:scale-95 font-mono-label text-xs cursor-pointer whitespace-nowrap"
            >
              <span className={language === 'en' ? 'text-[#8aebff] font-semibold' : 'text-[#bbc9cd]'}>
                EN
              </span>
              <span className="text-[#859397]">/</span>
              <span className={language === 'bm' ? 'text-[#8aebff] font-semibold' : 'text-[#bbc9cd]'}>
                BM
              </span>
            </button>

            <div
              title="UniKL BMI BMET Student Profile Avatar"
              className="w-8 h-8 rounded-full bg-[#31353f] border border-[#8aebff]/50 flex items-center justify-center text-[#8aebff] font-mono-label text-xs"
            >
              BM
            </div>
          </div>
        </div>
      </header>

      {/* Main Workspace: 3-Column Split Layout */}
      <main className="flex-1 flex flex-col lg:flex-row w-full max-w-full mx-auto overflow-hidden">
        {/* Left Rail: 7-Stage Vertical Stepper */}
        <aside className="w-full lg:w-64 shrink-0 bg-[#0F172A]/75 backdrop-blur-md border-b lg:border-b-0 lg:border-r border-[#3c494c]/40 flex flex-col justify-between p-4 z-30">
          <div>
            <div className="flex items-center justify-between mb-4 px-2">
              <span className="font-mono-label text-[11px] text-[#bbc9cd] uppercase tracking-wider">
                {modality.shortName} {language === 'en' ? 'Module' : 'Modul'}
              </span>
              <span className="font-mono-label text-xs text-[#8aebff] tabular-nums">
                {stageNumber} / 7
              </span>
            </div>

            <nav aria-label="Module Stages" className="space-y-1">
              {modality.stages.map((st) => {
                const isActive = st.stageNumber === stageNumber;
                const isCompleted = st.stageNumber < stageNumber;
                return (
                  <button
                    key={st.stageNumber}
                    type="button"
                    onClick={() => onStageChange(st.stageNumber)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-200 cursor-pointer ${
                      isActive
                        ? 'bg-[#22d3ee]/15 border border-[#8aebff]/40 text-[#8aebff] font-semibold'
                        : 'text-[#bbc9cd] hover:bg-[#262a34]/40 hover:text-[#dfe2f0]'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-mono-label text-[11px] shrink-0 ${
                        isActive
                          ? 'bg-[#22d3ee] text-[#001f25]'
                          : isCompleted
                          ? 'bg-[#10B981]/20 text-[#10B981]'
                          : 'bg-[#31353f] text-[#bbc9cd]'
                      }`}
                    >
                      {isCompleted ? <Check className="w-3.5 h-3.5" /> : st.stageNumber}
                    </span>
                    <span className="text-xs truncate">{st.name[language]}</span>
                  </button>
                );
              })}
            </nav>

            {/* Quick deep-links to Interactive Lab or Assessment */}
            {stageNumber === 5 && (
              <button
                type="button"
                onClick={() => onNavigate('lab')}
                className="mt-4 w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#22d3ee]/20 border border-[#22d3ee]/50 text-[#8aebff] font-mono-label text-xs font-semibold hover:bg-[#22d3ee] hover:text-[#001f25] transition-colors cursor-pointer"
              >
                <Sliders className="w-4 h-4" />
                <span>{language === 'en' ? 'Open Full Parameter Lab' : 'Buka Makmal Parameter'}</span>
              </button>
            )}
            {stageNumber === 7 && (
              <button
                type="button"
                onClick={() => onNavigate('quiz')}
                className="mt-4 w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#22d3ee]/20 border border-[#22d3ee]/50 text-[#8aebff] font-mono-label text-xs font-semibold hover:bg-[#22d3ee] hover:text-[#001f25] transition-colors cursor-pointer"
              >
                <span>{language === 'en' ? 'Start 5-Question Quiz' : 'Mula Kuiz 5 Soalan'}</span>
              </button>
            )}
          </div>

          {/* Previous / Next Buttons */}
          <div className="mt-6 pt-4 border-t border-[#3c494c]/40 flex items-center gap-2">
            <button
              type="button"
              disabled={stageNumber <= 1}
              onClick={() => onStageChange(Math.max(1, stageNumber - 1))}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#262a34]/60 border border-[#3c494c]/60 text-[#dfe2f0] hover:bg-[#31353f] disabled:opacity-40 transition-all duration-200 active:scale-95 font-mono-label text-xs cursor-pointer"
            >
              <span>← {t.prev}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (stageNumber === 7) {
                  onNavigate('quiz');
                } else {
                  onStageChange(stageNumber + 1);
                }
              }}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#22d3ee] text-[#001f25] hover:bg-[#8aebff] transition-all duration-200 active:scale-95 font-mono-label text-xs font-semibold cursor-pointer"
            >
              <span>{stageNumber === 7 ? 'Quiz' : t.next} →</span>
            </button>
          </div>
        </aside>

        {/* Centre (60% width on desktop): Dark 3D WebGL Viewport */}
        <section className="relative w-full lg:w-[58%] min-h-[440px] lg:min-h-[600px] bg-[#0a0e17] flex flex-col justify-between overflow-hidden">
          <div className="absolute inset-0">
            <ThreeViewport
              modalityId={modality.id}
              activeLayers={activeLayers}
              isPlaying={isPlaying}
              speedMultiplier={speedMultiplier}
              scrubPercent={scrubPercent}
              focusTarget={selectedHotspot ? selectedHotspot.focusPoint : null}
              cameraCommand={cameraCommand}
            />
          </div>

          {/* Top-Left: Persistent Scale Indicator & Top-Right: Camera Controls */}
          <div className="relative z-10 flex items-center justify-between p-4 pointer-events-none">
            <div className="pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0F172A]/85 border border-[#3c494c]/60 shadow-lg">
              <span className="font-mono-label text-[11px] text-[#dfe2f0]">
                {modality.scaleLabel[language]}
              </span>
              {initialTimeBanner && (
                <span className="text-[11px] font-mono-label text-[#10B981] ml-1">
                  · {initialTimeBanner}
                </span>
              )}
            </div>

            <div className="pointer-events-auto flex items-center gap-1 p-1 rounded-xl bg-[#0F172A]/85 border border-[#3c494c]/60 shadow-lg">
              <button
                type="button"
                onClick={() => triggerCam('orbit')}
                title="Toggle Auto-Orbit"
                className="p-1.5 rounded-lg text-[#8aebff] bg-[#22d3ee]/15 hover:bg-[#22d3ee]/25 transition-colors cursor-pointer"
              >
                <Box className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => triggerCam('zoomIn')}
                title="Zoom In"
                className="p-1.5 rounded-lg text-[#bbc9cd] hover:text-[#dfe2f0] hover:bg-[#262a34]/50 transition-colors cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => triggerCam('zoomOut')}
                title="Zoom Out"
                className="p-1.5 rounded-lg text-[#bbc9cd] hover:text-[#dfe2f0] hover:bg-[#262a34]/50 transition-colors cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedHotspot(null);
                  triggerCam('reset');
                }}
                title="Reset Camera"
                className="p-1.5 rounded-lg text-[#bbc9cd] hover:text-[#dfe2f0] hover:bg-[#262a34]/50 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Interactive 3D Hotspots */}
          <div className="relative z-10 flex-1 w-full pointer-events-none">
            {modality.hotspots.map((hs) => {
              const isSelected = selectedHotspot?.id === hs.id;
              return (
                <button
                  key={hs.id}
                  type="button"
                  onClick={() => setSelectedHotspot(isSelected ? null : hs)}
                  style={{ top: `${hs.topPercent}%`, left: `${hs.leftPercent}%` }}
                  className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0F172A]/90 border shadow-lg hover:scale-105 transition-all cursor-pointer ${
                    hotspotColorMap[hs.color]
                  } ${isSelected ? 'ring-2 ring-white/40 scale-105' : ''}`}
                >
                  <span className={`w-2 h-2 rounded-full ${hotspotDotMap[hs.color]}`} />
                  <span className="font-mono-label text-[11px] whitespace-nowrap">
                    {hs.label[language]}
                  </span>
                </button>
              );
            })}

            {selectedHotspot && (
              <div className="pointer-events-auto absolute bottom-4 left-4 max-w-xs p-3.5 rounded-xl bg-[#0F172A]/95 border border-[#3c494c]/80 shadow-2xl">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-display text-sm font-semibold text-[#8aebff]">
                    {selectedHotspot.label[language]}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedHotspot(null)}
                    className="text-[#bbc9cd] hover:text-[#dfe2f0] cursor-pointer"
                    aria-label="Close hotspot callout"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-[#bbc9cd] leading-relaxed">
                  {selectedHotspot.description[language]}
                </p>
              </div>
            )}
          </div>

          {/* Bottom-Left Legend Strip */}
          <div className="relative z-10 px-4 pb-3 flex flex-wrap items-center gap-2.5 pointer-events-none">
            {modality.legendItems.map((item) => (
              <div
                key={item.label}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0F172A]/85 border border-[#3c494c]/50 font-mono-label text-[11px] text-[#bbc9cd]"
              >
                <span className={`w-2 h-2 rounded-full ${hotspotDotMap[item.color]}`} />
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Right Panel: 2D Diagnostic Output + Physics Principle + Collapsible AI Tutor */}
        <aside className="w-full lg:flex-1 bg-[#171c25]/95 border-t lg:border-t-0 lg:border-l border-[#3c494c]/40 flex flex-col justify-between overflow-y-auto">
          <div className="p-4 space-y-4">
            {/* Top Pane: Synchronised 2D Slice & Relaxation Curves */}
            <div className="rounded-xl bg-[#0F172A]/75 border border-[#3c494c]/60 p-3.5 shadow-lg">
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono-label text-xs text-[#dfe2f0] uppercase tracking-wider">
                  {t.diagnosticOutput}
                </span>
                <span className="font-mono-label text-[11px] text-[#8aebff]">{t.synced}</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="relative rounded-lg overflow-hidden bg-[#0a0e17] border border-[#3c494c]/40 aspect-square">
                  <BrainSliceCanvas
                    modalityId={modality.id}
                    tr={3200}
                    te={95}
                    flipAngle={90}
                  />
                  <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#0F172A]/85 font-mono-label text-[10px] text-[#dfe2f0]">
                    {modality.id === 'mri' ? 'Axial T2' : modality.shortName}
                  </span>
                </div>

                {/* Signal / Relaxation Curves */}
                <div className="rounded-lg bg-[#0a0e17] border border-[#3c494c]/40 p-2.5 flex flex-col justify-between">
                  <div className="flex items-center justify-between font-mono-label text-[11px]">
                    <span className="text-[#8aebff]">
                      {modality.id === 'mri' ? 'T1' : 'Signal'}
                    </span>
                    <span className="text-[#F97316]">
                      {modality.id === 'mri' ? 'T2' : 'Noise'}
                    </span>
                  </div>
                  <div className="flex-1 flex items-end gap-1.5 py-2">
                    <div className="flex-1 bg-[#22d3ee]/30 rounded-t h-[35%] border-t-2 border-[#8aebff]" />
                    <div className="flex-1 bg-[#22d3ee]/40 rounded-t h-[58%] border-t-2 border-[#8aebff]" />
                    <div className="flex-1 bg-[#22d3ee]/50 rounded-t h-[76%] border-t-2 border-[#8aebff]" />
                    <div className="flex-1 bg-[#22d3ee]/60 rounded-t h-[90%] border-t-2 border-[#8aebff]" />
                    <div className="flex-1 bg-[#F97316]/50 rounded-t h-[82%] border-t-2 border-[#F97316]" />
                    <div className="flex-1 bg-[#F97316]/40 rounded-t h-[54%] border-t-2 border-[#F97316]" />
                    <div className="flex-1 bg-[#F97316]/30 rounded-t h-[30%] border-t-2 border-[#F97316]" />
                  </div>
                  <div className="flex items-center justify-between font-mono-label text-[10px] text-[#bbc9cd] tabular-nums">
                    <span>0 ms</span>
                    <span>1000 ms</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Middle Pane: Plain-Language Explanation */}
            <div className="rounded-xl bg-[#0F172A]/75 border border-[#3c494c]/60 p-4 shadow-lg">
              <div className="flex items-center gap-2 mb-2">
                <BookOpen className="w-4 h-4 text-[#8aebff]" />
                <h2 className="font-display text-base font-semibold text-[#dfe2f0]">
                  {currentStage.explanationTitle[language]}
                </h2>
              </div>
              <p className="text-sm text-[#bbc9cd] leading-relaxed">
                {currentStage.explanationBody[language]}
              </p>
            </div>
          </div>

          {/* Bottom Pane: Collapsible AI Tutor Drawer */}
          <div className="border-t border-[#3c494c]/50 bg-[#0F172A]/90">
            <button
              type="button"
              onClick={() => setTutorOpen((prev) => !prev)}
              className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-[#262a34]/40 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4 text-[#6af2de]" />
                <span className="font-display text-base font-semibold text-[#dfe2f0]">
                  {t.aiTutor}
                </span>
              </div>
              {tutorOpen ? (
                <ChevronUp className="w-4 h-4 text-[#bbc9cd]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#bbc9cd]" />
              )}
            </button>

            {tutorOpen && (
              <div className="px-4 pb-4 space-y-3">
                <div className="flex items-center justify-between gap-2 p-1 rounded-lg bg-[#0a0e17] border border-[#3c494c]/50">
                  <button
                    type="button"
                    onClick={() => setTutorLevel('y1')}
                    className={`flex-1 py-1.5 px-2 rounded-md font-mono-label text-[11px] transition-all cursor-pointer whitespace-nowrap ${
                      tutorLevel === 'y1'
                        ? 'bg-[#22d3ee] text-[#001f25] font-semibold'
                        : 'text-[#bbc9cd] hover:text-[#dfe2f0]'
                    }`}
                  >
                    {t.year1Btn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTutorLevel('y4')}
                    className={`flex-1 py-1.5 px-2 rounded-md font-mono-label text-[11px] transition-all cursor-pointer whitespace-nowrap ${
                      tutorLevel === 'y4'
                        ? 'bg-[#22d3ee] text-[#001f25] font-semibold'
                        : 'text-[#bbc9cd] hover:text-[#dfe2f0]'
                    }`}
                  >
                    {t.year4Btn}
                  </button>
                </div>

                <div className="p-3 rounded-lg bg-[#0a0e17]/85 border border-[#3c494c]/40 text-xs text-[#bbc9cd] leading-relaxed">
                  {tutorLevel === 'y1'
                    ? currentStage.tutorYear1[language]
                    : currentStage.tutorYear4[language]}
                </div>

                <p className="font-mono-label text-[10px] text-[#859397] flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.tutorDisclaimer}</span>
                </p>
              </div>
            )}
          </div>
        </aside>
      </main>

      {/* Bottom Control Bar: Timeline Player & Layer Toggles */}
      <footer className="sticky bottom-0 z-40 w-full bg-[#0F172A]/90 backdrop-blur-xl border-t border-[#3c494c]/50 px-4 sm:px-6 py-3">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 max-w-full mx-auto">
          {/* Left: Play/Pause, Scrub Bar, Speed Selector */}
          <div className="flex items-center gap-3 w-full md:w-1/2">
            <button
              type="button"
              aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
              onClick={() => setIsPlaying((prev) => !prev)}
              className="w-9 h-9 rounded-full bg-[#22d3ee] text-[#001f25] flex items-center justify-center hover:bg-[#8aebff] transition-all active:scale-95 shrink-0 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>

            <div className="flex-1 flex flex-col gap-1">
              <input
                type="range"
                min={0}
                max={100}
                value={scrubPercent}
                onChange={(e) => {
                  setIsPlaying(false);
                  setScrubPercent(Number(e.target.value));
                }}
                aria-label="Animation timeline scrubber"
                className="w-full lab-slider"
              />
              <div className="flex items-center justify-between font-mono-label text-[11px] text-[#bbc9cd] tabular-nums">
                <span>{formattedCurrentTime}</span>
                <span className="text-[#8aebff] truncate px-2">{currentStage.name[language]}</span>
                <span>00:50</span>
              </div>
            </div>

            <div className="flex items-center gap-1 bg-[#0a0e17] p-1 rounded-lg border border-[#3c494c]/50 shrink-0">
              {[0.25, 0.5, 1, 2].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setSpeedMultiplier(spd)}
                  className={`px-2 py-0.5 rounded font-mono-label text-[11px] cursor-pointer transition-colors ${
                    speedMultiplier === spd
                      ? 'bg-[#22d3ee] text-[#001f25] font-semibold'
                      : 'text-[#bbc9cd] hover:text-[#dfe2f0]'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>

          {/* Right: 3D Layer Toggles */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
            {modality.layers.map((layer) => {
              const isOn = activeLayers[layer.id] !== false;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => toggleLayer(layer.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-mono-label text-[11px] transition-all cursor-pointer whitespace-nowrap ${
                    layer.colorClass
                  } ${isOn ? 'opacity-100' : 'opacity-40'}`}
                >
                  <span className={`w-2 h-2 rounded-full ${layer.dotColorClass}`} />
                  <span>{layer.label[language]}</span>
                </button>
              );
            })}
          </div>
        </div>
      </footer>
    </div>
  );
}
