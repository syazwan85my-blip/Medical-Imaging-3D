import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Info,
  Languages,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Language, ModalityData } from '../types';

interface CheckUnderstandingProps {
  modality: ModalityData;
  language: Language;
  onToggleLanguage: () => void;
  onBackToModule: () => void;
  onRewatchStage: (stage: number, timestamp: string) => void;
  onQuizComplete: (
    modalityId: ModalityData['id'],
    scorePercent: number,
    correctCount?: number,
    totalQuestions?: number
  ) => void;
}

export function CheckUnderstanding({
  modality,
  language,
  onToggleLanguage,
  onBackToModule,
  onRewatchStage,
  onQuizComplete,
}: CheckUnderstandingProps) {
  const questions = modality.quizQuestions;
  const [currentIndex, setCurrentIndex] = useState(() => (modality.id === 'mri' ? 2 : 0));
  const [answers, setAnswers] = useState<Record<string, 'A' | 'B' | 'C' | 'D'>>({
    'mri-q3': 'B',
  });
  const [isPlayingSnippet, setIsPlayingSnippet] = useState(false);
  const [snippetTeX, setSnippetTeX] = useState(225);
  const [showSummary, setShowSummary] = useState(false);

  const currentQuestion = questions[Math.min(currentIndex, questions.length - 1)];
  const selectedOption = answers[currentQuestion.id] ?? null;

  useEffect(() => {
    setCurrentIndex(modality.id === 'mri' ? 2 : 0);
    setShowSummary(false);
  }, [modality.id]);

  // Animate curve marker when Play Snippet is active
  useEffect(() => {
    if (!isPlayingSnippet) return;
    const id = window.setInterval(() => {
      setSnippetTeX((prev) => (prev >= 285 ? 55 : prev + 3));
    }, 60);
    return () => window.clearInterval(id);
  }, [isPlayingSnippet]);

  const handleSelectOption = (optKey: 'A' | 'B' | 'C' | 'D') => {
    const nextAnswers = { ...answers, [currentQuestion.id]: optKey };
    setAnswers(nextAnswers);

    const correctCount = questions.filter((q) => nextAnswers[q.id] === q.correctOption).length;
    const pct = Math.round((correctCount / questions.length) * 100);
    onQuizComplete(modality.id, pct, correctCount, questions.length);
  };

  const progressPercent = Math.round(((currentIndex + 1) / questions.length) * 100);
  const csfY = Math.round(25 + ((snippetTeX - 28) / 267) * 60);
  const tissueY = Math.round(25 + Math.pow((snippetTeX - 28) / 267, 0.55) * 110);

  const totalAnswered = questions.filter((q) => answers[q.id]).length;
  const totalCorrect = questions.filter((q) => answers[q.id] === q.correctOption).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#0f131d] text-[#dfe2f0] relative overflow-x-hidden">
      {/* Ambient Physics Glow Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 left-1/4 w-96 h-96 rounded-full bg-[#22d3ee]/10 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 rounded-full bg-[#0566d9]/10 blur-3xl" />
      </div>

      {/* Focused Top Assessment Bar */}
      <header className="sticky top-0 z-50 bg-[#0F172A]/85 backdrop-blur-md border-b border-[#3c494c]/30 shadow-lg">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              aria-label={`Return to ${modality.shortName} Module`}
              onClick={onBackToModule}
              className="flex items-center justify-center w-9 h-9 rounded-lg bg-[#262a34]/70 hover:bg-[#31353f] text-[#bbc9cd] hover:text-[#dfe2f0] transition-all duration-200 active:scale-95 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2.5">
                <span className="font-display text-lg font-semibold text-[#dfe2f0]">
                  MedImaging3D
                </span>
                <span className="text-[#3c494c]">•</span>
                <span className="font-mono-label text-xs text-[#8aebff] tabular-nums">
                  {language === 'en' ? 'Question' : 'Soalan'} {currentIndex + 1}{' '}
                  {language === 'en' ? 'of' : 'daripada'} {questions.length} • {modality.shortName}{' '}
                  {language === 'en' ? 'Module' : 'Modul'}
                </span>
              </div>
              <div className="mt-1.5 w-48 sm:w-64 h-1.5 rounded-full bg-[#31353f] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#22d3ee] transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline font-mono-label text-xs text-[#bbc9cd]">
              {currentQuestion.cloTag}
            </span>
            <button
              type="button"
              onClick={onToggleLanguage}
              className="px-3 py-1.5 rounded-lg bg-[#262a34]/75 hover:bg-[#31353f] border border-[#3c494c]/40 font-mono-label text-xs text-[#dfe2f0] transition-all duration-200 active:scale-95 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Languages className="w-4 h-4 text-[#8aebff]" />
              <span>{language === 'en' ? 'EN / BM' : 'BM / EN'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Assessment Canvas */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
        <div className="md:hidden font-mono-label text-xs text-[#bbc9cd]">
          {currentQuestion.cloTag}
        </div>

        {showSummary ? (
          <section className="rounded-xl bg-[#0F172A]/80 backdrop-blur-md border border-[#3c494c]/40 shadow-xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#3c494c]/30 pb-4">
              <div>
                <p className="font-mono-label text-xs text-[#8aebff] uppercase tracking-wider">
                  {modality.title[language]}
                </p>
                <h1 className="font-display text-2xl font-semibold text-[#dfe2f0] mt-1">
                  {language === 'en'
                    ? 'Module Assessment Summary & CLO Mastery'
                    : 'Ringkasan Penilaian Modul & Penguasaan CLO'}
                </h1>
              </div>
              <div className="text-left sm:text-right">
                <p className="font-mono-label text-xs text-[#bbc9cd]">
                  {language === 'en' ? 'Current Score' : 'Skor Semasa'}
                </p>
                <p className="font-display text-3xl font-bold text-[#10B981] tabular-nums">
                  {totalCorrect} / {questions.length}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {questions.map((q, idx) => {
                const ans = answers[q.id];
                const correct = ans === q.correctOption;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(idx);
                      setShowSummary(false);
                    }}
                    className="text-left p-4 rounded-xl bg-[#171c25] border border-[#3c494c]/40 hover:border-[#8aebff]/50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between font-mono-label text-xs mb-1">
                      <span className="text-[#8aebff]">Q{idx + 1}</span>
                      <span
                        className={
                          !ans
                            ? 'text-[#bbc9cd]'
                            : correct
                            ? 'text-[#10B981]'
                            : 'text-[#F43F5E]'
                        }
                      >
                        {!ans
                          ? language === 'en'
                            ? 'Unanswered'
                            : 'Belum Dijawab'
                          : correct
                          ? language === 'en'
                            ? 'Correct'
                            : 'Betul'
                          : language === 'en'
                          ? 'Review'
                          : 'Semak'}
                      </span>
                    </div>
                    <p className="text-sm text-[#dfe2f0] line-clamp-2">{q.stem[language]}</p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="font-mono-label text-xs text-[#bbc9cd]">
                {language === 'en'
                  ? `Answered ${totalAnswered} of ${questions.length} questions`
                  : `Dijawab ${totalAnswered} daripada ${questions.length} soalan`}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowSummary(false)}
                  className="px-4 py-2 rounded-lg bg-[#262a34] border border-[#3c494c]/50 font-mono-label text-xs text-[#dfe2f0] cursor-pointer"
                >
                  {language === 'en' ? 'Resume Questions' : 'Sambung Soalan'}
                </button>
                <button
                  type="button"
                  onClick={onBackToModule}
                  className="px-4 py-2 rounded-lg bg-[#22d3ee] text-[#001f25] font-mono-label text-xs font-semibold cursor-pointer"
                >
                  {language === 'en' ? 'Return to 3D Module' : 'Kembali ke Modul 3D'}
                </button>
              </div>
            </div>
          </section>
        ) : (
          <>
            {/* Focused Central Glassmorphic Quiz Card */}
            <section className="rounded-xl bg-[#0F172A]/75 backdrop-blur-md border border-[#3c494c]/35 shadow-xl p-5 sm:p-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                {/* Left Column: Question Stem & 4 Interactive MCQ Options */}
                <div className="lg:col-span-7 flex flex-col gap-6">
                  <div>
                    <div className="inline-flex items-center gap-2 text-[#8aebff] font-mono-label text-xs mb-3">
                      <HelpCircle className="w-4 h-4" />
                      <span>{currentQuestion.topic[language]}</span>
                    </div>
                    <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#dfe2f0] leading-snug">
                      {currentQuestion.stem[language]}
                    </h1>
                  </div>

                  <div
                    aria-label="Answer options"
                    className="flex flex-col gap-3"
                    role="radiogroup"
                  >
                    {currentQuestion.options.map((opt) => {
                      const isSelected = selectedOption === opt.key;
                      const isCorrectOption = opt.key === currentQuestion.correctOption;

                      let containerClass =
                        'bg-[#171c25]/85 hover:bg-[#262a34]/85 border border-[#3c494c]/40';
                      let badgeClass = 'bg-[#31353f] text-[#bbc9cd]';
                      let subtitleClass = 'text-[#bbc9cd]';

                      if (isSelected && isCorrectOption) {
                        containerClass =
                          'bg-[#10B981]/15 border-2 border-[#10B981] shadow-lg';
                        badgeClass = 'bg-[#10B981] text-[#001f25]';
                        subtitleClass = 'text-[#10B981]';
                      } else if (isSelected && !isCorrectOption) {
                        containerClass =
                          'bg-[#F43F5E]/15 border-2 border-[#F43F5E] shadow-lg';
                        badgeClass = 'bg-[#F43F5E] text-[#001f25]';
                        subtitleClass = 'text-[#F43F5E]';
                      }

                      return (
                        <button
                          key={opt.key}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => handleSelectOption(opt.key)}
                          className={`group w-full text-left p-4 rounded-xl transition-all duration-200 active:scale-[0.99] flex items-center justify-between gap-4 cursor-pointer ${containerClass}`}
                        >
                          <div className="flex items-center gap-3.5">
                            <span
                              className={`w-8 h-8 rounded-lg font-mono-label text-sm font-semibold flex items-center justify-center shrink-0 ${badgeClass}`}
                            >
                              {opt.key}
                            </span>
                            <div>
                              <span className="text-base text-[#dfe2f0] font-semibold block">
                                {opt.title[language]}
                              </span>
                              <span className={`font-mono-label text-[11px] ${subtitleClass}`}>
                                {opt.subtitle[language]}
                              </span>
                            </div>
                          </div>

                          {isSelected && isCorrectOption && (
                            <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0" />
                          )}
                          {isSelected && !isCorrectOption && (
                            <XCircle className="w-5 h-5 text-[#F43F5E] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Right Column: Embedded 2D Physics Animation Snippet Preview */}
                <div className="lg:col-span-5 flex flex-col gap-3">
                  <div className="rounded-xl bg-[#0a0e17]/90 border border-[#3c494c]/40 p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono-label text-xs text-[#dfe2f0]">
                        {currentQuestion.snippetType === 'xray_spectrum'
                          ? language === 'en'
                            ? 'Bremsstrahlung & Characteristic Spectrum'
                            : 'Spektrum Bremsstrahlung & Ciri'
                          : currentQuestion.snippetType === 'ct_hu'
                          ? language === 'en'
                            ? 'Attenuation & Hounsfield Scale'
                            : 'Pengecilan & Skala Hounsfield'
                          : currentQuestion.snippetType === 'us_echo'
                          ? language === 'en'
                            ? 'Pulse-Echo Envelope vs Depth'
                            : 'Sampul Denyut-Gema vs Kedalaman'
                          : currentQuestion.snippetType === 'nuc_decay'
                          ? language === 'en'
                            ? 'Gamma Energy & PHA Photopeak'
                            : 'Tenaga Gama & Fotopuncak PHA'
                          : language === 'en'
                          ? 'T1 Recovery vs T2 Decay'
                          : 'Pemulihan T1 vs Pereputan T2'}
                      </span>
                      <span className="font-mono-label text-[11px] text-[#8aebff]">
                        {language === 'en' ? 'Educational model' : 'Model pendidikan'}
                      </span>
                    </div>

                    <div className="relative h-56 w-full rounded-lg bg-[#0f131d]/85 border border-[#3c494c]/30 p-3 flex flex-col justify-between overflow-hidden">
                      {currentQuestion.snippetType === 'xray_spectrum' ? (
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
                      ) : currentQuestion.snippetType === 'ct_hu' ? (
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
                      ) : currentQuestion.snippetType === 'us_echo' ? (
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
                      ) : currentQuestion.snippetType === 'nuc_decay' ? (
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
                            <line
                              stroke="#3c494c"
                              strokeOpacity="0.5"
                              strokeWidth="1"
                              x1="28"
                              x2="28"
                              y1="20"
                              y2="140"
                            />
                            <line
                              stroke="#3c494c"
                              strokeOpacity="0.5"
                              strokeWidth="1"
                              x1="28"
                              x2="305"
                              y1="140"
                              y2="140"
                            />
                            <line
                              stroke="#3c494c"
                              strokeOpacity="0.25"
                              strokeDasharray="4 4"
                              strokeWidth="1"
                              x1="28"
                              x2="305"
                              y1="80"
                              y2="80"
                            />
                            {/* T1 Recovery Curve */}
                            <path
                              d="M 28 140 Q 90 35, 295 25"
                              fill="none"
                              stroke="#F97316"
                              strokeOpacity="0.85"
                              strokeDasharray="5 3"
                              strokeWidth="2"
                            />
                            {/* CSF T2 Decay Curve */}
                            <path
                              d="M 28 25 Q 150 40, 295 85"
                              fill="none"
                              stroke="#22d3ee"
                              strokeWidth="3"
                            />
                            {/* Brain Tissue T2 Decay Curve */}
                            <path
                              d="M 28 25 Q 95 110, 295 135"
                              fill="none"
                              stroke="#6af2de"
                              strokeOpacity="0.75"
                              strokeWidth="2"
                            />
                            {/* Dynamic TE Marker Line */}
                            <line
                              stroke="#10B981"
                              strokeDasharray="3 3"
                              strokeWidth="1.5"
                              x1={snippetTeX}
                              x2={snippetTeX}
                              y1="18"
                              y2="140"
                            />
                            <circle cx={snippetTeX} cy={csfY} fill="#22d3ee" r="4.5" />
                            <circle cx={snippetTeX} cy={tissueY} fill="#6af2de" r="4" />

                            <text
                              fill="#8aebff"
                              fontSize="10"
                              className="font-mono-label"
                              x={Math.min(232, snippetTeX + 6)}
                              y={Math.max(32, csfY - 6)}
                            >
                              CSF (Bright)
                            </text>
                            <text
                              fill="#10B981"
                              fontSize="10"
                              className="font-mono-label"
                              x={Math.min(235, snippetTeX + 5)}
                              y="152"
                            >
                              {snippetTeX > 170 ? 'Long TE' : 'Short TE'}
                            </text>
                            <text
                              fill="#bbc9cd"
                              fontSize="9"
                              className="font-mono-label"
                              x="6"
                              y="25"
                            >
                              Mxy
                            </text>
                          </svg>

                          {/* Legend */}
                          <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-[#3c494c]/25">
                            <div className="flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full bg-[#22d3ee]" />
                              <span className="font-mono-label text-[10px] text-[#bbc9cd]">
                                CSF (T2)
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full bg-[#6af2de]" />
                              <span className="font-mono-label text-[10px] text-[#bbc9cd]">
                                Tissue (T2)
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full bg-[#F97316]" />
                              <span className="font-mono-label text-[10px] text-[#bbc9cd]">
                                T1 Recovery
                              </span>
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsPlayingSnippet((prev) => !prev)}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#262a34] hover:bg-[#31353f] border border-[#3c494c]/40 text-[#dfe2f0] font-mono-label text-xs flex items-center justify-center gap-2 transition-all duration-200 active:scale-95 cursor-pointer"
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
                </div>
              </div>
            </section>

            {/* Instant Feedback Panel */}
            {selectedOption && (
              <section
                className={`rounded-xl backdrop-blur-md border p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg ${
                  selectedOption === currentQuestion.correctOption
                    ? 'bg-[#10B981]/10 border-[#10B981]/40'
                    : 'bg-[#F43F5E]/10 border-[#F43F5E]/40'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  {selectedOption === currentQuestion.correctOption ? (
                    <ShieldCheck className="w-6 h-6 text-[#10B981] shrink-0 mt-0.5" />
                  ) : (
                    <Info className="w-6 h-6 text-[#F43F5E] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#dfe2f0]">
                      {currentQuestion.feedback[selectedOption].title[language]}
                    </h2>
                    <p className="text-sm text-[#bbc9cd] mt-0.5">
                      {currentQuestion.feedback[selectedOption].text[language]}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onRewatchStage(
                      currentQuestion.rewatchStage,
                      currentQuestion.rewatchTimestamp
                    )
                  }
                  className="shrink-0 px-4 py-2.5 rounded-lg bg-[#22d3ee] hover:bg-[#8aebff] text-[#001f25] font-mono-label text-xs font-semibold flex items-center gap-2 transition-all duration-200 active:scale-95 shadow-md cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>
                    {language === 'en'
                      ? `Rewatch this animation (Stage ${currentQuestion.rewatchStage}, ${currentQuestion.rewatchTimestamp})`
                      : `Tonton semula animasi (Tahap ${currentQuestion.rewatchStage}, ${currentQuestion.rewatchTimestamp})`}
                  </span>
                </button>
              </section>
            )}
          </>
        )}

        {/* Bottom Navigation */}
        <nav
          aria-label="Question navigation"
          className="flex flex-wrap items-center justify-between gap-4 pt-2 pb-4"
        >
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => {
              setShowSummary(false);
              setCurrentIndex((prev) => Math.max(0, prev - 1));
            }}
            className="px-5 py-2.5 rounded-lg bg-[#0F172A]/75 hover:bg-[#262a34] border border-[#3c494c]/40 text-[#dfe2f0] disabled:opacity-40 font-mono-label text-xs flex items-center gap-2 transition-all duration-200 active:scale-95 cursor-pointer whitespace-nowrap"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{language === 'en' ? 'Previous Question' : 'Soalan Sebelum'}</span>
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowSummary((prev) => !prev)}
              className="px-5 py-2.5 rounded-lg bg-[#262a34] hover:bg-[#31353f] border border-[#3c494c]/40 text-[#dfe2f0] font-mono-label text-xs transition-all duration-200 active:scale-95 cursor-pointer whitespace-nowrap"
            >
              {language === 'en' ? 'View Module Summary' : 'Lihat Ringkasan Modul'}
            </button>

            <button
              type="button"
              onClick={() => {
                if (currentIndex < questions.length - 1) {
                  setShowSummary(false);
                  setCurrentIndex((prev) => prev + 1);
                } else {
                  setShowSummary(true);
                }
              }}
              className="px-6 py-2.5 rounded-lg bg-[#22d3ee] hover:bg-[#8aebff] text-[#001f25] font-mono-label text-xs font-semibold flex items-center gap-2 transition-all duration-200 active:scale-95 shadow-lg cursor-pointer whitespace-nowrap"
            >
              <span>
                {currentIndex < questions.length - 1
                  ? language === 'en'
                    ? 'Next Question'
                    : 'Soalan Seterusnya'
                  : language === 'en'
                  ? 'Finish Quiz'
                  : 'Tamat Kuiz'}
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </nav>
      </main>
    </div>
  );
}
