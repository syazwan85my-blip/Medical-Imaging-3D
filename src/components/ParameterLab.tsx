import { useEffect, useState } from 'react';
import { AlertTriangle, Info, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { Language, ModalityId } from '../types';
import { MODALITIES, UI_COPY } from '../data/modalities';
import { LAB_CONFIGS, LabValues } from '../data/labConfigs';
import { BrainSliceCanvas } from './BrainSliceCanvas';

interface ParameterLabProps {
  modalityId: ModalityId;
  onSelectModality: (id: ModalityId) => void;
  language: Language;
  onChallengeComplete: (modalityId: ModalityId) => void;
}

function getDefaults(id: ModalityId): LabValues {
  const cfg = LAB_CONFIGS[id];
  return {
    p1: cfg.sliders[0].defaultVal,
    p2: cfg.sliders[1].defaultVal,
    p3: cfg.sliders[2].defaultVal,
    a1: false,
    a2: false,
    a3: false,
  };
}

export function ParameterLab({
  modalityId,
  onSelectModality,
  language,
  onChallengeComplete,
}: ParameterLabProps) {
  const t = UI_COPY[language];
  const config = LAB_CONFIGS[modalityId] || LAB_CONFIGS.mri;

  const [vals, setVals] = useState<LabValues>(() => getDefaults(modalityId));
  const [challengeSubmitted, setChallengeSubmitted] = useState(false);

  // Sync lab defaults whenever the active modality changes
  useEffect(() => {
    setVals(getDefaults(modalityId));
    setChallengeSubmitted(false);
  }, [modalityId]);

  const readouts = config.getReadouts(vals, language);
  const badgeText = config.getBadge(vals, language);
  const meterStatus = config.getMeterStatus(vals, language);
  const challengeScore = config.getChallengeScore(vals);

  const handleReset = () => {
    setVals({
      p1: config.sliders[0].resetVal,
      p2: config.sliders[1].resetVal,
      p3: config.sliders[2].resetVal,
      a1: false,
      a2: false,
      a3: false,
    });
    setChallengeSubmitted(false);
  };

  const handleOptimal = () => {
    setVals({
      p1: config.sliders[0].optimalVal,
      p2: config.sliders[1].optimalVal,
      p3: config.sliders[2].optimalVal,
      a1: false,
      a2: false,
      a3: false,
    });
    setChallengeSubmitted(false);
  };

  const handleSubmitChallenge = () => {
    setChallengeSubmitted(true);
    if (challengeScore >= 90) {
      onChallengeComplete(modalityId);
    }
  };

  const renderMechanismVisual = () => {
    if (modalityId === 'mri') {
      return (
        <div className="relative w-56 h-56 flex items-center justify-center">
          <div className="absolute inset-y-2 w-0.5 bg-[#3c494c]/70" />
          <span className="absolute top-0 font-mono-label text-[11px] text-[#bbc9cd]">
            B₀ (+Z)
          </span>
          <div className="absolute inset-x-2 h-0.5 bg-[#3c494c]/70" />
          <span className="absolute right-0 top-1/2 -translate-y-5 font-mono-label text-[11px] text-[#6af2de]">
            M_xy
          </span>
          <div
            className="w-40 h-40 rounded-full border border-dashed border-[#8aebff]/45 flex items-center justify-center transition-transform duration-300"
            style={{
              transform: `rotateX(65deg) scale(${0.6 + (vals.p3 / 90) * 0.4})`,
            }}
          >
            <div className="w-28 h-28 rounded-full border border-[#F97316]/40" />
          </div>
          <div
            className="absolute bottom-1/2 left-1/2 w-1 h-24 bg-gradient-to-t from-[#F97316] to-[#8aebff] origin-bottom rounded-full transition-transform duration-200"
            style={{ transform: `translateX(-50%) rotate(${vals.p3}deg)` }}
          >
            <div className="w-3 h-3 rounded-full bg-[#8aebff] -ml-1 -mt-1 shadow-[0_0_12px_rgba(138,235,255,0.8)]" />
          </div>
        </div>
      );
    }

    if (modalityId === 'ct') {
      const pitchScale = Math.max(0.6, Math.min(1.3, vals.p3));
      return (
        <svg viewBox="0 0 240 200" className="w-60 h-52">
          <circle cx="120" cy="100" r="78" fill="none" stroke="#3c494c" strokeWidth="8" />
          <circle cx="120" cy="100" r="64" fill="none" stroke="#22d3ee" strokeOpacity="0.45" strokeDasharray="6 4" strokeWidth="2" />
          <polygon points="120,28 74,148 166,148" fill="#22d3ee" fillOpacity={0.14 + (vals.p2 / 400) * 0.25} />
          <circle cx="120" cy="100" r="24" fill="#171c25" stroke="#6af2de" strokeWidth="2" />
          <circle cx="120" cy="28" r="7" fill="#F97316" />
          <path d="M 70 150 Q 120 178, 170 150" fill="none" stroke="#6af2de" strokeWidth="5" strokeLinecap="round" />
          <text x="120" y="192" textAnchor="middle" fill="#8aebff" fontSize="11" className="font-mono-label">
            Pitch = {pitchScale.toFixed(1)} • {vals.p1} kVp
          </text>
        </svg>
      );
    }

    if (modalityId === 'us') {
      const freqNorm = (vals.p1 - 2) / 13;
      const waveSpacing = 26 - freqNorm * 14;
      return (
        <svg viewBox="0 0 240 200" className="w-60 h-52">
          <rect x="82" y="18" width="76" height="24" rx="5" fill="#262a34" stroke="#8aebff" strokeWidth="1.5" />
          <rect x="88" y="42" width="64" height="6" fill="#22d3ee" />
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              d={`M ${95 - i * 10} ${56 + i * waveSpacing} Q 120 ${70 + i * waveSpacing}, ${145 + i * 10} ${56 + i * waveSpacing}`}
              fill="none"
              stroke={i % 2 === 0 ? '#6af2de' : '#22d3ee'}
              strokeOpacity={0.9 - i * 0.14}
              strokeWidth="2.5"
            />
          ))}
          <text x="120" y="190" textAnchor="middle" fill="#8aebff" fontSize="11" className="font-mono-label">
            {vals.p1} MHz • Depth {vals.p2} cm
          </text>
        </svg>
      );
    }

    if (modalityId === 'spect' || modalityId === 'pet') {
      return (
        <svg viewBox="0 0 240 200" className="w-60 h-52">
          <circle cx="120" cy="96" r="68" fill="none" stroke="#31353f" strokeWidth="14" />
          <circle cx="120" cy="96" r="68" fill="none" stroke="#6af2de" strokeDasharray="10 6" strokeWidth="3" />
          <line x1="66" y1="54" x2="174" y2="138" stroke="#22d3ee" strokeWidth="2.5" strokeDasharray="4 3" />
          <circle cx="120" cy="96" r="10" fill="#F97316" />
          <circle cx="66" cy="54" r="5" fill="#8aebff" />
          <circle cx="174" cy="138" r="5" fill="#8aebff" />
          <text x="120" y="190" textAnchor="middle" fill="#8aebff" fontSize="11" className="font-mono-label">
            {config.mechanismBadge}
          </text>
        </svg>
      );
    }

    // X-ray / Fluoro / Mammo / DEXA tube & beam physics diagram
    return (
      <svg viewBox="0 0 240 200" className="w-60 h-52">
        <rect x="44" y="26" width="152" height="44" rx="18" fill="#171c25" stroke="#3c494c" strokeWidth="2" />
        <rect x="58" y="42" width="18" height="12" rx="2" fill="#8aebff" />
        <line x1="76" y1="48" x2="152" y2="48" stroke="#22d3ee" strokeWidth="3" />
        <ellipse cx="158" cy="48" rx="8" ry="16" fill="#F97316" />
        <polygon points="158,64 90,164 198,164" fill="#22d3ee" fillOpacity="0.22" />
        <rect x="76" y="164" width="136" height="10" rx="3" fill="#6af2de" fillOpacity="0.7" />
        <text x="120" y="192" textAnchor="middle" fill="#8aebff" fontSize="11" className="font-mono-label">
          {vals.p1} {config.sliders[0].unit} • {config.mechanismBadge}
        </text>
      </svg>
    );
  };

  return (
    <main className="flex-1 p-4 md:p-6 space-y-5 overflow-x-hidden">
      {/* Modality Switcher Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {MODALITIES.map((mod) => {
          const isCurrent = mod.id === modalityId;
          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => onSelectModality(mod.id)}
              className={`px-3 py-1.5 rounded-lg font-mono-label text-xs whitespace-nowrap shrink-0 transition-all cursor-pointer border ${
                isCurrent
                  ? 'bg-[#22d3ee] text-[#001f25] border-[#8aebff] font-semibold'
                  : 'bg-[#0F172A]/75 text-[#bbc9cd] border-[#3c494c]/40 hover:text-[#dfe2f0] hover:border-[#8aebff]/40'
              }`}
            >
              {mod.shortName}
            </button>
          );
        })}
      </div>

      {/* Lab Module Top Bar */}
      <section className="bg-[#0F172A]/75 backdrop-blur-md border border-[#3c494c]/40 rounded-xl p-4 md:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-lg">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-2xl font-semibold text-[#dfe2f0]">
            {config.title[language]}
          </h1>
          <span className="font-mono-label text-xs text-[#8aebff]">{t.educationalModel}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2 rounded-lg bg-[#262a34]/75 border border-[#3c494c]/50 font-mono-label text-xs text-[#dfe2f0] hover:bg-[#31353f] transition-all duration-200 active:scale-95 flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.resetDefault}</span>
          </button>
          <button
            type="button"
            onClick={handleOptimal}
            className="px-4 py-2 rounded-lg bg-[#22d3ee] text-[#005763] font-mono-label text-xs font-semibold hover:bg-[#8aebff] transition-all duration-200 active:scale-95 flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            <span>{t.showOptimal}</span>
          </button>
        </div>
      </section>

      {/* Split-Screen Main Area: 3D Physical Process (Left) & Real-Time 2D Output (Right) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: 3D Physical Mechanism */}
        <div className="lg:col-span-6 bg-[#0F172A]/75 backdrop-blur-md border border-[#3c494c]/40 rounded-xl p-5 flex flex-col justify-between min-h-[360px] relative overflow-hidden">
          <div className="flex items-center justify-between z-10">
            <div>
              <p className="font-mono-label text-[11px] text-[#8aebff] uppercase tracking-wider">
                {config.mechanismSubtitle[language]}
              </p>
              <h2 className="font-display text-lg font-semibold text-[#dfe2f0]">
                {config.mechanismTitle[language]}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#22d3ee]" />
              <span className="font-mono-label text-xs text-[#bbc9cd]">
                {config.mechanismBadge}
              </span>
            </div>
          </div>

          <div className="relative flex-1 flex items-center justify-center my-4">
            {renderMechanismVisual()}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#3c494c]/30 z-10">
            {readouts.map((r) => (
              <div key={r.label.en} className="bg-[#0a0e17]/75 rounded-lg p-2.5">
                <p className="font-mono-label text-[11px] text-[#bbc9cd]">{r.label[language]}</p>
                <p className={`font-mono-label text-sm font-semibold tabular-nums ${r.colorClass}`}>
                  {r.value}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Real-Time 2D Output */}
        <div className="lg:col-span-6 bg-[#0F172A]/75 backdrop-blur-md border border-[#3c494c]/40 rounded-xl p-5 flex flex-col justify-between min-h-[360px]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <p className="font-mono-label text-[11px] text-[#6af2de]">
                {config.outputSubtitle[language]}
              </p>
              <h2 className="font-display text-lg font-semibold text-[#dfe2f0]">
                {config.outputTitle[language]}
              </h2>
            </div>
            <div className="px-3 py-1 rounded-full bg-[#47d5c2]/20 border border-[#6af2de]/40 font-mono-label text-xs text-[#6af2de]">
              {badgeText}
            </div>
          </div>

          <div className="relative flex-1 rounded-xl bg-[#0a0e17] border border-[#3c494c]/40 overflow-hidden flex items-center justify-center min-h-[220px] p-2">
            <div className="w-56 h-56">
              <BrainSliceCanvas modalityId={modalityId} labVals={vals} />
            </div>
          </div>

          {/* SNR / CNR / Dose Educational Meter */}
          <div className="mt-4 pt-3 border-t border-[#3c494c]/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono-label text-[11px] text-[#bbc9cd]">
                {language === 'en'
                  ? 'SNR / CNR / Dose Educational Meter'
                  : 'Meter Pendidikan SNR / CNR / Dos'}
              </span>
              <span className={`font-mono-label text-[11px] ${meterStatus.color}`}>
                {meterStatus.label}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="h-2 rounded-full bg-[#10B981]/80" />
              <div className={`h-2 rounded-full ${meterStatus.midOpacity}`} />
              <div className={`h-2 rounded-full ${meterStatus.highOpacity}`} />
            </div>
          </div>
        </div>
      </section>

      {/* Control Panel & Artifact Simulator */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Glassmorphic Sliders */}
        <div className="lg:col-span-7 bg-[#0F172A]/75 backdrop-blur-md border border-[#3c494c]/40 rounded-xl p-5 space-y-5">
          <h3 className="font-display text-lg font-semibold text-[#dfe2f0]">
            {language === 'en' ? 'Acquisition Parameters' : 'Parameter Pemerolehan'}
          </h3>

          {config.sliders.map((slider) => {
            const val = vals[slider.id];
            const valColor = slider.accent === 'rf-orange' ? 'text-[#F97316]' : 'text-[#8aebff]';
            return (
              <div key={slider.id} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <label
                      className="font-mono-label text-xs text-[#dfe2f0]"
                      htmlFor={`slider-${slider.id}`}
                    >
                      {slider.label[language]}
                    </label>
                    <span title={slider.tooltip[language]}>
                      <Info className="w-3.5 h-3.5 text-[#bbc9cd] cursor-help" />
                    </span>
                  </div>
                  <span className={`font-mono-label text-xs tabular-nums ${valColor}`}>
                    {val}
                    {slider.unit ? ` ${slider.unit}` : ''}
                  </span>
                </div>
                <input
                  id={`slider-${slider.id}`}
                  type="range"
                  min={slider.min}
                  max={slider.max}
                  step={slider.step}
                  value={val}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    setVals((prev) => ({ ...prev, [slider.id]: num }));
                    setChallengeSubmitted(false);
                  }}
                  className="w-full lab-slider"
                />
                <p className="text-xs text-[#bbc9cd]">{slider.description[language]}</p>
              </div>
            );
          })}
        </div>

        {/* Artifact Simulator */}
        <div className="lg:col-span-5 bg-[#0F172A]/75 backdrop-blur-md border border-[#3c494c]/40 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-[#dfe2f0]">
              {language === 'en' ? 'Artifact Simulator' : 'Simulator Artifak'}
            </h3>
            <AlertTriangle className="w-5 h-5 text-[#F59E0B]" />
          </div>
          <p className="text-xs text-[#bbc9cd]">{config.artifactIntro[language]}</p>

          <div className="space-y-3 pt-1">
            {(['a1', 'a2', 'a3'] as const).map((key, idx) => (
              <label
                key={key}
                className="flex items-center justify-between p-3 rounded-lg bg-[#0a0e17]/75 border border-[#3c494c]/40 cursor-pointer hover:border-[#8aebff]/40 transition-colors"
              >
                <span className="font-mono-label text-xs text-[#dfe2f0]">
                  {config.artifacts[idx][language]}
                </span>
                <input
                  type="checkbox"
                  checked={vals[key]}
                  onChange={(e) => setVals((prev) => ({ ...prev, [key]: e.target.checked }))}
                  className="w-4 h-4 rounded bg-[#262a34] border-[#859397] text-[#22d3ee] focus:ring-[#22d3ee]"
                />
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* Highlighted Challenge Mode Glass Card */}
      <section className="bg-[#0F172A]/75 backdrop-blur-md border border-[#8aebff]/40 rounded-xl p-5 shadow-lg space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#8aebff]" />
              <span className="font-mono-label text-[11px] text-[#8aebff] uppercase tracking-wider">
                {language === 'en' ? 'Challenge Mode • CLO 3' : 'Mod Cabaran • CLO 3'}
              </span>
            </div>
            <p className="font-display text-base sm:text-lg font-semibold text-[#dfe2f0]">
              {config.challengePrompt[language]}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSubmitChallenge}
            className="px-5 py-2.5 rounded-lg bg-[#22d3ee] text-[#005763] font-mono-label text-xs font-semibold hover:bg-[#8aebff] transition-all duration-200 active:scale-95 shrink-0 cursor-pointer whitespace-nowrap"
          >
            {t.challengeSubmit}
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-mono-label text-[11px] text-[#bbc9cd]">{t.liveAccuracy}</span>
            <span
              className={`font-mono-label text-xs tabular-nums ${
                challengeScore >= 90 ? 'text-[#10B981]' : 'text-[#F59E0B]'
              }`}
            >
              {challengeScore}% Match
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[#0a0e17] overflow-hidden">
            <div
              className="h-full bg-[#22d3ee] rounded-full transition-all duration-300"
              style={{ width: `${challengeScore}%` }}
            />
          </div>
          {challengeSubmitted && (
            <p
              className={`text-xs pt-1 ${
                challengeScore >= 90 ? 'text-[#6af2de]' : 'text-[#F59E0B]'
              }`}
            >
              {challengeScore >= 90
                ? language === 'en'
                  ? `Submission recorded (${challengeScore}% Match)! Optimal diagnostic parameters achieved.`
                  : `Penyerahan direkodkan (${challengeScore}% Padanan)! Parameter diagnostik optimum dicapai.`
                : `${
                    language === 'en' ? `Current score is ${challengeScore}%.` : `Skor semasa ialah ${challengeScore}%.`
                  } ${config.challengeHint[language]}`}
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
