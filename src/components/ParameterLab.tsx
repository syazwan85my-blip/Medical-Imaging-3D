import { useState } from 'react';
import { AlertTriangle, Info, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { Language } from '../types';
import { UI_COPY } from '../data/modalities';
import { BrainSliceCanvas } from './BrainSliceCanvas';

interface ParameterLabProps {
  language: Language;
  onChallengeComplete: () => void;
}

export function ParameterLab({ language, onChallengeComplete }: ParameterLabProps) {
  const t = UI_COPY[language];

  const [tr, setTr] = useState(3200);
  const [te, setTe] = useState(95);
  const [flipAngle, setFlipAngle] = useState(90);
  const [motionArtifact, setMotionArtifact] = useState(false);
  const [aliasingArtifact, setAliasingArtifact] = useState(false);
  const [metalArtifact, setMetalArtifact] = useState(false);
  const [challengeSubmitted, setChallengeSubmitted] = useState(false);

  const mxy = Math.round(Math.sin((flipAngle * Math.PI) / 180) * 100);
  const totalSec = Math.round((tr / 1000) * 51.5);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const scanTimeFormatted = `${mins}m ${String(secs).padStart(2, '0')}s`;

  const weightingLabel = (() => {
    if (tr >= 2000 && te >= 70) return language === 'en' ? 'T2-Weighted' : 'Pemberat T2';
    if (tr <= 800 && te <= 30) return language === 'en' ? 'T1-Weighted' : 'Pemberat T1';
    return language === 'en' ? 'Proton Density (PD)' : 'Ketumpatan Proton (PD)';
  })();

  // Live challenge accuracy calculation matching Stitch design logic
  const challengeScore = (() => {
    let score = 40;
    if (tr >= 2500 && tr <= 3500) score += 30;
    else if (tr >= 2000 && tr < 2500) score += 18;
    if (te >= 80 && te <= 120) score += 20;
    else if (te >= 70 && te < 80) score += 10;
    if (totalSec < 180) score += 10;
    return Math.min(100, score);
  })();

  // Educational SNR / CNR / SAR status
  const meterStatus = (() => {
    if (motionArtifact || aliasingArtifact || metalArtifact) {
      return {
        label: language === 'en' ? 'Artifact Degradation' : 'Degradasi Artifak',
        color: 'text-[#F59E0B]',
        midOpacity: 'bg-[#F59E0B]/85',
        highOpacity: 'bg-[#F43F5E]/40',
      };
    }
    if (te > 125 || flipAngle < 35) {
      return {
        label: language === 'en' ? 'Low SNR Warning' : 'Amaran SNR Rendah',
        color: 'text-[#F59E0B]',
        midOpacity: 'bg-[#F59E0B]/85',
        highOpacity: 'bg-[#F43F5E]/30',
      };
    }
    if (tr < 600 && flipAngle >= 80) {
      return {
        label: language === 'en' ? 'Elevated SAR Load' : 'Beban SAR Tinggi',
        color: 'text-[#F43F5E]',
        midOpacity: 'bg-[#F59E0B]/70',
        highOpacity: 'bg-[#F43F5E]/85',
      };
    }
    return {
      label: language === 'en' ? 'Optimal Balance' : 'Imbangan Optimum',
      color: 'text-[#10B981]',
      midOpacity: 'bg-[#F59E0B]/40',
      highOpacity: 'bg-[#F43F5E]/20',
    };
  })();

  const handleReset = () => {
    setTr(500);
    setTe(15);
    setFlipAngle(90);
    setMotionArtifact(false);
    setAliasingArtifact(false);
    setMetalArtifact(false);
    setChallengeSubmitted(false);
  };

  const handleOptimal = () => {
    setTr(3200);
    setTe(95);
    setFlipAngle(90);
    setMotionArtifact(false);
    setAliasingArtifact(false);
    setMetalArtifact(false);
    setChallengeSubmitted(false);
  };

  const handleSubmitChallenge = () => {
    setChallengeSubmitted(true);
    if (challengeScore >= 90) {
      onChallengeComplete();
    }
  };

  return (
    <main className="flex-1 p-4 md:p-6 space-y-6 overflow-x-hidden">
      {/* Lab Module Top Bar */}
      <section className="bg-[#0F172A]/75 backdrop-blur-md border border-[#3c494c]/40 rounded-xl p-4 md:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-lg">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-2xl font-semibold text-[#dfe2f0]">
            {language === 'en'
              ? 'MRI Interactive Parameter Lab'
              : 'Makmal Parameter Interaktif MRI'}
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

      {/* Split-Screen Main Area: 3D Physical Process (Left) & 2D Simulated Brain Slice (Right) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: 3D Physical Mechanism */}
        <div className="lg:col-span-6 bg-[#0F172A]/75 backdrop-blur-md border border-[#3c494c]/40 rounded-xl p-5 flex flex-col justify-between min-h-[360px] relative overflow-hidden">
          <div className="flex items-center justify-between z-10">
            <div>
              <p className="font-mono-label text-[11px] text-[#8aebff] uppercase tracking-wider">
                {language === 'en' ? '3D Physical Mechanism' : 'Mekanisme Fizikal 3D'}
              </p>
              <h2 className="font-display text-lg font-semibold text-[#dfe2f0]">
                {language === 'en'
                  ? 'Proton Precession & RF Flip Angle'
                  : 'Presesi Proton & Sudut Flip RF'}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#22d3ee]" />
              <span className="font-mono-label text-xs text-[#bbc9cd]">B₀ = 1.5 T</span>
            </div>
          </div>

          {/* Interactive Vector & Precession Cone Visualization */}
          <div className="relative flex-1 flex items-center justify-center my-4">
            <div className="relative w-56 h-56 flex items-center justify-center">
              {/* B0 Vertical Axis */}
              <div className="absolute inset-y-2 w-0.5 bg-[#3c494c]/70" />
              <span className="absolute top-0 font-mono-label text-[11px] text-[#bbc9cd]">
                B₀ (+Z)
              </span>

              {/* Transverse XY Plane */}
              <div className="absolute inset-x-2 h-0.5 bg-[#3c494c]/70" />
              <span className="absolute right-0 top-1/2 -translate-y-5 font-mono-label text-[11px] text-[#6af2de]">
                M_xy
              </span>

              {/* Precession Cone Rings */}
              <div
                className="w-40 h-40 rounded-full border border-dashed border-[#8aebff]/45 flex items-center justify-center transition-transform duration-300"
                style={{
                  transform: `rotateX(65deg) scale(${0.6 + (flipAngle / 90) * 0.4})`,
                }}
              >
                <div className="w-28 h-28 rounded-full border border-[#F97316]/40" />
              </div>

              {/* Flip Angle Vector */}
              <div
                className="absolute bottom-1/2 left-1/2 w-1 h-24 bg-gradient-to-t from-[#F97316] to-[#8aebff] origin-bottom rounded-full transition-transform duration-200"
                style={{ transform: `translateX(-50%) rotate(${flipAngle}deg)` }}
              >
                <div className="w-3 h-3 rounded-full bg-[#8aebff] -ml-1 -mt-1 shadow-[0_0_12px_rgba(138,235,255,0.8)]" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#3c494c]/30 z-10">
            <div className="bg-[#0a0e17]/75 rounded-lg p-2.5">
              <p className="font-mono-label text-[11px] text-[#bbc9cd]">
                {language === 'en' ? 'Flip Angle (α)' : 'Sudut Flip (α)'}
              </p>
              <p className="font-mono-label text-sm font-semibold text-[#F97316] tabular-nums">
                {flipAngle}°
              </p>
            </div>
            <div className="bg-[#0a0e17]/75 rounded-lg p-2.5">
              <p className="font-mono-label text-[11px] text-[#bbc9cd]">
                {language === 'en' ? 'M_xy Signal' : 'Isyarat M_xy'}
              </p>
              <p className="font-mono-label text-sm font-semibold text-[#8aebff] tabular-nums">
                {mxy}%
              </p>
            </div>
            <div className="bg-[#0a0e17]/75 rounded-lg p-2.5">
              <p className="font-mono-label text-[11px] text-[#bbc9cd]">
                {language === 'en' ? 'Scan Time' : 'Masa Imbasan'}
              </p>
              <p className="font-mono-label text-sm font-semibold text-[#6af2de] tabular-nums">
                {scanTimeFormatted}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Real-Time 2D Simulated Brain Slice */}
        <div className="lg:col-span-6 bg-[#0F172A]/75 backdrop-blur-md border border-[#3c494c]/40 rounded-xl p-5 flex flex-col justify-between min-h-[360px]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <p className="font-mono-label text-[11px] text-[#6af2de]">
                {language === 'en' ? 'Real-Time 2D Output' : 'Output 2D Masa Nyata'}
              </p>
              <h2 className="font-display text-lg font-semibold text-[#dfe2f0]">
                {language === 'en' ? 'Axial Brain MRI Slice' : 'Hirisan MRI Otak Paksi'}
              </h2>
            </div>
            <div className="px-3 py-1 rounded-full bg-[#47d5c2]/20 border border-[#6af2de]/40 font-mono-label text-xs text-[#6af2de]">
              {weightingLabel}
            </div>
          </div>

          <div className="relative flex-1 rounded-xl bg-[#0a0e17] border border-[#3c494c]/40 overflow-hidden flex items-center justify-center min-h-[220px] p-2">
            <div className="w-56 h-56">
              <BrainSliceCanvas
                modalityId="mri"
                tr={tr}
                te={te}
                flipAngle={flipAngle}
                motionArtifact={motionArtifact}
                aliasingArtifact={aliasingArtifact}
                metalArtifact={metalArtifact}
              />
            </div>
          </div>

          {/* SNR / CNR / SAR Educational Meter */}
          <div className="mt-4 pt-3 border-t border-[#3c494c]/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono-label text-[11px] text-[#bbc9cd]">
                {language === 'en'
                  ? 'SNR / CNR / SAR Educational Meter'
                  : 'Meter Pendidikan SNR / CNR / SAR'}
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

          {/* TR Slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <label className="font-mono-label text-xs text-[#dfe2f0]" htmlFor="trSlider">
                  TR (Repetition Time)
                </label>
                <span title="Controls T1 recovery. Long TR (>2000 ms) minimizes T1 weighting and increases scan time.">
                  <Info className="w-3.5 h-3.5 text-[#bbc9cd] cursor-help" />
                </span>
              </div>
              <span className="font-mono-label text-xs text-[#8aebff] tabular-nums">{tr} ms</span>
            </div>
            <input
              id="trSlider"
              type="range"
              min={100}
              max={5000}
              step={50}
              value={tr}
              onChange={(e) => {
                setTr(Number(e.target.value));
                setChallengeSubmitted(false);
              }}
              className="w-full lab-slider"
            />
            <p className="text-xs text-[#bbc9cd]">
              {language === 'en'
                ? 'Controls T1 relaxation & total scan duration.'
                : 'Mengawal relaksasi T1 & jumlah tempoh imbasan.'}
            </p>
          </div>

          {/* TE Slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <label className="font-mono-label text-xs text-[#dfe2f0]" htmlFor="teSlider">
                  TE (Echo Time)
                </label>
                <span title="Controls T2 decay. Long TE (>80 ms) maximizes T2 contrast (bright CSF) but lowers SNR.">
                  <Info className="w-3.5 h-3.5 text-[#bbc9cd] cursor-help" />
                </span>
              </div>
              <span className="font-mono-label text-xs text-[#8aebff] tabular-nums">{te} ms</span>
            </div>
            <input
              id="teSlider"
              type="range"
              min={10}
              max={150}
              step={5}
              value={te}
              onChange={(e) => {
                setTe(Number(e.target.value));
                setChallengeSubmitted(false);
              }}
              className="w-full lab-slider"
            />
            <p className="text-xs text-[#bbc9cd]">
              {language === 'en'
                ? 'Controls T2 decay & signal-to-noise ratio (SNR).'
                : 'Mengawal pereputan T2 & nisbah isyarat-ke-hingar (SNR).'}
            </p>
          </div>

          {/* Flip Angle Slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <label className="font-mono-label text-xs text-[#dfe2f0]" htmlFor="flipSlider">
                  {language === 'en' ? 'Flip Angle (α)' : 'Sudut Flip (α)'}
                </label>
                <span title="Determines transverse magnetization (M_xy). 90° maximizes spin-echo signal.">
                  <Info className="w-3.5 h-3.5 text-[#bbc9cd] cursor-help" />
                </span>
              </div>
              <span className="font-mono-label text-xs text-[#F97316] tabular-nums">
                {flipAngle}°
              </span>
            </div>
            <input
              id="flipSlider"
              type="range"
              min={10}
              max={90}
              step={5}
              value={flipAngle}
              onChange={(e) => {
                setFlipAngle(Number(e.target.value));
                setChallengeSubmitted(false);
              }}
              className="w-full lab-slider"
            />
            <p className="text-xs text-[#bbc9cd]">
              {language === 'en'
                ? 'Adjusts RF excitation angle & SAR deposition.'
                : 'Melaraskan sudut pengujaan RF & pemendapan SAR.'}
            </p>
          </div>
        </div>

        {/* Artifact Simulator */}
        <div className="lg:col-span-5 bg-[#0F172A]/75 backdrop-blur-md border border-[#3c494c]/40 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-[#dfe2f0]">
              {language === 'en' ? 'Artifact Simulator' : 'Simulator Artifak'}
            </h3>
            <AlertTriangle className="w-5 h-5 text-[#F59E0B]" />
          </div>
          <p className="text-xs text-[#bbc9cd]">
            {language === 'en'
              ? 'Toggle common clinical MRI artifacts to observe their 2D image degradation.'
              : 'Togol artifak MRI klinikal biasa untuk memerhati degradasi imej 2D.'}
          </p>

          <div className="space-y-3 pt-1">
            <label className="flex items-center justify-between p-3 rounded-lg bg-[#0a0e17]/75 border border-[#3c494c]/40 cursor-pointer hover:border-[#8aebff]/40 transition-colors">
              <span className="font-mono-label text-xs text-[#dfe2f0]">
                {language === 'en' ? 'Motion Artifact' : 'Artifak Pergerakan'}
              </span>
              <input
                type="checkbox"
                checked={motionArtifact}
                onChange={(e) => setMotionArtifact(e.target.checked)}
                className="w-4 h-4 rounded bg-[#262a34] border-[#859397] text-[#22d3ee] focus:ring-[#22d3ee]"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-lg bg-[#0a0e17]/75 border border-[#3c494c]/40 cursor-pointer hover:border-[#8aebff]/40 transition-colors">
              <span className="font-mono-label text-xs text-[#dfe2f0]">
                {language === 'en' ? 'Aliasing (Wrap-around)' : 'Aliasing (Balutan Semula)'}
              </span>
              <input
                type="checkbox"
                checked={aliasingArtifact}
                onChange={(e) => setAliasingArtifact(e.target.checked)}
                className="w-4 h-4 rounded bg-[#262a34] border-[#859397] text-[#22d3ee] focus:ring-[#22d3ee]"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-lg bg-[#0a0e17]/75 border border-[#3c494c]/40 cursor-pointer hover:border-[#8aebff]/40 transition-colors">
              <span className="font-mono-label text-xs text-[#dfe2f0]">
                {language === 'en' ? 'Metal Susceptibility' : 'Kerentanan Logam'}
              </span>
              <input
                type="checkbox"
                checked={metalArtifact}
                onChange={(e) => setMetalArtifact(e.target.checked)}
                className="w-4 h-4 rounded bg-[#262a34] border-[#859397] text-[#22d3ee] focus:ring-[#22d3ee]"
              />
            </label>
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
              {language === 'en'
                ? 'Challenge: Achieve T2-weighted contrast (CSF bright, grey matter > white matter) while keeping scan time under 3 minutes'
                : 'Cabaran: Capai kontras berpemberat T2 (CSF cerah, jirim kelabu > jirim putih) sambil mengekalkan masa imbasan bawah 3 minit'}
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
                  ? `Submission recorded (${challengeScore}% Match)! T2-weighted contrast achieved within the 3-minute scan window.`
                  : `Penyerahan direkodkan (${challengeScore}% Padanan)! Kontras berpemberat T2 dicapai dalam tetingkap imbasan 3 minit.`
                : language === 'en'
                ? `Current score is ${challengeScore}%. Try Long TR (2500–3400 ms) and Long TE (80–120 ms) to keep scan time under 3m 00s.`
                : `Skor semasa ialah ${challengeScore}%. Cuba TR Panjang (2500–3400 ms) dan TE Panjang (80–120 ms) untuk masa bawah 3m 00s.`}
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
