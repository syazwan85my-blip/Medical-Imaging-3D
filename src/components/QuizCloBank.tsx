import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Filter,
  HelpCircle,
  Info,
  Layers,
  ListChecks,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  BilingualText,
  Language,
  ModalityId,
  QuizQuestion,
  RecordModalityId,
} from '../types';
import { MODALITIES } from '../data/modalities';
import { PhysicsSnippetPreview } from './PhysicsSnippetPreview';

const CLO_QUIZ_STORAGE_KEY = 'medimaging3d_clo_quiz_answers_v1';

interface CompiledQuestion {
  question: QuizQuestion;
  modalityId: ModalityId;
  modalityShortName: string;
  modalityTitle: BilingualText;
  globalIndex: number;
  modalityQuestionIndex: number;
  cloCode: 'CLO2' | 'CLO3';
}

interface QuizCloBankProps {
  language: Language;
  onJumpToModalityStage: (modalityId: ModalityId, stage: number, timestamp: string) => void;
  onQuizComplete: (
    modalityId: RecordModalityId,
    scorePercent: number,
    correctCount?: number,
    totalQuestions?: number
  ) => void;
}

type BankMode = 'focus' | 'list' | 'summary';
type CloFilter = 'all' | 'CLO2' | 'CLO3';

export function QuizCloBank({
  language,
  onJumpToModalityStage,
  onQuizComplete,
}: QuizCloBankProps) {
  const compiledQuestions: CompiledQuestion[] = useMemo(() => {
    let counter = 0;
    return MODALITIES.flatMap((mod) =>
      mod.quizQuestions.map((question, idx) => {
        counter += 1;
        const cloCode: 'CLO2' | 'CLO3' = question.cloTag.toUpperCase().includes('CLO3')
          ? 'CLO3'
          : 'CLO2';
        return {
          question,
          modalityId: mod.id,
          modalityShortName: mod.shortName,
          modalityTitle: mod.title,
          globalIndex: counter,
          modalityQuestionIndex: idx + 1,
          cloCode,
        };
      })
    );
  }, []);

  const [answers, setAnswers] = useState<Record<string, 'A' | 'B' | 'C' | 'D'>>(() => {
    try {
      const saved = localStorage.getItem(CLO_QUIZ_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // Ignore invalid local storage
    }
    return {};
  });

  const [modalityFilter, setModalityFilter] = useState<'all' | ModalityId>('all');
  const [cloFilter, setCloFilter] = useState<CloFilter>('all');
  const [bankMode, setBankMode] = useState<BankMode>('focus');
  const [currentFilteredIdx, setCurrentFilteredIdx] = useState(0);
  const [lastSyncedLabel, setLastSyncedLabel] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CLO_QUIZ_STORAGE_KEY, JSON.stringify(answers));
    } catch {
      // Ignore quota errors
    }
  }, [answers]);

  const filteredQuestions = useMemo(() => {
    return compiledQuestions.filter((item) => {
      if (modalityFilter !== 'all' && item.modalityId !== modalityFilter) return false;
      if (cloFilter !== 'all' && item.cloCode !== cloFilter) return false;
      return true;
    });
  }, [compiledQuestions, modalityFilter, cloFilter]);

  useEffect(() => {
    setCurrentFilteredIdx(0);
  }, [modalityFilter, cloFilter]);

  const safeIdx = Math.min(currentFilteredIdx, Math.max(0, filteredQuestions.length - 1));
  const activeItem = filteredQuestions[safeIdx] ?? compiledQuestions[0];

  // Overall Stats
  const totalQuestions = compiledQuestions.length;
  const totalAnswered = compiledQuestions.filter((c) => Boolean(answers[c.question.id])).length;
  const totalCorrect = compiledQuestions.filter(
    (c) => answers[c.question.id] === c.question.correctOption
  ).length;
  const overallPercent = Math.round((totalCorrect / totalQuestions) * 100);

  // CLO Stats
  const clo2Questions = compiledQuestions.filter((c) => c.cloCode === 'CLO2');
  const clo3Questions = compiledQuestions.filter((c) => c.cloCode === 'CLO3');
  const clo2Correct = clo2Questions.filter(
    (c) => answers[c.question.id] === c.question.correctOption
  ).length;
  const clo3Correct = clo3Questions.filter(
    (c) => answers[c.question.id] === c.question.correctOption
  ).length;

  // Per-modality breakdown
  const modalityStats = useMemo(() => {
    return MODALITIES.map((mod) => {
      const qs = compiledQuestions.filter((c) => c.modalityId === mod.id);
      const answered = qs.filter((c) => Boolean(answers[c.question.id])).length;
      const correct = qs.filter((c) => answers[c.question.id] === c.question.correctOption).length;
      const pct = Math.round((correct / qs.length) * 100);
      return {
        modality: mod,
        total: qs.length,
        answered,
        correct,
        pct,
      };
    });
  }, [compiledQuestions, answers]);

  const handleSelectOption = (item: CompiledQuestion, optKey: 'A' | 'B' | 'C' | 'D') => {
    const nextAnswers = { ...answers, [item.question.id]: optKey };
    setAnswers(nextAnswers);

    const nextTotalCorrect = compiledQuestions.filter(
      (c) => nextAnswers[c.question.id] === c.question.correctOption
    ).length;
    const nextOverallPct = Math.round((nextTotalCorrect / compiledQuestions.length) * 100);
    onQuizComplete('all', nextOverallPct, nextTotalCorrect, compiledQuestions.length);

    // Also update individual modality progress/score once all 5 questions in that modality are answered
    const modQs = compiledQuestions.filter((c) => c.modalityId === item.modalityId);
    const modAnswered = modQs.filter((c) => Boolean(nextAnswers[c.question.id])).length;
    if (modAnswered === modQs.length) {
      const modCorrect = modQs.filter(
        (c) => nextAnswers[c.question.id] === c.question.correctOption
      ).length;
      const modPct = Math.round((modCorrect / modQs.length) * 100);
      onQuizComplete(item.modalityId, modPct, modCorrect, modQs.length);
    }

    setLastSyncedLabel(
      language === 'en'
        ? `Saved ${nextTotalCorrect}/${compiledQuestions.length} (${nextOverallPct}%)`
        : `Disimpan ${nextTotalCorrect}/${compiledQuestions.length} (${nextOverallPct}%)`
    );
  };

  const handleResetAll = () => {
    setAnswers({});
    setCurrentFilteredIdx(0);
    setLastSyncedLabel(null);
    try {
      localStorage.removeItem(CLO_QUIZ_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header Banner */}
      <section className="rounded-xl bg-[#0F172A]/80 backdrop-blur-md border border-[#3c494c]/40 shadow-xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-[#8aebff] font-mono-label text-xs uppercase tracking-wider">
              <ClipboardCheck className="w-4 h-4" />
              <span>
                {language === 'en'
                  ? 'Compiled Question Bank • All 9 Modalities'
                  : 'Bank Soalan Terkumpul • Semua 9 Modaliti'}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#dfe2f0] mt-1">
              {language === 'en'
                ? 'Quiz & CLO Comprehensive Assessment'
                : 'Kuiz & Penilaian Menyeluruh CLO'}
            </h1>
            <p className="text-sm text-[#bbc9cd] mt-1 max-w-2xl">
              {language === 'en'
                ? 'All 45 BMET assessment questions from X-ray, CT, MRI, Ultrasound, SPECT, PET/CT, Fluoroscopy, Mammography, and DEXA compiled in one workspace.'
                : 'Kesemua 45 soalan penilaian BMET daripada Sinar-X, CT, MRI, Ultrabunyi, SPECT, PET/CT, Fluoroskopi, Mamografi, dan DEXA dikumpulkan dalam satu ruang kerja.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {lastSyncedLabel && (
              <span className="px-3 py-1.5 rounded-lg bg-[#10B981]/15 border border-[#10B981]/40 text-[#10B981] font-mono-label text-xs">
                {lastSyncedLabel}
              </span>
            )}
            <button
              type="button"
              onClick={handleResetAll}
              className="px-3.5 py-2 rounded-lg bg-[#262a34] hover:bg-[#31353f] border border-[#3c494c]/50 text-[#bbc9cd] hover:text-[#dfe2f0] font-mono-label text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{language === 'en' ? 'Reset Attempts' : 'Set Semula Jawapan'}</span>
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
          <div className="p-3.5 rounded-xl bg-[#171c25]/90 border border-[#3c494c]/40">
            <p className="font-mono-label text-[11px] text-[#bbc9cd]">
              {language === 'en' ? 'Compiled Progress' : 'Kemajuan Terkumpul'}
            </p>
            <p className="font-display text-2xl font-bold text-[#dfe2f0] mt-1 tabular-nums">
              {totalAnswered}{' '}
              <span className="text-sm font-normal text-[#859397]">/ {totalQuestions}</span>
            </p>
            <div className="mt-2 h-1.5 rounded-full bg-[#262a34] overflow-hidden">
              <div
                className="h-full bg-[#22d3ee] transition-all duration-300"
                style={{ width: `${Math.round((totalAnswered / totalQuestions) * 100)}%` }}
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#171c25]/90 border border-[#3c494c]/40">
            <p className="font-mono-label text-[11px] text-[#bbc9cd]">
              {language === 'en' ? 'Overall Accuracy' : 'Ketepatan Keseluruhan'}
            </p>
            <p className="font-display text-2xl font-bold text-[#10B981] mt-1 tabular-nums">
              {overallPercent}%{' '}
              <span className="text-xs font-mono-label font-normal text-[#bbc9cd]">
                ({totalCorrect}/{totalQuestions})
              </span>
            </p>
            <p className="font-mono-label text-[10px] text-[#859397] mt-1">
              {language === 'en' ? 'Auto-recorded to Student Records' : 'Direkod automatik ke Rekod'}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#171c25]/90 border border-[#3c494c]/40">
            <p className="font-mono-label text-[11px] text-[#8aebff]">CLO2 • PLO1</p>
            <p className="font-display text-2xl font-bold text-[#dfe2f0] mt-1 tabular-nums">
              {clo2Correct}{' '}
              <span className="text-sm font-normal text-[#859397]">/ {clo2Questions.length}</span>
            </p>
            <p className="font-mono-label text-[10px] text-[#bbc9cd] mt-1">
              {language === 'en' ? 'Imaging physics principles' : 'Prinsip fizik pengimejan'}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#171c25]/90 border border-[#3c494c]/40">
            <p className="font-mono-label text-[11px] text-[#F97316]">CLO3 • PLO6</p>
            <p className="font-display text-2xl font-bold text-[#dfe2f0] mt-1 tabular-nums">
              {clo3Correct}{' '}
              <span className="text-sm font-normal text-[#859397]">/ {clo3Questions.length}</span>
            </p>
            <p className="font-mono-label text-[10px] text-[#bbc9cd] mt-1">
              {language === 'en' ? 'Safety, QC & artifacts' : 'Keselamatan, QC & artifak'}
            </p>
          </div>
        </div>
      </section>

      {/* Filter & View Mode Controls */}
      <section className="rounded-xl bg-[#0F172A]/75 backdrop-blur-md border border-[#3c494c]/35 p-4 space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* View Mode Tabs */}
          <div className="inline-flex p-1 rounded-lg bg-[#0a0e17] border border-[#3c494c]/40 self-start">
            <button
              type="button"
              onClick={() => setBankMode('focus')}
              className={`px-3 py-1.5 rounded-md font-mono-label text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                bankMode === 'focus'
                  ? 'bg-[#22d3ee] text-[#001f25] font-semibold'
                  : 'text-[#bbc9cd] hover:text-[#dfe2f0]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{language === 'en' ? 'Interactive Quiz' : 'Kuiz Interaktif'}</span>
            </button>
            <button
              type="button"
              onClick={() => setBankMode('list')}
              className={`px-3 py-1.5 rounded-md font-mono-label text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                bankMode === 'list'
                  ? 'bg-[#22d3ee] text-[#001f25] font-semibold'
                  : 'text-[#bbc9cd] hover:text-[#dfe2f0]'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>
                {language === 'en'
                  ? `All Questions (${filteredQuestions.length})`
                  : `Semua Soalan (${filteredQuestions.length})`}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setBankMode('summary')}
              className={`px-3 py-1.5 rounded-md font-mono-label text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                bankMode === 'summary'
                  ? 'bg-[#22d3ee] text-[#001f25] font-semibold'
                  : 'text-[#bbc9cd] hover:text-[#dfe2f0]'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>{language === 'en' ? 'CLO & Modality Summary' : 'Ringkasan CLO & Modaliti'}</span>
            </button>
          </div>

          {/* CLO Filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono-label text-[11px] text-[#859397] flex items-center gap-1 mr-1">
              <Filter className="w-3.5 h-3.5" />
              CLO:
            </span>
            {(
              [
                { key: 'all', label: language === 'en' ? 'All CLOs' : 'Semua CLO' },
                { key: 'CLO2', label: 'CLO2 • PLO1' },
                { key: 'CLO3', label: 'CLO3 • PLO6' },
              ] as const
            ).map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setCloFilter(c.key)}
                className={`px-2.5 py-1 rounded-md font-mono-label text-[11px] border transition-colors cursor-pointer ${
                  cloFilter === c.key
                    ? 'bg-[#22d3ee]/20 border-[#22d3ee] text-[#8aebff] font-semibold'
                    : 'bg-[#171c25] border-[#3c494c]/40 text-[#bbc9cd] hover:text-[#dfe2f0]'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Modality Filter Strip */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#3c494c]/30">
          <button
            type="button"
            onClick={() => setModalityFilter('all')}
            className={`px-3 py-1.5 rounded-lg font-mono-label text-[11px] border transition-colors cursor-pointer ${
              modalityFilter === 'all'
                ? 'bg-[#22d3ee] border-[#22d3ee] text-[#001f25] font-semibold'
                : 'bg-[#171c25] border-[#3c494c]/40 text-[#bbc9cd] hover:text-[#dfe2f0]'
            }`}
          >
            {language === 'en' ? 'All Modalities' : 'Semua Modaliti'} ({totalQuestions})
          </button>
          {modalityStats.map(({ modality, answered, correct, total }) => {
            const active = modalityFilter === modality.id;
            return (
              <button
                key={modality.id}
                type="button"
                onClick={() => setModalityFilter(modality.id)}
                className={`px-2.5 py-1.5 rounded-lg font-mono-label text-[11px] border transition-colors cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#22d3ee] border-[#22d3ee] text-[#001f25] font-semibold'
                    : 'bg-[#171c25] border-[#3c494c]/40 text-[#bbc9cd] hover:text-[#dfe2f0]'
                }`}
              >
                <span>{modality.shortName}</span>
                <span
                  className={`text-[10px] tabular-nums ${
                    active
                      ? 'text-[#001f25]/80'
                      : answered === total && correct >= 3
                      ? 'text-[#10B981]'
                      : 'text-[#859397]'
                  }`}
                >
                  {answered}/{total}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Content Area */}
      {bankMode === 'summary' ? (
        <section className="rounded-xl bg-[#0F172A]/80 backdrop-blur-md border border-[#3c494c]/40 shadow-xl p-5 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#3c494c]/30 pb-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#dfe2f0]">
                {language === 'en'
                  ? 'Per-Modality & CLO Mastery Matrix'
                  : 'Matriks Penguasaan Mengikut Modaliti & CLO'}
              </h2>
              <p className="text-xs text-[#bbc9cd] mt-0.5">
                {language === 'en'
                  ? 'Click any modality card below to practice or review its 5 assessment questions.'
                  : 'Klik mana-mana kad modaliti di bawah untuk berlatih atau menyemak 5 soalannya.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBankMode('focus')}
              className="px-4 py-2 rounded-lg bg-[#22d3ee] text-[#001f25] font-mono-label text-xs font-semibold cursor-pointer self-start sm:self-auto"
            >
              {language === 'en' ? 'Resume Interactive Quiz' : 'Sambung Kuiz Interaktif'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {modalityStats.map(({ modality, answered, correct, total, pct }) => (
              <div
                key={modality.id}
                className="p-4 rounded-xl bg-[#171c25]/90 border border-[#3c494c]/45 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-label text-xs text-[#8aebff] font-semibold">
                      {modality.shortName}
                    </span>
                    <span
                      className={`font-mono-label text-xs font-semibold tabular-nums ${
                        answered === 0
                          ? 'text-[#859397]'
                          : pct >= 60
                          ? 'text-[#10B981]'
                          : 'text-[#F97316]'
                      }`}
                    >
                      {correct}/{total} ({pct}%)
                    </span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#dfe2f0] mt-1">
                    {modality.title[language]}
                  </h3>
                  <div className="mt-2.5 h-1.5 rounded-full bg-[#262a34] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        pct >= 60 ? 'bg-[#10B981]' : 'bg-[#22d3ee]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#3c494c]/30">
                  <span className="font-mono-label text-[11px] text-[#bbc9cd]">
                    {language === 'en'
                      ? `${answered}/${total} answered`
                      : `${answered}/${total} dijawab`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setModalityFilter(modality.id);
                      setBankMode('focus');
                    }}
                    className="px-3 py-1 rounded-md bg-[#262a34] hover:bg-[#31353f] border border-[#3c494c]/50 text-[#8aebff] font-mono-label text-[11px] cursor-pointer"
                  >
                    {language === 'en' ? 'Open 5 Questions' : 'Buka 5 Soalan'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : bankMode === 'list' ? (
        <section className="space-y-4">
          {filteredQuestions.map((item, idx) => {
            const selectedOption = answers[item.question.id] ?? null;
            return (
              <article
                key={item.question.id}
                className="rounded-xl bg-[#0F172A]/80 backdrop-blur-md border border-[#3c494c]/40 shadow-lg p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3c494c]/30 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-[#22d3ee]/15 border border-[#8aebff]/30 font-mono-label text-[11px] text-[#8aebff] font-semibold">
                      #{item.globalIndex} • {item.modalityShortName} (Q{item.modalityQuestionIndex}/5)
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-md font-mono-label text-[11px] border ${
                        item.cloCode === 'CLO3'
                          ? 'bg-[#F97316]/15 border-[#F97316]/40 text-[#F97316]'
                          : 'bg-[#6af2de]/15 border-[#6af2de]/40 text-[#6af2de]'
                      }`}
                    >
                      {item.question.cloTag}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onJumpToModalityStage(
                        item.modalityId,
                        item.question.rewatchStage,
                        item.question.rewatchTimestamp
                      )
                    }
                    className="px-3 py-1 rounded-md bg-[#262a34] hover:bg-[#31353f] border border-[#3c494c]/50 text-[#8aebff] font-mono-label text-[11px] flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>
                      {language === 'en'
                        ? `3D Stage ${item.question.rewatchStage}`
                        : `Tahap 3D ${item.question.rewatchStage}`}
                    </span>
                  </button>
                </div>

                <div>
                  <p className="font-mono-label text-[11px] text-[#bbc9cd] mb-1">
                    {idx + 1}. {item.question.topic[language]}
                  </p>
                  <h2 className="font-display text-lg font-semibold text-[#dfe2f0] leading-snug">
                    {item.question.stem[language]}
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {item.question.options.map((opt) => {
                    const isSelected = selectedOption === opt.key;
                    const isCorrectOption = opt.key === item.question.correctOption;

                    let containerClass =
                      'bg-[#171c25]/85 hover:bg-[#262a34]/85 border border-[#3c494c]/40';
                    let badgeClass = 'bg-[#31353f] text-[#bbc9cd]';

                    if (isSelected && isCorrectOption) {
                      containerClass = 'bg-[#10B981]/15 border-2 border-[#10B981]';
                      badgeClass = 'bg-[#10B981] text-[#001f25]';
                    } else if (isSelected && !isCorrectOption) {
                      containerClass = 'bg-[#F43F5E]/15 border-2 border-[#F43F5E]';
                      badgeClass = 'bg-[#F43F5E] text-[#001f25]';
                    }

                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => handleSelectOption(item, opt.key)}
                        className={`text-left p-3.5 rounded-xl transition-all flex items-start justify-between gap-3 cursor-pointer ${containerClass}`}
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={`w-7 h-7 rounded-lg font-mono-label text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 ${badgeClass}`}
                          >
                            {opt.key}
                          </span>
                          <div>
                            <span className="text-sm text-[#dfe2f0] font-semibold block">
                              {opt.title[language]}
                            </span>
                            <span className="font-mono-label text-[11px] text-[#bbc9cd]">
                              {opt.subtitle[language]}
                            </span>
                          </div>
                        </div>
                        {isSelected && isCorrectOption && (
                          <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-1" />
                        )}
                        {isSelected && !isCorrectOption && (
                          <XCircle className="w-4 h-4 text-[#F43F5E] shrink-0 mt-1" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedOption && (
                  <div
                    className={`rounded-lg border p-3.5 flex items-start gap-3 ${
                      selectedOption === item.question.correctOption
                        ? 'bg-[#10B981]/10 border-[#10B981]/40'
                        : 'bg-[#F43F5E]/10 border-[#F43F5E]/40'
                    }`}
                  >
                    {selectedOption === item.question.correctOption ? (
                      <ShieldCheck className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" />
                    ) : (
                      <Info className="w-5 h-5 text-[#F43F5E] shrink-0 mt-0.5" />
                    )}
                    <div className="text-xs">
                      <p className="font-semibold text-[#dfe2f0]">
                        {item.question.feedback[selectedOption].title[language]}
                      </p>
                      <p className="text-[#bbc9cd] mt-0.5">
                        {item.question.feedback[selectedOption].text[language]}
                      </p>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      ) : (
        /* Interactive Focus Mode */
        <>
          {/* Compact Question Navigator */}
          <section className="rounded-xl bg-[#0F172A]/75 border border-[#3c494c]/35 p-4">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="font-mono-label text-xs text-[#bbc9cd]">
                {language === 'en'
                  ? `Question Navigator (${safeIdx + 1} of ${filteredQuestions.length})`
                  : `Navigasi Soalan (${safeIdx + 1} daripada ${filteredQuestions.length})`}
              </span>
              <span className="font-mono-label text-[11px] text-[#8aebff]">
                {activeItem.modalityTitle[language]}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {filteredQuestions.map((item, idx) => {
                const ans = answers[item.question.id];
                const isCurrent = idx === safeIdx;
                const isCorrect = ans && ans === item.question.correctOption;
                const isWrong = ans && ans !== item.question.correctOption;

                return (
                  <button
                    key={item.question.id}
                    type="button"
                    title={`${item.modalityShortName} Q${item.modalityQuestionIndex}`}
                    onClick={() => setCurrentFilteredIdx(idx)}
                    className={`w-8 h-8 rounded-lg font-mono-label text-xs font-semibold transition-all cursor-pointer border ${
                      isCurrent
                        ? 'bg-[#22d3ee] text-[#001f25] border-[#8aebff] scale-105'
                        : isCorrect
                        ? 'bg-[#10B981]/20 text-[#10B981] border-[#10B981]/50'
                        : isWrong
                        ? 'bg-[#F43F5E]/20 text-[#F43F5E] border-[#F43F5E]/50'
                        : 'bg-[#171c25] text-[#bbc9cd] border-[#3c494c]/40 hover:border-[#8aebff]/50'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Active Question Card */}
          <section className="rounded-xl bg-[#0F172A]/80 backdrop-blur-md border border-[#3c494c]/40 shadow-xl p-5 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[#3c494c]/30">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-md bg-[#22d3ee]/15 border border-[#8aebff]/35 font-mono-label text-xs text-[#8aebff] font-semibold">
                  {activeItem.modalityShortName} • Q{activeItem.modalityQuestionIndex}/5
                </span>
                <span className="font-mono-label text-xs text-[#bbc9cd]">
                  #{activeItem.globalIndex} / {totalQuestions}
                </span>
              </div>
              <span
                className={`font-mono-label text-xs ${
                  activeItem.cloCode === 'CLO3' ? 'text-[#F97316]' : 'text-[#6af2de]'
                }`}
              >
                {activeItem.question.cloTag}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              {/* Stem + MCQ Options */}
              <div className="lg:col-span-7 flex flex-col gap-5">
                <div>
                  <div className="inline-flex items-center gap-2 text-[#8aebff] font-mono-label text-xs mb-2">
                    <HelpCircle className="w-4 h-4" />
                    <span>{activeItem.question.topic[language]}</span>
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#dfe2f0] leading-snug">
                    {activeItem.question.stem[language]}
                  </h2>
                </div>

                <div aria-label="Answer options" className="flex flex-col gap-3" role="radiogroup">
                  {activeItem.question.options.map((opt) => {
                    const selectedOption = answers[activeItem.question.id] ?? null;
                    const isSelected = selectedOption === opt.key;
                    const isCorrectOption = opt.key === activeItem.question.correctOption;

                    let containerClass =
                      'bg-[#171c25]/85 hover:bg-[#262a34]/85 border border-[#3c494c]/40';
                    let badgeClass = 'bg-[#31353f] text-[#bbc9cd]';
                    let subtitleClass = 'text-[#bbc9cd]';

                    if (isSelected && isCorrectOption) {
                      containerClass = 'bg-[#10B981]/15 border-2 border-[#10B981] shadow-lg';
                      badgeClass = 'bg-[#10B981] text-[#001f25]';
                      subtitleClass = 'text-[#10B981]';
                    } else if (isSelected && !isCorrectOption) {
                      containerClass = 'bg-[#F43F5E]/15 border-2 border-[#F43F5E] shadow-lg';
                      badgeClass = 'bg-[#F43F5E] text-[#001f25]';
                      subtitleClass = 'text-[#F43F5E]';
                    }

                    return (
                      <button
                        key={opt.key}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => handleSelectOption(activeItem, opt.key)}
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

              {/* Right Column: Matching 2D Physics Preview */}
              <div className="lg:col-span-5">
                <PhysicsSnippetPreview
                  snippetType={activeItem.question.snippetType}
                  language={language}
                />
              </div>
            </div>
          </section>

          {/* Instant Feedback Panel */}
          {answers[activeItem.question.id] && (
            <section
              className={`rounded-xl backdrop-blur-md border p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg ${
                answers[activeItem.question.id] === activeItem.question.correctOption
                  ? 'bg-[#10B981]/10 border-[#10B981]/40'
                  : 'bg-[#F43F5E]/10 border-[#F43F5E]/40'
              }`}
            >
              <div className="flex items-start gap-3.5">
                {answers[activeItem.question.id] === activeItem.question.correctOption ? (
                  <ShieldCheck className="w-6 h-6 text-[#10B981] shrink-0 mt-0.5" />
                ) : (
                  <Info className="w-6 h-6 text-[#F43F5E] shrink-0 mt-0.5" />
                )}
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#dfe2f0]">
                    {activeItem.question.feedback[answers[activeItem.question.id]].title[language]}
                  </h3>
                  <p className="text-sm text-[#bbc9cd] mt-0.5">
                    {activeItem.question.feedback[answers[activeItem.question.id]].text[language]}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onJumpToModalityStage(
                    activeItem.modalityId,
                    activeItem.question.rewatchStage,
                    activeItem.question.rewatchTimestamp
                  )
                }
                className="shrink-0 px-4 py-2.5 rounded-lg bg-[#22d3ee] hover:bg-[#8aebff] text-[#001f25] font-mono-label text-xs font-semibold flex items-center gap-2 transition-all duration-200 active:scale-95 shadow-md cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>
                  {language === 'en'
                    ? `Open ${activeItem.modalityShortName} 3D (Stage ${activeItem.question.rewatchStage})`
                    : `Buka 3D ${activeItem.modalityShortName} (Tahap ${activeItem.question.rewatchStage})`}
                </span>
              </button>
            </section>
          )}

          {/* Bottom Prev/Next Navigation */}
          <nav
            aria-label="Compiled question navigation"
            className="flex flex-wrap items-center justify-between gap-4 pt-1 pb-4"
          >
            <button
              type="button"
              disabled={safeIdx === 0}
              onClick={() => setCurrentFilteredIdx((prev) => Math.max(0, prev - 1))}
              className="px-5 py-2.5 rounded-lg bg-[#0F172A]/75 hover:bg-[#262a34] border border-[#3c494c]/40 text-[#dfe2f0] disabled:opacity-40 font-mono-label text-xs flex items-center gap-2 transition-all cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{language === 'en' ? 'Previous Question' : 'Soalan Sebelum'}</span>
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setBankMode('summary')}
                className="px-4 py-2.5 rounded-lg bg-[#262a34] hover:bg-[#31353f] border border-[#3c494c]/40 text-[#dfe2f0] font-mono-label text-xs cursor-pointer"
              >
                {language === 'en' ? 'View CLO Summary' : 'Lihat Ringkasan CLO'}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (safeIdx < filteredQuestions.length - 1) {
                    setCurrentFilteredIdx((prev) => prev + 1);
                  } else {
                    setBankMode('summary');
                  }
                }}
                className="px-6 py-2.5 rounded-lg bg-[#22d3ee] hover:bg-[#8aebff] text-[#001f25] font-mono-label text-xs font-semibold flex items-center gap-2 transition-all shadow-lg cursor-pointer"
              >
                <span>
                  {safeIdx < filteredQuestions.length - 1
                    ? language === 'en'
                      ? 'Next Question'
                      : 'Soalan Seterusnya'
                    : language === 'en'
                    ? 'Finish & View Summary'
                    : 'Tamat & Lihat Ringkasan'}
                </span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </nav>
        </>
      )}
    </main>
  );
}
