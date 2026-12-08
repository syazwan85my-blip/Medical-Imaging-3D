import { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { AppView, Language, ModalityId } from './types';
import { MODALITIES, MODALITY_MAP } from './data/modalities';
import { TopNavBar } from './components/TopNavBar';
import { SideNavBar } from './components/SideNavBar';
import { HomeDashboard } from './components/HomeDashboard';
import { ModuleViewer3D } from './components/ModuleViewer3D';
import { ParameterLab } from './components/ParameterLab';
import { CheckUnderstanding } from './components/CheckUnderstanding';

const STORAGE_KEY = 'medimaging3d_state_v1';

const DEFAULT_PROGRESS: Record<ModalityId, number> = MODALITIES.reduce((acc, m) => {
  acc[m.id] = m.defaultProgress;
  return acc;
}, {} as Record<ModalityId, number>);

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [language, setLanguage] = useState<Language>('en');
  const [selectedModalityId, setSelectedModalityId] = useState<ModalityId>('mri');
  const [stageNumber, setStageNumber] = useState<number>(3);
  const [searchQuery, setSearchQuery] = useState('');
  const [progressMap, setProgressMap] = useState<Record<ModalityId, number>>(DEFAULT_PROGRESS);
  const [rewatchBanner, setRewatchBanner] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Hydrate persisted progress & language
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.language === 'en' || parsed.language === 'bm') {
          setLanguage(parsed.language);
        }
        if (parsed.progressMap) {
          setProgressMap((prev) => ({ ...prev, ...parsed.progressMap }));
        }
        if (parsed.selectedModalityId && MODALITY_MAP[parsed.selectedModalityId as ModalityId]) {
          setSelectedModalityId(parsed.selectedModalityId);
        }
        if (typeof parsed.stageNumber === 'number') {
          setStageNumber(parsed.stageNumber);
        }
      }
    } catch {
      // Ignore invalid local storage
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ language, progressMap, selectedModalityId, stageNumber })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [language, progressMap, selectedModalityId, stageNumber]);

  const activeModality = MODALITY_MAP[selectedModalityId] || MODALITIES[2];

  const handleSelectModality = (id: ModalityId, stage = 1) => {
    setSelectedModalityId(id);
    setStageNumber(stage);
    setRewatchBanner(null);
    setActiveView('viewer');
  };

  const handleStageChange = (nextStage: number) => {
    setStageNumber(nextStage);
    setRewatchBanner(null);
    const stageProgress = Math.round((nextStage / 7) * 100);
    setProgressMap((prev) => ({
      ...prev,
      [selectedModalityId]: Math.max(prev[selectedModalityId] ?? 0, stageProgress),
    }));
  };

  const handleToggleLanguage = () => {
    setLanguage((prev) => (prev === 'en' ? 'bm' : 'en'));
  };

  const handleChallengeComplete = (modalityId: ModalityId) => {
    setProgressMap((prev) => ({
      ...prev,
      [modalityId]: Math.max(prev[modalityId] ?? 0, 85),
    }));
  };

  const handleQuizComplete = (modalityId: ModalityId, scorePercent: number) => {
    if (scorePercent >= 60) {
      setProgressMap((prev) => ({
        ...prev,
        [modalityId]: Math.max(prev[modalityId] ?? 0, 100),
      }));
    }
  };

  const handleRewatchStage = (stage: number, timestamp: string) => {
    setStageNumber(stage);
    setRewatchBanner(`${language === 'en' ? 'Jumped to' : 'Dilompat ke'} ${timestamp}`);
    setActiveView('viewer');
  };

  const handleResetProgress = () => {
    setProgressMap(DEFAULT_PROGRESS);
    setSelectedModalityId('mri');
    setStageNumber(3);
    setSettingsOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#0f131d] text-[#dfe2f0] relative">
      {/* Ambient Background Glows for Dashboard & Parameter Lab */}
      {(activeView === 'dashboard' || activeView === 'lab') && (
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
          <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-[#22d3ee]/10 blur-3xl" />
          <div className="absolute top-1/3 -right-32 w-96 h-96 rounded-full bg-[#0566d9]/10 blur-3xl" />
        </div>
      )}

      {activeView === 'viewer' ? (
        <ModuleViewer3D
          modality={activeModality}
          language={language}
          onToggleLanguage={handleToggleLanguage}
          stageNumber={stageNumber}
          onStageChange={handleStageChange}
          onNavigate={(view) => {
            setRewatchBanner(null);
            setActiveView(view);
          }}
          initialTimeBanner={rewatchBanner}
        />
      ) : activeView === 'quiz' ? (
        <CheckUnderstanding
          modality={activeModality}
          language={language}
          onToggleLanguage={handleToggleLanguage}
          onBackToModule={() => setActiveView('viewer')}
          onRewatchStage={handleRewatchStage}
          onQuizComplete={handleQuizComplete}
        />
      ) : (
        <>
          <TopNavBar
            activeView={activeView}
            onNavigate={(view) => setActiveView(view)}
            language={language}
            onToggleLanguage={handleToggleLanguage}
            searchQuery={searchQuery}
            onSearchChange={(q) => {
              setSearchQuery(q);
              if (activeView !== 'dashboard' && q.trim().length > 0) {
                setActiveView('dashboard');
              }
            }}
            onOpenHelp={() => setHelpOpen(true)}
            onLaunchAssignment={() => handleSelectModality('ct', 4)}
          />
          <div className="relative z-10 flex max-w-7xl mx-auto">
            <SideNavBar
              activeView={activeView}
              onNavigate={(view) => setActiveView(view)}
              language={language}
              onToggleLanguage={handleToggleLanguage}
              onOpenSettings={() => setSettingsOpen(true)}
            />
            {activeView === 'dashboard' ? (
              <HomeDashboard
                language={language}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                progressMap={progressMap}
                lastVisitedModality={selectedModalityId}
                lastVisitedStage={stageNumber}
                onSelectModality={handleSelectModality}
              />
            ) : (
              <ParameterLab
                key={selectedModalityId}
                modalityId={selectedModalityId}
                onSelectModality={(id) => setSelectedModalityId(id)}
                language={language}
                onChallengeComplete={handleChallengeComplete}
              />
            )}
          </div>
        </>
      )}

      {/* Help Modal */}
      {helpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="max-w-lg w-full rounded-xl bg-[#0F172A] border border-[#3c494c]/80 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#dfe2f0]">
                {language === 'en'
                  ? 'MedImaging3D — BMET Quick Guide'
                  : 'MedImaging3D — Panduan Ringkas BMET'}
              </h2>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="text-[#bbc9cd] hover:text-[#dfe2f0] cursor-pointer"
                aria-label="Close help"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2.5 text-sm text-[#bbc9cd]">
              <p>
                <strong className="text-[#8aebff]">
                  {language === 'en' ? '3D Controls:' : 'Kawalan 3D:'}
                </strong>{' '}
                {language === 'en'
                  ? 'Drag to orbit around the gantry or magnet cutaway, scroll to zoom, and click glowing hotspots to inspect hardware sub-assemblies.'
                  : 'Seret untuk mengorbit gantri atau magnet, tatal untuk zum, dan klik titik panas untuk memeriksa sub-komponen perkakasan.'}
              </p>
              <p>
                <strong className="text-[#6af2de]">
                  {language === 'en' ? 'Parameter Lab:' : 'Makmal Parameter:'}
                </strong>{' '}
                {language === 'en'
                  ? 'Adjust TR, TE, and Flip Angle to observe live Bloch signal weighting (T1, T2, PD) and clinical MRI artifacts.'
                  : 'Laraskan TR, TE, dan Sudut Flip untuk melihat pemberatan isyarat Bloch (T1, T2, PD) dan artifak MRI klinikal.'}
              </p>
              <p>
                <strong className="text-[#F97316]">CLO2 / PLO1:</strong>{' '}
                {language === 'en'
                  ? 'Use Check Understanding quizzes to verify conceptual mastery and jump straight back to any 3D animation stage.'
                  : 'Gunakan kuiz Semak Pemahaman untuk mengesahkan penguasaan konsep dan kembali terus ke mana-mana tahap animasi 3D.'}
              </p>
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#22d3ee] text-[#001f25] font-mono-label text-xs font-semibold cursor-pointer"
              >
                {language === 'en' ? 'Got it' : 'Faham'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {settingsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-xl bg-[#0F172A] border border-[#3c494c]/80 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#dfe2f0]">
                {language === 'en' ? 'Workspace Settings' : 'Tetapan Ruang Kerja'}
              </h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="text-[#bbc9cd] hover:text-[#dfe2f0] cursor-pointer"
                aria-label="Close settings"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg bg-[#171c25] border border-[#3c494c]/40">
                <span className="text-sm text-[#dfe2f0]">
                  {language === 'en' ? 'Interface Language' : 'Bahasa Antara Muka'}
                </span>
                <button
                  type="button"
                  onClick={handleToggleLanguage}
                  className="px-3 py-1 rounded-md bg-[#22d3ee] text-[#001f25] font-mono-label text-xs font-semibold cursor-pointer"
                >
                  {language === 'en' ? 'English (EN)' : 'Bahasa Melayu (BM)'}
                </button>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-[#171c25] border border-[#3c494c]/40">
                <span className="text-sm text-[#dfe2f0]">
                  {language === 'en' ? 'Reset Module Progress' : 'Set Semula Kemajuan Modul'}
                </span>
                <button
                  type="button"
                  onClick={handleResetProgress}
                  className="px-3 py-1 rounded-md bg-[#262a34] border border-[#F43F5E]/50 text-[#F43F5E] font-mono-label text-xs flex items-center gap-1.5 cursor-pointer hover:bg-[#F43F5E]/15"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{language === 'en' ? 'Reset' : 'Set Semula'}</span>
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#262a34] text-[#dfe2f0] font-mono-label text-xs cursor-pointer"
              >
                {language === 'en' ? 'Close' : 'Tutup'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
