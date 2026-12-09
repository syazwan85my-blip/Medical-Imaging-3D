import { useEffect, useState } from 'react';
import { PauseCircle, PlayCircle } from 'lucide-react';
import { Language, QuizQuestion } from '../types';

interface PhysicsSnippetPreviewProps {
  snippetType: QuizQuestion['snippetType'];
  language: Language;
  compact?: boolean;
}

export function PhysicsSnippetPreview({
  snippetType,
  language,
  compact = false,
}: PhysicsSnippetPreviewProps) {
  const [isPlayingSnippet, setIsPlayingSnippet] = useState(false);
  const [snippetTeX, setSnippetTeX] = useState(225);

  useEffect(() => {
    if (!isPlayingSnippet) return;
    const id = window.setInterval(() => {
      setSnippetTeX((prev) => (prev >= 285 ? 55 : prev + 3));
    }, 60);
    return () => window.clearInterval(id);
  }, [isPlayingSnippet]);

  const csfY = Math.round(25 + ((snippetTeX - 28) / 267) * 60);
  const tissueY = Math.round(25 + Math.pow((snippetTeX - 28) / 267, 0.55) * 110);

  return (
    <div className="rounded-xl bg-[#0a0e17]/90 border border-[#3c494c]/40 p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono-label text-xs text-[#dfe2f0]">
          {snippetType === 'xray_spectrum'
            ? language === 'en'
              ? 'Bremsstrahlung & Characteristic Spectrum'
              : 'Spektrum Bremsstrahlung & Ciri'
            : snippetType === 'ct_hu'
            ? language === 'en'
              ? 'Attenuation & Hounsfield Scale'
              : 'Pengecilan & Skala Hounsfield'
            : snippetType === 'us_echo'
            ? language === 'en'
              ? 'Pulse-Echo Envelope vs Depth'
              : 'Sampul Denyut-Gema vs Kedalaman'
            : snippetType === 'nuc_decay'
            ? language === 'en'
              ? 'Gamma Energy & PHA Photopeak'
              : 'Tenaga Gama & Fotopuncak PHA'
            : language === 'en'
            ? 'T1 Recovery vs T2 Decay'
            : 'Pemulihan T1 vs Pereputan T2'}
        </span>
        <span className="font-mono-label text-[11px] text-[#8aebff] shrink-0">
          {language === 'en' ? 'Educational model' : 'Model pendidikan'}
        </span>
      </div>

      <div
        className={`relative ${
          compact ? 'h-44' : 'h-56'
        } w-full rounded-lg bg-[#0f131d]/85 border border-[#3c494c]/30 p-3 flex flex-col justify-between overflow-hidden`}
      >
        {snippetType === 'xray_spectrum' ? (
          <>
            <svg
              aria-label="X-ray Bremsstrahlung and characteristic energy spectrum"
              className="w-full h-full overflow-visible"
              viewBox="0 0 320 160"
            >
              <line stroke="#3c494c" strokeOpacity="0.5" strokeWidth="1" x1="28" x2="28" y1="20" y2="140" />
              <line stroke="#3c494c" strokeOpacity="0.5" strokeWidth="1" x1="28" x2="305" y1="140" y2="140" />
              <path d="M 48 140 Q 95 45, 275 140" fill="none" stroke="#22d3ee" strokeWidth="2.5" />
              <path d="M 145 96 L 152 34 L 159 94" fill="none" stroke="#F97316" strokeWidth="2.5" />
              <path d="M 168 100 L 174 52 L 180 99" fill="none" stroke="#6af2de" strokeWidth="2" />
              <line stroke="#10B981" strokeDasharray="3 3" strokeWidth="1.5" x1={snippetTeX} x2={snippetTeX} y1="18" y2="140" />
              <text fill="#8aebff" fontSize="10" className="font-mono-label" x="188" y="34">
                K-Shell Peaks
              </text>
              <text fill="#bbc9cd" fontSize="9" className="font-mono-label" x="6" y="25">
                Flux
              </text>
              <text fill="#10B981" fontSize="10" className="font-mono-label" x="235" y="153">
                keVmax
              </text>
            </svg>
            <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-[#3c494c]/25">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#22d3ee]" />
                <span className="font-mono-label text-[10px] text-[#bbc9cd]">Bremsstrahlung</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F97316]" />
                <span className="font-mono-label text-[10px] text-[#bbc9cd]">Characteristic Kα</span>
              </div>
            </div>
          </>
        ) : snippetType === 'ct_hu' ? (
          <>
            <svg
              aria-label="Hounsfield Unit attenuation scale"
              className="w-full h-full overflow-visible"
              viewBox="0 0 320 160"
            >
              <line stroke="#3c494c" strokeOpacity="0.6" strokeWidth="1" x1="24" x2="302" y1="126" y2="126" />
              <rect x="34" y="96" width="42" height="30" rx="4" fill="#31353f" stroke="#bbc9cd" strokeWidth="1" />
              <rect x="92" y="76" width="46" height="50" rx="4" fill="#22d3ee" fillOpacity="0.28" stroke="#22d3ee" strokeWidth="1.5" />
              <rect x="156" y="64" width="46" height="62" rx="4" fill="#6af2de" fillOpacity="0.3" stroke="#6af2de" strokeWidth="1.5" />
              <rect x="220" y="30" width="54" height="96" rx="4" fill="#F97316" fillOpacity="0.35" stroke="#F97316" strokeWidth="1.5" />
              <line stroke="#10B981" strokeDasharray="3 3" strokeWidth="1.5" x1={snippetTeX} x2={snippetTeX} y1="18" y2="132" />
              <text fill="#bbc9cd" fontSize="9" className="font-mono-label" x="35" y="142">-1000 Air</text>
              <text fill="#8aebff" fontSize="9" className="font-mono-label" x="95" y="142">0 Water</text>
              <text fill="#6af2de" fontSize="9" className="font-mono-label" x="156" y="142">+40 Soft</text>
              <text fill="#F97316" fontSize="9" className="font-mono-label" x="220" y="142">+1000 Bone</text>
            </svg>
            <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-[#3c494c]/25">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#22d3ee]" />
                <span className="font-mono-label text-[10px] text-[#bbc9cd]">Water (0 HU)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F97316]" />
                <span className="font-mono-label text-[10px] text-[#bbc9cd]">Cortical Bone (+1000 HU)</span>
              </div>
            </div>
          </>
        ) : snippetType === 'us_echo' ? (
          <>
            <svg
              aria-label="Ultrasound pulse-echo amplitude over depth"
              className="w-full h-full overflow-visible"
              viewBox="0 0 320 160"
            >
              <line stroke="#3c494c" strokeOpacity="0.5" strokeWidth="1" x1="28" x2="28" y1="20" y2="140" />
              <line stroke="#3c494c" strokeOpacity="0.5" strokeWidth="1" x1="28" x2="305" y1="140" y2="140" />
              <path d="M 28 32 Q 140 70, 295 128" fill="none" stroke="#F97316" strokeDasharray="4 3" strokeWidth="2" />
              <path
                d="M 28 138 L 60 138 L 68 42 L 76 138 L 128 138 L 136 66 L 144 138 L 210 138 L 218 96 L 226 138 L 295 138"
                fill="none"
                stroke="#22d3ee"
                strokeWidth="2.5"
              />
              <line stroke="#10B981" strokeDasharray="3 3" strokeWidth="1.5" x1={snippetTeX} x2={snippetTeX} y1="18" y2="140" />
              <text fill="#8aebff" fontSize="9" className="font-mono-label" x="6" y="25">Echo</text>
              <text fill="#10B981" fontSize="10" className="font-mono-label" x="225" y="153">d = ct / 2</text>
            </svg>
            <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-[#3c494c]/25">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#22d3ee]" />
                <span className="font-mono-label text-[10px] text-[#bbc9cd]">RF Echoes</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F97316]" />
                <span className="font-mono-label text-[10px] text-[#bbc9cd]">Attenuation / TGC</span>
              </div>
            </div>
          </>
        ) : snippetType === 'nuc_decay' ? (
          <>
            <svg
              aria-label="Nuclear gamma energy photopeak and scatter spectrum"
              className="w-full h-full overflow-visible"
              viewBox="0 0 320 160"
            >
              <line stroke="#3c494c" strokeOpacity="0.5" strokeWidth="1" x1="28" x2="28" y1="20" y2="140" />
              <line stroke="#3c494c" strokeOpacity="0.5" strokeWidth="1" x1="28" x2="305" y1="140" y2="140" />
              <rect x="192" y="24" width="52" height="116" fill="#10B981" fillOpacity="0.14" stroke="#10B981" strokeDasharray="3 3" strokeWidth="1" />
              <path
                d="M 28 138 Q 90 92, 165 112 Q 188 122, 202 95 L 218 28 L 234 98 Q 250 132, 295 138"
                fill="none"
                stroke="#22d3ee"
                strokeWidth="2.5"
              />
              <line stroke="#F97316" strokeDasharray="3 3" strokeWidth="1.5" x1={snippetTeX} x2={snippetTeX} y1="18" y2="140" />
              <text fill="#10B981" fontSize="9" className="font-mono-label" x="190" y="19">PHA Window</text>
              <text fill="#F97316" fontSize="9" className="font-mono-label" x="68" y="88">Compton Scatter</text>
            </svg>
            <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-[#3c494c]/25">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#22d3ee]" />
                <span className="font-mono-label text-[10px] text-[#bbc9cd]">Photopeak</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
                <span className="font-mono-label text-[10px] text-[#bbc9cd]">Accepted Window</span>
              </div>
            </div>
          </>
        ) : (
          <>
            <svg
              aria-label="T1 recovery and T2 decay curves"
              className="w-full h-full overflow-visible"
              viewBox="0 0 320 160"
            >
              <line stroke="#3c494c" strokeOpacity="0.5" strokeWidth="1" x1="28" x2="28" y1="20" y2="140" />
              <line stroke="#3c494c" strokeOpacity="0.5" strokeWidth="1" x1="28" x2="305" y1="140" y2="140" />
              <line stroke="#3c494c" strokeOpacity="0.25" strokeDasharray="4 4" strokeWidth="1" x1="28" x2="305" y1="80" y2="80" />
              <path d="M 28 140 Q 90 35, 295 25" fill="none" stroke="#F97316" strokeOpacity="0.85" strokeDasharray="5 3" strokeWidth="2" />
              <path d="M 28 25 Q 150 40, 295 85" fill="none" stroke="#22d3ee" strokeWidth="3" />
              <path d="M 28 25 Q 95 110, 295 135" fill="none" stroke="#6af2de" strokeOpacity="0.75" strokeWidth="2" />
              <line stroke="#10B981" strokeDasharray="3 3" strokeWidth="1.5" x1={snippetTeX} x2={snippetTeX} y1="18" y2="140" />
              <circle cx={snippetTeX} cy={csfY} fill="#22d3ee" r="4.5" />
              <circle cx={snippetTeX} cy={tissueY} fill="#6af2de" r="4" />
              <text fill="#8aebff" fontSize="10" className="font-mono-label" x={Math.min(232, snippetTeX + 6)} y={Math.max(32, csfY - 6)}>
                CSF (Bright)
              </text>
              <text fill="#10B981" fontSize="10" className="font-mono-label" x={Math.min(235, snippetTeX + 5)} y="152">
                {snippetTeX > 170 ? 'Long TE' : 'Short TE'}
              </text>
              <text fill="#bbc9cd" fontSize="9" className="font-mono-label" x="6" y="25">
                Mxy
              </text>
            </svg>
            <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-[#3c494c]/25">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#22d3ee]" />
                <span className="font-mono-label text-[10px] text-[#bbc9cd]">CSF (T2)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#6af2de]" />
                <span className="font-mono-label text-[10px] text-[#bbc9cd]">Tissue (T2)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F97316]" />
                <span className="font-mono-label text-[10px] text-[#bbc9cd]">T1 Recovery</span>
              </div>
            </div>
          </>
        )}
      </div>

      <button
        type="button"
        onClick={() => setIsPlayingSnippet((prev) => !prev)}
        className="w-full py-2 px-4 rounded-lg bg-[#262a34] hover:bg-[#31353f] border border-[#3c494c]/40 text-[#dfe2f0] font-mono-label text-xs flex items-center justify-center gap-2 transition-all duration-200 active:scale-95 cursor-pointer"
      >
        {isPlayingSnippet ? (
          <PauseCircle className="w-4 h-4 text-[#8aebff]" />
        ) : (
          <PlayCircle className="w-4 h-4 text-[#8aebff]" />
        )}
        <span>
          {isPlayingSnippet
            ? language === 'en'
              ? 'Pause Snippet'
              : 'Jeda Sedutan'
            : language === 'en'
            ? 'Play Snippet'
            : 'Main Sedutan'}
        </span>
      </button>
    </div>
  );
}
