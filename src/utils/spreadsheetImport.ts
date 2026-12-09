import * as XLSX from 'xlsx';
import { ModalityId, RecordModalityId, RecordSource, StudentRecord } from '../types';

export interface ParsedStudentRow {
  studentName: string;
  studentId: string;
  modalityId: RecordModalityId;
  quizScore: number;
  totalQuestions: number;
  correctAnswers: number;
}

export interface SpreadsheetParseResult {
  fileName: string;
  fileType: 'csv' | 'xlsx' | 'xls';
  rows: ParsedStudentRow[];
  skippedCount: number;
  warnings: string[];
}

const VALID_MODALITIES: ModalityId[] = [
  'xray',
  'ct',
  'mri',
  'us',
  'spect',
  'pet',
  'fluoro',
  'mammo',
  'dexa',
];

function normalizeKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function normalizeModalityValue(raw: unknown): RecordModalityId {
  if (raw === null || raw === undefined) return 'all';
  const s = String(raw).trim().toLowerCase();
  if (!s) return 'all';
  if ((VALID_MODALITIES as string[]).includes(s)) return s as ModalityId;
  if (s.includes('x-ray') || s.includes('xray') || s.includes('sinar-x')) return 'xray';
  if (s.includes('ct')) {
    if (s.includes('pet')) return 'pet';
    return 'ct';
  }
  if (s.includes('mri') || s.includes('magnetic')) return 'mri';
  if (s.includes('ultra') || s === 'us' || s.includes('ultrabunyi')) return 'us';
  if (s.includes('spect')) return 'spect';
  if (s.includes('pet')) return 'pet';
  if (s.includes('fluoro') || s.includes('c-arm')) return 'fluoro';
  if (s.includes('mammo')) return 'mammo';
  if (s.includes('dexa') || s.includes('dxa') || s.includes('bone')) return 'dexa';
  return 'all';
}

function findColumnValue(row: Record<string, unknown>, candidates: string[]): unknown {
  const entries = Object.entries(row);
  for (const cand of candidates) {
    for (const [k, v] of entries) {
      if (normalizeKey(k) === cand) return v;
    }
  }
  for (const cand of candidates) {
    for (const [k, v] of entries) {
      if (normalizeKey(k).includes(cand)) return v;
    }
  }
  return undefined;
}

function parseScoreValues(
  rawScore: unknown,
  rawCorrect: unknown,
  rawTotal: unknown
): { quizScore: number; correctAnswers: number; totalQuestions: number } | null {
  let totalQuestions = Number(rawTotal);
  if (!Number.isFinite(totalQuestions) || totalQuestions < 1) {
    totalQuestions = 5;
  } else {
    totalQuestions = Math.min(100, Math.max(1, Math.round(totalQuestions)));
  }

  // Handle "4/5" format
  if (typeof rawScore === 'string' && rawScore.includes('/')) {
    const parts = rawScore.split('/');
    if (parts.length === 2) {
      const c = Number(parts[0].trim());
      const tot = Number(parts[1].trim());
      if (Number.isFinite(c) && Number.isFinite(tot) && tot > 0) {
        const clampedTot = Math.min(100, Math.max(1, Math.round(tot)));
        const clampedC = Math.min(clampedTot, Math.max(0, Math.round(c)));
        return {
          quizScore: Math.round((clampedC / clampedTot) * 100),
          correctAnswers: clampedC,
          totalQuestions: clampedTot,
        };
      }
    }
  }

  // Handle explicit numeric or "%" score
  if (rawScore !== undefined && rawScore !== null && String(rawScore).trim() !== '') {
    const cleaned = String(rawScore).replace('%', '').trim();
    const num = Number(cleaned);
    if (Number.isFinite(num)) {
      // Handle fractional scores like 0.85 if <= 1 and rawScore had decimal < 1
      const pct = num > 0 && num <= 1 && cleaned.includes('.') ? Math.round(num * 100) : Math.round(num);
      const quizScore = Math.min(100, Math.max(0, pct));
      const correctParsed = Number(rawCorrect);
      const correctAnswers = Number.isFinite(correctParsed)
        ? Math.min(totalQuestions, Math.max(0, Math.round(correctParsed)))
        : Math.min(totalQuestions, Math.max(0, Math.round((quizScore / 100) * totalQuestions)));
      return { quizScore, correctAnswers, totalQuestions };
    }
  }

  // Fallback to rawCorrect / totalQuestions
  if (rawCorrect !== undefined && rawCorrect !== null && String(rawCorrect).trim() !== '') {
    const c = Number(rawCorrect);
    if (Number.isFinite(c)) {
      const clampedC = Math.min(totalQuestions, Math.max(0, Math.round(c)));
      return {
        quizScore: Math.round((clampedC / totalQuestions) * 100),
        correctAnswers: clampedC,
        totalQuestions,
      };
    }
  }

  return null;
}

