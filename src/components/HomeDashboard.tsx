import { ArrowRight, Brain, ClipboardList, Clock, PlayCircle, Search } from 'lucide-react';
import { Language, ModalityData, ModalityId } from '../types';
import { MODALITIES, UI_COPY } from '../data/modalities';
import { ModalityThumbnail } from './ModalityThumbnail';

interface HomeDashboardProps {
  language: Language;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  progressMap: Record<ModalityId, number>;
  lastVisitedModality: ModalityId;
  lastVisitedStage: number;
  onSelectModality: (id: ModalityId, stage?: number) => void;
}

const DIFFICULTY_STYLES: Record<ModalityData['difficulty'], string> = {
  Foundation: 'bg-[#10B981]/20 text-[#10B981] border-[#10B981]/30',
  Intermediate: 'bg-[#F59E0B]/20 text-[#F59E0B] border-[#F59E0B]/30',
  Advanced: 'bg-[#F43F5E]/20 text-[#F43F5E] border-[#F43F5E]/30',
};

export function HomeDashboard({
  language,
  searchQuery,
  onSearchChange,
  progressMap,
  lastVisitedModality,
  lastVisitedStage,
  onSelectModality,
}: HomeDashboardProps) {
  const t = UI_COPY[language];
  const query = searchQuery.toLowerCase().trim();

  const filteredModalities = MODALITIES.filter((m) => {
    if (!query) return true;
    return (
      m.title.en.toLowerCase().includes(query) ||
      m.title.bm.toLowerCase().includes(query) ||
      m.subtitle.en.toLowerCase().includes(query) ||
      m.subtitle.bm.toLowerCase().includes(query) ||
      m.shortName.toLowerCase().includes(query)
    );
  });

  const continueModality =
    MODALITIES.find((m) => m.id === lastVisitedModality) || MODALITIES[2];
  const continueProgress = progressMap[continueModality.id] ?? continueModality.defaultProgress;
  const continueStageObj =
    continueModality.stages[Math.min(Math.max(lastVisitedStage - 1, 0), 6)];

  return (
    <main className="flex-1 px-4 sm:px-6 py-6 space-y-6">
      {/* Mobile Search Bar */}
      <div className="md:hidden relative">
        <Search className="w-4 h-4 absolute left-3 top-3 text-[#bbc9cd]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={t.searchPlaceholder}
          className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#0F172A]/75 backdrop-blur-md border border-[#3c494c]/40 text-[#dfe2f0] placeholder-[#bbc9cd]/70 text-xs focus:outline-none focus:border-[#22d3ee]"
        />
      </div>

      {/* Class Assignments Banner */}
      <section className="rounded-xl bg-[#0F172A]/75 backdrop-blur-md border border-[#8aebff]/25 p-5 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-[#22d3ee]/20 text-[#8aebff] flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono-label text-[11px] text-[#8aebff] font-medium">
                {t.assignmentTag}
              </span>
              <span className="text-[#3c494c]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono-label text-[11px] text-[#F59E0B]">{t.dueFriday}</span>
            </div>
            <p className="font-display text-base sm:text-lg font-semibold text-[#dfe2f0] mt-1">
              {t.assignmentBanner}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onSelectModality('ct', 4)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#22d3ee] text-[#005763] font-mono-label text-xs font-semibold hover:bg-[#8aebff] transition-all duration-200 active:scale-95 shrink-0 cursor-pointer whitespace-nowrap"
        >
          <span>{t.launchCt}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>

      {/* Continue Learning Horizontal Strip */}
      <section className="rounded-xl bg-[#0F172A]/75 backdrop-blur-md border border-[#3c494c]/40 p-5 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#0566d9]/20 text-[#adc6ff] flex items-center justify-center shrink-0 border border-[#adc6ff]/30">
              <Brain className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="font-mono-label text-[11px] text-[#bbc9cd] uppercase tracking-wider">
                {t.continueLearning}
              </p>
              <h2 className="font-display text-xl text-[#dfe2f0] font-semibold">
                {continueModality.title[language]}
              </h2>
              <div className="flex items-center gap-3">
                <div className="w-40 sm:w-56 h-2 rounded-full bg-[#31353f] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#22d3ee] transition-all duration-300"
                    style={{ width: `${continueProgress}%` }}
                  />
                </div>
                <span className="font-mono-label text-xs text-[#8aebff] tabular-nums">
                  {continueProgress}% • {language === 'en' ? 'Stage' : 'Tahap'}{' '}
                  {continueStageObj.stageNumber} {language === 'en' ? 'of' : 'daripada'} 7
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectModality(continueModality.id, continueStageObj.stageNumber)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#262a34]/80 border border-[#8aebff]/40 text-[#8aebff] font-mono-label text-xs hover:bg-[#22d3ee] hover:text-[#005763] transition-all duration-200 active:scale-95 shrink-0 cursor-pointer whitespace-nowrap"
          >
            <PlayCircle className="w-4 h-4" />
            <span>
              {language === 'en' ? 'Resume' : 'Sambung'}{' '}
              {continueStageObj.name[language]}
            </span>
          </button>
        </div>
      </section>

      {/* Modalities Grid Header */}
      <div className="flex items-center justify-between pt-2">
        <div>
          <h1 className="font-display text-2xl text-[#dfe2f0] font-semibold">
            {t.imagingModalities}
          </h1>
          <p className="text-xs text-[#bbc9cd] mt-0.5">{t.imagingModalitiesSub}</p>
        </div>
        <span className="font-mono-label text-xs text-[#bbc9cd] tabular-nums">
          {filteredModalities.length === MODALITIES.length
            ? t.modulesCount
            : `${filteredModalities.length} / 9`}
        </span>
      </div>

      {/* 3-Column Modality Cards Grid */}
      {filteredModalities.length === 0 ? (
        <div className="rounded-xl bg-[#0F172A]/75 border border-[#3c494c]/40 p-10 text-center space-y-3">
          <p className="font-display text-lg text-[#dfe2f0]">
            {language === 'en' ? 'No matching modalities found' : 'Tiada modaliti sepadan ditemui'}
          </p>
          <p className="text-sm text-[#bbc9cd]">
            {language === 'en'
              ? 'Try searching for MRI, CT, kVp, Doppler, or PET.'
              : 'Cuba cari MRI, CT, kVp, Doppler, atau PET.'}
          </p>
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="px-4 py-2 rounded-lg bg-[#22d3ee] text-[#005763] font-mono-label text-xs font-semibold cursor-pointer"
          >
            {language === 'en' ? 'Reset Search' : 'Set Semula Carian'}
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredModalities.map((mod) => {
            const pct = progressMap[mod.id] ?? mod.defaultProgress;
            const circumference = 94.2;
            const dashOffset = circumference - (circumference * pct) / 100;

            return (
              <article
                key={mod.id}
                onClick={() => onSelectModality(mod.id, mod.id === 'mri' ? 3 : 1)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectModality(mod.id, mod.id === 'mri' ? 3 : 1);
                  }
                }}
                className="group rounded-xl bg-[#0F172A]/75 backdrop-blur-md border border-[#3c494c]/40 hover:border-[#8aebff]/50 overflow-hidden shadow-lg transition-all duration-200 flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee]"
              >
                <div className="relative h-40 overflow-hidden bg-[#0a0e17]">
                  <ModalityThumbnail modality={mod} />
                  <span
                    className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-full border font-mono-label text-[11px] backdrop-blur-md ${
                      DIFFICULTY_STYLES[mod.difficulty]
                    }`}
                  >
                    {t.difficulty[mod.difficulty]}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#dfe2f0] group-hover:text-[#8aebff] transition-colors">
                      {mod.title[language]}
                    </h3>
                    <p className="text-xs text-[#bbc9cd] mt-1">{mod.subtitle[language]}</p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#3c494c]/25">
                    <div className="flex items-center gap-1.5 text-[#bbc9cd] font-mono-label text-xs tabular-nums">
                      <Clock className="w-4 h-4" />
                      <span>{mod.durationMin} min</span>
                    </div>

                    <div className="relative w-10 h-10 flex items-center justify-center">
                      <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
                        <circle
                          className="text-[#31353f]"
                          cx="18"
                          cy="18"
                          fill="none"
                          r="15"
                          stroke="currentColor"
                          strokeWidth="3"
                        />
                        <circle
                          className="text-[#22d3ee] transition-all duration-300"
                          cx="18"
                          cy="18"
                          fill="none"
                          r="15"
                          stroke="currentColor"
                          strokeDasharray={circumference}
                          strokeDashoffset={dashOffset}
                          strokeLinecap="round"
                          strokeWidth="3"
                        />
                      </svg>
                      <span className="absolute font-mono-label text-[10px] text-[#dfe2f0] tabular-nums">
                        {pct}%
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Subtle Footer */}
      <footer className="pt-6 pb-8 border-t border-[#3c494c]/25 flex flex-col sm:flex-row items-center justify-between gap-2 text-[#bbc9cd] font-mono-label text-[11px]">
        <span>{t.footerLeft}</span>
        <span>{t.footerRight}</span>
      </footer>
    </main>
  );
}
