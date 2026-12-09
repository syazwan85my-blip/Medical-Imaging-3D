import { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  AppView,
  Language,
  ModalityId,
  RecordModalityId,
  StudentProfile,
  StudentRecord,
} from './types';
import { MODALITIES, MODALITY_MAP } from './data/modalities';
import {
  auth,
  checkIsAdmin,
  db,
  handleFirestoreError,
  OperationType,
  sanitizeFirestoreId,
} from './firebase';
import { TopNavBar } from './components/TopNavBar';
import { SideNavBar } from './components/SideNavBar';
import { HomeDashboard } from './components/HomeDashboard';
import { ModuleViewer3D } from './components/ModuleViewer3D';
import { ParameterLab } from './components/ParameterLab';
import { CheckUnderstanding } from './components/CheckUnderstanding';
import { QuizCloBank } from './components/QuizCloBank';
import { StudentNameGate } from './components/StudentNameGate';
import { StudentRecordsModule } from './components/StudentRecordsModule';

const STORAGE_KEY = 'medimaging3d_state_v1';
const STUDENT_SESSION_KEY = 'medimaging3d_student_session_v1';
const PENDING_QUIZ_KEY = 'medimaging3d_pending_quiz_v1';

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

  // Student check-in state (required before entering system)
  const [activeStudent, setActiveStudent] = useState<StudentProfile | null>(() => {
    try {
      const saved = sessionStorage.getItem(STUDENT_SESSION_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.studentName === 'string' && parsed.studentName.trim()) {
          return {
            studentName: parsed.studentName.trim().slice(0, 120),
            studentId: typeof parsed.studentId === 'string' ? parsed.studentId.slice(0, 40) : '',
          };
        }
      }
    } catch {
      // Ignore storage error
    }
    return null;
  });

  // Firebase Auth & Admin state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Local pending quiz scores (cached if student takes quiz before Google Auth)
  const [pendingLocalRecords, setPendingLocalRecords] = useState<StudentRecord[]>(() => {
    try {
      const saved = localStorage.getItem(PENDING_QUIZ_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore
    }
    return [];
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      const adminStatus = await checkIsAdmin(nextUser);
      setIsAdmin(adminStatus);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(PENDING_QUIZ_KEY, JSON.stringify(pendingLocalRecords));
    } catch {
      // Ignore quota errors
    }
  }, [pendingLocalRecords]);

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

  const handleEnterSystem = (
    profile: StudentProfile,
    targetView: 'dashboard' | 'records' = 'dashboard'
  ) => {
    setActiveStudent(profile);
    try {
      sessionStorage.setItem(STUDENT_SESSION_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage errors
    }
    setActiveView(targetView);
  };

  const handleSwitchStudent = () => {
    setActiveStudent(null);
    try {
      sessionStorage.removeItem(STUDENT_SESSION_KEY);
    } catch {
      // Ignore
    }
  };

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

  const handleQuizComplete = (
    modalityId: RecordModalityId,
    scorePercent: number,
    correctCount = 0,
    totalQuestions = 5
  ) => {
    if (modalityId !== 'all' && scorePercent >= 60) {
      setProgressMap((prev) => ({
        ...prev,
        [modalityId]: Math.max(prev[modalityId] ?? 0, 100),
      }));
    }

    if (!activeStudent) return;

    const clampedScore = Math.min(100, Math.max(0, Math.round(scorePercent)));
    const clampedTotal = Math.min(100, Math.max(1, Math.round(totalQuestions)));
    const clampedCorrect = Math.min(clampedTotal, Math.max(0, Math.round(correctCount)));
    const keyPart = sanitizeFirestoreId(
      activeStudent.studentId || activeStudent.studentName,
      56
    );
    const batchLabel = modalityId === 'all' ? 'Compiled Quiz & CLO' : 'Live Quiz Session';

    if (user && user.emailVerified) {
      const docId = sanitizeFirestoreId(
        `quiz_${user.uid.slice(0, 16)}_${keyPart}_${modalityId}`,
        120
      );
      const docRef = doc(db, 'studentRecords', docId);
      const payloadBase = {
        studentName: activeStudent.studentName.slice(0, 120),
        studentId: activeStudent.studentId.slice(0, 40),
        quizScore: clampedScore,
        totalQuestions: clampedTotal,
        correctAnswers: clampedCorrect,
        source: 'quiz_attempt' as const,
        importBatchName: batchLabel,
        updatedAt: serverTimestamp(),
      };

      getDoc(docRef)
        .then((snap) => {
          if (snap.exists()) {
            return updateDoc(docRef, payloadBase);
          }
          return setDoc(docRef, {
            ...payloadBase,
            modalityId,
            ownerUid: user.uid,
            createdAt: serverTimestamp(),
          });
        })
        .catch((err) => {
          handleFirestoreError(err, OperationType.WRITE, `studentRecords/${docId}`);
        });
    } else {
      const localId = `local_${keyPart}_${modalityId}`;
      const nextRec: StudentRecord = {
        id: localId,
        studentName: activeStudent.studentName,
        studentId: activeStudent.studentId,
        modalityId,
        quizScore: clampedScore,
        totalQuestions: clampedTotal,
        correctAnswers: clampedCorrect,
        source: 'quiz_attempt',
        importBatchName: batchLabel,
        ownerUid: 'local',
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };
      setPendingLocalRecords((prev) => [
        nextRec,
        ...prev.filter((item) => item.id !== localId),
      ]);
    }
  };

  const handleRewatchStage = (stage: number, timestamp: string) => {
    setStageNumber(stage);
    setRewatchBanner(`${language === 'en' ? 'Jumped to' : 'Dilompat ke'} ${timestamp}`);
    setActiveView('viewer');
  };

  const handleJumpFromCompiledQuiz = (
    modalityId: ModalityId,
    stage: number,
    timestamp: string
  ) => {
    setSelectedModalityId(modalityId);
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

  if (!activeStudent) {
    return (
      <StudentNameGate
        language={language}
        onToggleLanguage={handleToggleLanguage}
        onEnterSystem={handleEnterSystem}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0f131d] text-[#dfe2f0] relative">
      {/* Ambient Background Glows for Dashboard, Parameter Lab, Quiz & CLO & Student Records */}
      {(activeView === 'dashboard' ||
        activeView === 'lab' ||
        activeView === 'clo_quiz' ||
        activeView === 'records') && (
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
          onOpenCompiledQuiz={() => setActiveView('clo_quiz')}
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
            studentProfile={activeStudent}
            onSwitchStudent={handleSwitchStudent}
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
            ) : activeView === 'lab' ? (
              <ParameterLab
                key={selectedModalityId}
                modalityId={selectedModalityId}
                onSelectModality={(id) => setSelectedModalityId(id)}
                language={language}
                onChallengeComplete={handleChallengeComplete}
              />
            ) : activeView === 'clo_quiz' ? (
              <QuizCloBank
                language={language}
                onJumpToModalityStage={handleJumpFromCompiledQuiz}
                onQuizComplete={handleQuizComplete}
              />
            ) : (
              <StudentRecordsModule
                language={language}
                user={user}
                authReady={authReady}
                isAdmin={isAdmin}
                activeStudent={activeStudent}
                pendingLocalRecords={pendingLocalRecords}
                onClearPendingLocalRecords={() => setPendingLocalRecords([])}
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
                  ? 'Adjust acquisition parameters to observe live signal contrast and clinical artifacts for each imaging modality.'
                  : 'Laraskan parameter pemerolehan untuk melihat kontras isyarat langsung dan artifak klinikal bagi setiap modaliti.'}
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
                  {language === 'en' ? 'Switch Student' : 'Tukar Pelajar'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen(false);
                    handleSwitchStudent();
                  }}
                  className="px-3 py-1 rounded-md bg-[#262a34] border border-[#8aebff]/50 text-[#8aebff] font-mono-label text-xs cursor-pointer"
                >
                  {activeStudent.studentName}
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