export async function parseStudentSpreadsheet(file: File): Promise<SpreadsheetParseResult> {
  const lower = file.name.toLowerCase();
  let fileType: 'csv' | 'xlsx' | 'xls' = 'csv';
  if (lower.endsWith('.xlsx')) fileType = 'xlsx';
  else if (lower.endsWith('.xls')) fileType = 'xls';

  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return {
      fileName: file.name.slice(0, 120),
      fileType,
      rows: [],
      skippedCount: 0,
      warnings: ['No sheets found in uploaded file.'],
    };
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawObjects = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  const rows: ParsedStudentRow[] = [];
  let skippedCount = 0;
  const warnings: string[] = [];

  rawObjects.forEach((rawRow, idx) => {
    const rawName = findColumnValue(rawRow, [
      'studentname',
      'fullname',
      'name',
      'namapelajar',
      'nama',
      'student',
    ]);
    const studentName = String(rawName ?? '').trim().slice(0, 120);
    if (!studentName) {
      skippedCount += 1;
      return;
    }

    const rawId = findColumnValue(rawRow, [
      'studentid',
      'matricno',
      'matricnumber',
      'matric',
      'nomatrik',
      'matrik',
      'id',
    ]);
    const studentId = String(rawId ?? '').trim().slice(0, 40);

    const rawScore = findColumnValue(rawRow, [
      'quizscore',
      'score',
      'marks',
      'mark',
      'markah',
      'percentage',
      'percent',
      'pct',
      'result',
      'grade',
    ]);
    const rawCorrect = findColumnValue(rawRow, [
      'correctanswers',
      'correct',
      'betul',
    ]);
    const rawTotal = findColumnValue(rawRow, [
      'totalquestions',
      'total',
      'soalan',
    ]);

    const parsedScore = parseScoreValues(rawScore, rawCorrect, rawTotal);
    if (!parsedScore) {
      skippedCount += 1;
      if (warnings.length < 5) {
        warnings.push(`Row ${idx + 2} (${studentName}): missing or invalid score.`);
      }
      return;
    }

    const rawModality = findColumnValue(rawRow, [
      'modalityid',
      'modality',
      'module',
      'topic',
      'modaliti',
      'modul',
    ]);
    const modalityId = normalizeModalityValue(rawModality);

    rows.push({
      studentName,
      studentId,
      modalityId,
      quizScore: parsedScore.quizScore,
      totalQuestions: parsedScore.totalQuestions,
      correctAnswers: parsedScore.correctAnswers,
    });
  });

  return {
    fileName: file.name.slice(0, 120),
    fileType,
    rows,
    skippedCount,
    warnings,
  };
}

export function downloadSampleCsvTemplate() {
  const sampleRows = [
    ['Student Name', 'Student ID', 'Modality', 'Quiz Score', 'Correct', 'Total Questions'],
    ['Aiman Hakim bin Razak', '51221123045', 'mri', 90, 4, 5],
    ['Nurul Izzah binti Zulkifli', '51221123078', 'ct', 80, 4, 5],
    ['Muhammad Danish Irfan', '51221123102', 'xray', 100, 5, 5],
    ['Siti Hajar binti Azman', '51221123119', 'us', 60, 3, 5],
  ];
  const csvContent = sampleRows.map((r) => r.join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'medimaging3d_student_quiz_template.csv';
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadSampleExcelTemplate() {
  const sampleData = [
    {
      'Student Name': 'Aiman Hakim bin Razak',
      'Student ID': '51221123045',
      Modality: 'mri',
      'Quiz Score': 90,
      Correct: 4,
      'Total Questions': 5,
    },
    {
      'Student Name': 'Nurul Izzah binti Zulkifli',
      'Student ID': '51221123078',
      Modality: 'ct',
      'Quiz Score': 80,
      Correct: 4,
      'Total Questions': 5,
    },
    {
      'Student Name': 'Muhammad Danish Irfan',
      'Student ID': '51221123102',
      Modality: 'xray',
      'Quiz Score': 100,
      Correct: 5,
      'Total Questions': 5,
    },
    {
      'Student Name': 'Siti Hajar binti Azman',
      'Student ID': '51221123119',
      Modality: 'us',
      'Quiz Score': 60,
      Correct: 3,
      'Total Questions': 5,
    },
  ];
  const ws = XLSX.utils.json_to_sheet(sampleData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'QuizScores');
  XLSX.writeFile(wb, 'medimaging3d_student_quiz_template.xlsx');
}

export function exportRecordsToCsv(records: StudentRecord[]) {
  const header = [
    'Student Name',
    'Student ID',
    'Modality',
    'Quiz Score (%)',
    'Correct Answers',
    'Total Questions',
    'Source',
    'Batch / Session',
  ];
  const escape = (val: string | number) => {
    const s = String(val);
    return s.includes(',') || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const sourceLabel: Record<RecordSource, string> = {
    csv_import: 'CSV Import',
    excel_import: 'Excel Import',
    quiz_attempt: 'Live Quiz',
    manual: 'Manual Entry',
  };
  const lines = [
    header.join(','),
    ...records.map((r) =>
      [
        escape(r.studentName),
        escape(r.studentId),
        escape(r.modalityId.toUpperCase()),
        r.quizScore,
        r.correctAnswers,
        r.totalQuestions,
        escape(sourceLabel[r.source] || r.source),
        escape(r.importBatchName),
      ].join(',')
    ),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'medimaging3d_student_records.csv';
  a.click();
  URL.revokeObjectURL(url);
}
