export type Language = 'en' | 'bm';

export type AppView = 'dashboard' | 'viewer' | 'lab' | 'quiz' | 'clo_quiz' | 'records';

export type ModalityId =
  | 'xray'
  | 'ct'
  | 'mri'
  | 'us'
  | 'spect'
  | 'pet'
  | 'fluoro'
  | 'mammo'
  | 'dexa';

export type DifficultyTier = 'Foundation' | 'Intermediate' | 'Advanced';

export interface BilingualText {
  en: string;
  bm: string;
}

export interface HotspotInfo {
  id: string;
  label: BilingualText;
  description: BilingualText;
  color: 'primary' | 'rf-orange' | 'tertiary';
  // Normalized overlay anchor percentages on viewport (fallback / screen pin)
  topPercent: number;
  leftPercent: number;
  // 3D target focus position
  focusPoint: [number, number, number];
}

export interface StageContent {
  stageNumber: number;
  name: BilingualText;
  timelineMarker: string;
  timelinePercent: number;
  explanationTitle: BilingualText;
  explanationBody: BilingualText;
  tutorYear1: BilingualText;
  tutorYear4: BilingualText;
}

export interface LayerToggleItem {
  id: string;
  label: BilingualText;
  colorClass: string;
  dotColorClass: string;
}

export interface QuizQuestion {
  id: string;
  topic: BilingualText;
  cloTag: string;
  stem: BilingualText;
  options: {
    key: 'A' | 'B' | 'C' | 'D';
    title: BilingualText;
    subtitle: BilingualText;
  }[];
  correctOption: 'A' | 'B' | 'C' | 'D';
  feedback: Record<'A' | 'B' | 'C' | 'D', {
    title: BilingualText;
    text: BilingualText;
  }>;
  rewatchStage: number;
  rewatchTimestamp: string;
  snippetType: 'mri_relaxation' | 'xray_spectrum' | 'ct_hu' | 'us_echo' | 'nuc_decay';
}

export interface ModalityData {
  id: ModalityId;
  shortName: string;
  title: BilingualText;
  subtitle: BilingualText;
  difficulty: DifficultyTier;
  durationMin: number;
  defaultProgress: number;
  thumbnailUrl?: string;
  scaleLabel: BilingualText;
  fidelitySummary: BilingualText;
  legendItems: {
    label: string;
    color: 'primary' | 'rf-orange' | 'tertiary';
  }[];
  hotspots: HotspotInfo[];
  layers: LayerToggleItem[];
  stages: StageContent[];
  quizQuestions: QuizQuestion[];
}

export interface StudentProfile {
  studentName: string;
  studentId: string;
}

export type RecordModalityId = ModalityId | 'all';
export type RecordSource = 'csv_import' | 'excel_import' | 'quiz_attempt' | 'manual';

export interface StudentRecord {
  id: string;
  studentName: string;
  studentId: string;
  modalityId: RecordModalityId;
  quizScore: number;
  totalQuestions: number;
  correctAnswers: number;
  source: RecordSource;
  importBatchName: string;
  ownerUid: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ImportBatchRecord {
  id: string;
  fileName: string;
  fileType: 'csv' | 'xlsx' | 'xls';
  rowCount: number;
  createdAtMs: number;
}

