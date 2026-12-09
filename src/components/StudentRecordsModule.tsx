import { ChangeEvent, DragEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  LogIn,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UploadCloud,
  Users,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ImportBatchRecord,
  Language,
  RecordModalityId,
  StudentProfile,
  StudentRecord,
} from '../types';
import { MODALITIES } from '../data/modalities';
import {
  db,
  handleFirestoreError,
  OperationType,
  sanitizeFirestoreId,
  signInWithGoogle,
  signOutUser,
} from '../firebase';
import {
  downloadSampleCsvTemplate,
  downloadSampleExcelTemplate,
  exportRecordsToCsv,
  ParsedStudentRow,
  parseStudentSpreadsheet,
  SpreadsheetParseResult,
} from '../utils/spreadsheetImport';

interface StudentRecordsModuleProps {
  language: Language;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  activeStudent: StudentProfile;
  pendingLocalRecords: StudentRecord[];
  onClearPendingLocalRecords: () => void;
}

export function StudentRecordsModule({
  language,
  user,
  authReady,
  isAdmin,
  activeStudent,
  pendingLocalRecords,
  onClearPendingLocalRecords,
}: StudentRecordsModuleProps) {
  const [records, setRecords] = useState<StudentRecord[]>([]);
  const [batches, setBatches] = useState<ImportBatchRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  const [queuedImport, setQueuedImport] = useState<SpreadsheetParseResult | null>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [modalityFilter, setModalityFilter] = useState<string>('all_filter');

  // Manual Entry State
  const [manualName, setManualName] = useState('');
  const [manualId, setManualId] = useState('');
  const [manualModality, setManualModality] = useState<RecordModalityId>('mri');
  const [manualScore, setManualScore] = useState('80');

  const fetchDatabaseRecords = async () => {
    if (!authReady || !user || !user.emailVerified) {
      setRecords([]);
      setBatches([]);
      return;
    }

    setLoading(true);
    try {
      const recordsRef = collection(db, 'studentRecords');
      const q = isAdmin
        ? query(recordsRef, orderBy('updatedAt', 'desc'), limit(250))
        : query(recordsRef, where('ownerUid', '==', user.uid), limit(100));

      const snap = await getDocs(q);
      const loaded: StudentRecord[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          studentName: String(data.studentName ?? ''),
          studentId: String(data.studentId ?? ''),
          modalityId: (data.modalityId as RecordModalityId) || 'all',
          quizScore: Number(data.quizScore ?? 0),
          totalQuestions: Number(data.totalQuestions ?? 5),
          correctAnswers: Number(data.correctAnswers ?? 0),
          source: data.source || 'manual',
          importBatchName: String(data.importBatchName ?? ''),
          ownerUid: String(data.ownerUid ?? ''),
          createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
          updatedAtMs: data.updatedAt?.toMillis ? data.updatedAt.toMillis() : Date.now(),
        };
      });
      loaded.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      setRecords(loaded);

      if (isAdmin) {
        const batchQ = query(
          collection(db, 'importBatches'),
          orderBy('createdAt', 'desc'),
          limit(10)
        );
        const batchSnap = await getDocs(batchQ);
        const loadedBatches: ImportBatchRecord[] = batchSnap.docs.map((b) => {
          const bd = b.data();
          return {
            id: b.id,
            fileName: String(bd.fileName ?? ''),
            fileType: (bd.fileType as 'csv' | 'xlsx' | 'xls') || 'csv',
            rowCount: Number(bd.rowCount ?? 0),
            createdAtMs: bd.createdAt?.toMillis ? bd.createdAt.toMillis() : Date.now(),
          };
        });
        setBatches(loadedBatches);
      } else {
        setBatches([]);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'studentRecords');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchDatabaseRecords();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid, isAdmin]);

  const populateDatabaseFromImport = async (parsed: SpreadsheetParseResult) => {
    if (!user || !user.emailVerified) {
      setQueuedImport(parsed);
      setStatusBanner({
        type: 'warning',
        message:
          language === 'en'
            ? `Parsed ${parsed.rows.length} student row(s) from "${parsed.fileName}". Sign in with Google to auto-populate the Firestore database.`
            : `${parsed.rows.length} rekod pelajar dibaca daripada "${parsed.fileName}". Log masuk dengan Google untuk mengisi pangkalan data secara automatik.`,
      });
      return;
    }

    if (!isAdmin) {
      setStatusBanner({
        type: 'error',
        message:
          language === 'en'
            ? 'Only the authorized lecturer account can bulk-import student rosters.'
            : 'Hanya akaun pensyarah yang dibenarkan boleh mengimport senarai pelajar secara pukal.',
      });
      return;
    }

    if (parsed.rows.length === 0) {
      setStatusBanner({
        type: 'warning',
        message:
          language === 'en'
            ? 'No valid student rows with names and quiz scores were found in that file.'
            : 'Tiada baris pelajar yang sah dengan nama dan skor kuiz ditemui dalam fail tersebut.',
      });
      return;
    }

    setUploading(true);
    try {
      const sourceType = parsed.fileType === 'csv' ? 'csv_import' : 'excel_import';
      const rows = parsed.rows.slice(0, 1000);

      // Deduplicate within file by deterministic document ID
      const deduped = new Map<string, ParsedStudentRow>();
      for (const row of rows) {
        const keyPart = sanitizeFirestoreId(row.studentId || row.studentName, 64);
        const docId = sanitizeFirestoreId(`rec_${keyPart}_${row.modalityId}`, 120);
        deduped.set(docId, row);
      }

      const entries = Array.from(deduped.entries());
      const CHUNK_SIZE = 400;
      for (let i = 0; i < entries.length; i += CHUNK_SIZE) {
        const chunk = entries.slice(i, i + CHUNK_SIZE);
        const batch = writeBatch(db);
        for (const [docId, row] of chunk) {
          const ref = doc(db, 'studentRecords', docId);
          batch.set(ref, {
            studentName: row.studentName,
            studentId: row.studentId,
            modalityId: row.modalityId,
            quizScore: row.quizScore,
            totalQuestions: row.totalQuestions,
            correctAnswers: row.correctAnswers,
            source: sourceType,
            importBatchName: parsed.fileName.slice(0, 120),
            ownerUid: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      }

      const batchDocId = sanitizeFirestoreId(`batch_${Date.now()}_${parsed.fileName}`, 120);
      await setDoc(doc(db, 'importBatches', batchDocId), {
        fileName: parsed.fileName.slice(0, 120),
        fileType: parsed.fileType,
        rowCount: entries.length,
        uploadedByUid: user.uid,
        createdAt: serverTimestamp(),
      });

      setQueuedImport(null);
      setStatusBanner({
        type: 'success',
        message:
          language === 'en'
            ? `Auto-populated ${entries.length} student record(s) from "${parsed.fileName}" into the system database.`
            : `${entries.length} rekod pelajar daripada "${parsed.fileName}" telah berjaya diisi ke dalam pangkalan data sistem.`,
      });
      await fetchDatabaseRecords();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'studentRecords');
    } finally {
      setUploading(false);
    }
  };

  // If user signs in after picking a file, auto-populate immediately
  useEffect(() => {
    if (queuedImport && user && user.emailVerified && isAdmin) {
      void populateDatabaseFromImport(queuedImport);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, isAdmin]);

  const handleFile = async (file: File) => {
    try {
      const parsed = await parseStudentSpreadsheet(file);
      await populateDatabaseFromImport(parsed);
    } catch (err) {
      setStatusBanner({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to parse file. Please upload a valid .csv, .xlsx, or .xls file.',
      });
    }
  };

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const handleSyncPendingLocal = async () => {
    if (!user || !user.emailVerified || pendingLocalRecords.length === 0) return;
    setUploading(true);
    try {
      const batch = writeBatch(db);
      for (const rec of pendingLocalRecords.slice(0, 200)) {
        const keyPart = sanitizeFirestoreId(rec.studentId || rec.studentName, 56);
        const docId = sanitizeFirestoreId(
          `quiz_${user.uid.slice(0, 16)}_${keyPart}_${rec.modalityId}`,
          120
        );
        batch.set(doc(db, 'studentRecords', docId), {
          studentName: rec.studentName.slice(0, 120),
          studentId: rec.studentId.slice(0, 40),
          modalityId: rec.modalityId,
          quizScore: Math.min(100, Math.max(0, Math.round(rec.quizScore))),
          totalQuestions: Math.min(100, Math.max(1, Math.round(rec.totalQuestions))),
          correctAnswers: Math.min(
            rec.totalQuestions,
            Math.max(0, Math.round(rec.correctAnswers))
          ),
          source: 'quiz_attempt',
          importBatchName: rec.importBatchName.slice(0, 120) || 'Live Quiz Session',
          ownerUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      onClearPendingLocalRecords();
      setStatusBanner({
        type: 'success',
        message:
          language === 'en'
            ? `Synced ${pendingLocalRecords.length} local quiz score(s) to the cloud database.`
            : `${pendingLocalRecords.length} skor kuiz tempatan berjaya disegerakkan ke pangkalan data awan.`,
      });
      await fetchDatabaseRecords();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'studentRecords');
    } finally {
      setUploading(false);
    }
  };

  const handleManualAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !user.emailVerified) return;
    const trimmedName = manualName.trim().slice(0, 120);
    if (!trimmedName) return;
    const scoreNum = Math.min(100, Math.max(0, Math.round(Number(manualScore) || 0)));
    const totalQ = 5;
    const correctA = Math.round((scoreNum / 100) * totalQ);

    const keyPart = sanitizeFirestoreId(manualId.trim() || trimmedName, 64);
    const docId = sanitizeFirestoreId(`rec_${keyPart}_${manualModality}`, 120);

    setUploading(true);
    try {
      await setDoc(doc(db, 'studentRecords', docId), {
        studentName: trimmedName,
        studentId: manualId.trim().slice(0, 40),
        modalityId: manualModality,
        quizScore: scoreNum,
        totalQuestions: totalQ,
        correctAnswers: correctA,
        source: isAdmin ? 'manual' : 'quiz_attempt',
        importBatchName: isAdmin ? 'Manual Entry' : 'Student Entry',
        ownerUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setManualName('');
      setManualId('');
      setStatusBanner({
        type: 'success',
        message:
          language === 'en'
            ? `Saved record for ${trimmedName} (${scoreNum}%).`
            : `Rekod disimpan untuk ${trimmedName} (${scoreNum}%).`,
      });
      await fetchDatabaseRecords();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `studentRecords/${docId}`);
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteRecord = async (recordId: string) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'studentRecords', recordId));
      setRecords((prev) => prev.filter((r) => r.id !== recordId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `studentRecords/${recordId}`);
    }
  };

  const displayedRecords = useMemo(() => {
    const base = user && user.emailVerified ? records : pendingLocalRecords;
    return base.filter((r) => {
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        r.studentName.toLowerCase().includes(q) ||
        r.studentId.toLowerCase().includes(q) ||
        r.importBatchName.toLowerCase().includes(q);
      const matchesMod = modalityFilter === 'all_filter' || r.modalityId === modalityFilter;
      return matchesSearch && matchesMod;
    });
  }, [user, records, pendingLocalRecords, searchTerm, modalityFilter]);

  const stats = useMemo(() => {
    const total = displayedRecords.length;
    const uniqueNames = new Set(
      displayedRecords.map((r) => (r.studentId || r.studentName).toLowerCase())
    ).size;
    const avg =
      total > 0
        ? Math.round(displayedRecords.reduce((acc, r) => acc + r.quizScore, 0) / total)
        : 0;
    const passCount = displayedRecords.filter((r) => r.quizScore >= 60).length;
    const passRate = total > 0 ? Math.round((passCount / total) * 100) : 0;
    return { total, uniqueNames, avg, passRate };
  }, [displayedRecords]);

  return (
    <main className="flex-1 p-4 md:p-6 space-y-5 overflow-x-hidden">
      {/* Header & Database Connection Bar */}
      <section className="bg-[#0F172A]/80 backdrop-blur-md border border-[#3c494c]/40 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-lg">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#8aebff] font-mono-label text-xs">
            <Database className="w-4 h-4" />
            <span>
              {language === 'en'
                ? 'System Database • Roster & Quiz Scores'
                : 'Pangkalan Data Sistem • Senarai & Skor Kuiz'}
            </span>
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#dfe2f0]">
            {language === 'en'
              ? 'Student Records & CSV / Excel Import'
              : 'Rekod Pelajar & Import CSV / Excel'}
          </h1>
          <p className="text-xs text-[#bbc9cd]">
            {language === 'en'
              ? `Signed in session student: ${activeStudent.studentName}${
                  activeStudent.studentId ? ` (${activeStudent.studentId})` : ''
                }`
              : `Pelajar sesi aktif: ${activeStudent.studentName}${
                  activeStudent.studentId ? ` (${activeStudent.studentId})` : ''
                }`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user ? (
            <>
              <div className="px-3 py-2 rounded-lg bg-[#0a0e17]/85 border border-[#3c494c]/60 flex items-center gap-2">
                <ShieldCheck
                  className={`w-4 h-4 ${isAdmin ? 'text-[#10B981]' : 'text-[#8aebff]'}`}
                />
                <div className="text-left">
                  <p className="font-mono-label text-[11px] text-[#dfe2f0] leading-tight">
                    {user.email}
                  </p>
                  <p className="font-mono-label text-[10px] text-[#8aebff]">
                    {isAdmin
                      ? language === 'en'
                        ? 'Lecturer / Admin Access'
                        : 'Akses Pensyarah / Admin'
                      : language === 'en'
                      ? 'Student Account'
                      : 'Akaun Pelajar'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void fetchDatabaseRecords()}
                className="px-3 py-2 rounded-lg bg-[#262a34]/80 border border-[#3c494c]/50 text-[#dfe2f0] hover:bg-[#31353f] font-mono-label text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>{language === 'en' ? 'Refresh' : 'Muat Semula'}</span>
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="px-3 py-2 rounded-lg bg-[#262a34]/80 border border-[#3c494c]/50 text-[#bbc9cd] hover:text-[#dfe2f0] font-mono-label text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{language === 'en' ? 'Sign Out' : 'Log Keluar'}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="px-4 py-2.5 rounded-lg bg-[#22d3ee] hover:bg-[#8aebff] text-[#001f25] font-mono-label text-xs font-semibold flex items-center gap-2 transition-all active:scale-95 shadow-lg cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>
                {language === 'en'
                  ? 'Sign in with Google (Sync Database)'
                  : 'Log Masuk Google (Segerak Pangkalan Data)'}
              </span>
            </button>
          )}
        </div>
      </section>

      {/* Pending local quiz attempts sync banner */}
      {pendingLocalRecords.length > 0 && (
        <section className="rounded-xl bg-[#22d3ee]/10 border border-[#22d3ee]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#dfe2f0]">
            {language === 'en'
              ? `${pendingLocalRecords.length} quiz score(s) recorded locally during this session are ready to sync to Firestore.`
              : `${pendingLocalRecords.length} skor kuiz yang direkodkan secara tempatan sedia disegerakkan ke pangkalan data.`}
          </p>
          {user ? (
            <button
              type="button"
              disabled={uploading}
              onClick={() => void handleSyncPendingLocal()}
              className="px-4 py-2 rounded-lg bg-[#22d3ee] text-[#001f25] font-mono-label text-xs font-semibold cursor-pointer shrink-0"
            >
              {language === 'en' ? 'Sync Now to Database' : 'Segerak ke Pangkalan Data'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="px-4 py-2 rounded-lg bg-[#22d3ee] text-[#001f25] font-mono-label text-xs font-semibold cursor-pointer shrink-0"
            >
              {language === 'en' ? 'Sign in to Sync' : 'Log Masuk untuk Segerak'}
            </button>
          )}
        </section>
      )}

      {/* Feedback Banner */}
      {statusBanner && (
        <section
          className={`rounded-xl border p-4 flex items-center gap-3 text-sm ${
            statusBanner.type === 'success'
              ? 'bg-[#10B981]/10 border-[#10B981]/40 text-[#6af2de]'
              : statusBanner.type === 'warning'
              ? 'bg-[#F59E0B]/10 border-[#F59E0B]/40 text-[#F59E0B]'
              : 'bg-[#F43F5E]/10 border-[#F43F5E]/40 text-[#F43F5E]'
          }`}
        >
          {statusBanner.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 shrink-0" />
          )}
          <span className="text-xs sm:text-sm">{statusBanner.message}</span>
        </section>
      )}

      {/* CSV / Excel Upload Dropzone + Manual Add */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Upload Card */}
        <div className="lg:col-span-7 bg-[#0F172A]/80 backdrop-blur-md border border-[#3c494c]/40 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#dfe2f0] flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-[#22d3ee]" />
                <span>
                  {language === 'en'
                    ? 'Bulk Upload CSV or Excel (.xlsx / .xls)'
                    : 'Muat Naik Pukal CSV atau Excel (.xlsx / .xls)'}
                </span>
              </h2>
              <p className="text-xs text-[#bbc9cd] mt-0.5">
                {language === 'en'
                  ? 'Columns detected automatically: Student Name, Student ID, Modality, Quiz Score (%).'
                  : 'Lajur dikesan secara automatik: Nama Pelajar, ID Pelajar, Modaliti, Skor Kuiz (%).'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={downloadSampleCsvTemplate}
                className="px-2.5 py-1.5 rounded-lg bg-[#262a34]/80 border border-[#3c494c]/50 font-mono-label text-[11px] text-[#8aebff] hover:bg-[#31353f] flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Sample CSV</span>
              </button>
              <button
                type="button"
                onClick={downloadSampleExcelTemplate}
                className="px-2.5 py-1.5 rounded-lg bg-[#262a34]/80 border border-[#3c494c]/50 font-mono-label text-[11px] text-[#6af2de] hover:bg-[#31353f] flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Sample Excel</span>
              </button>
            </div>
          </div>

          <label
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-7 text-center transition-all cursor-pointer ${
              isDragging
                ? 'border-[#22d3ee] bg-[#22d3ee]/10'
                : 'border-[#3c494c]/70 bg-[#0a0e17]/75 hover:border-[#8aebff]/60'
            }`}
          >
            <UploadCloud className="w-9 h-9 text-[#22d3ee] mb-2" />
            <p className="font-display text-sm font-semibold text-[#dfe2f0]">
              {uploading
                ? language === 'en'
                  ? 'Populating system database...'
                  : 'Mengisi pangkalan data sistem...'
                : language === 'en'
                ? 'Drop your CSV or Excel file here, or click to browse'
                : 'Lepaskan fail CSV atau Excel di sini, atau klik untuk memilih'}
            </p>
            <p className="font-mono-label text-[11px] text-[#bbc9cd] mt-1">
              {language === 'en'
                ? 'Auto-populates Firestore immediately upon upload (.csv, .xlsx, .xls)'
                : 'Mengisi Firestore secara automatik selepas dimuat naik (.csv, .xlsx, .xls)'}
            </p>
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileInput}
              className="hidden"
            />
          </label>

          {/* Preview queued rows if user uploaded before signing in */}
          {queuedImport && (
            <div className="rounded-lg bg-[#0a0e17]/80 border border-[#F59E0B]/40 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-label text-xs text-[#F59E0B]">
                  Ready to save: {queuedImport.fileName} ({queuedImport.rows.length} rows)
                </span>
                {!user && (
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="px-3 py-1 rounded bg-[#22d3ee] text-[#001f25] font-mono-label text-[11px] font-semibold cursor-pointer"
                  >
                    Sign in & Populate
                  </button>
                )}
              </div>
              <div className="max-h-32 overflow-y-auto text-xs text-[#bbc9cd] space-y-1">
                {queuedImport.rows.slice(0, 6).map((r, i) => (
                  <div key={i} className="flex justify-between font-mono-label text-[11px]">
                    <span>
                      {r.studentName} {r.studentId ? `(${r.studentId})` : ''}
                    </span>
                    <span className="text-[#8aebff]">
                      {r.modalityId.toUpperCase()} • {r.quizScore}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Manual / Single Entry Card */}
        <form
          onSubmit={handleManualAdd}
          className="lg:col-span-5 bg-[#0F172A]/80 backdrop-blur-md border border-[#3c494c]/40 rounded-xl p-5 space-y-3.5"
        >
          <h2 className="font-display text-lg font-semibold text-[#dfe2f0] flex items-center gap-2">
            <Plus className="w-5 h-5 text-[#6af2de]" />
            <span>{language === 'en' ? 'Quick Add Student Score' : 'Tambah Skor Pelajar'}</span>
          </h2>

          <div className="space-y-2.5">
            <input
              type="text"
              required
              maxLength={120}
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              placeholder={language === 'en' ? 'Student Full Name' : 'Nama Penuh Pelajar'}
              className="w-full px-3 py-2 rounded-lg bg-[#0a0e17]/90 border border-[#3c494c]/60 text-xs text-[#dfe2f0] placeholder-[#bbc9cd]/50 focus:outline-none focus:border-[#22d3ee]"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                maxLength={40}
                value={manualId}
                onChange={(e) => setManualId(e.target.value)}
                placeholder={language === 'en' ? 'Matric / ID' : 'No. Matrik / ID'}
                className="w-full px-3 py-2 rounded-lg bg-[#0a0e17]/90 border border-[#3c494c]/60 text-xs text-[#dfe2f0] placeholder-[#bbc9cd]/50 focus:outline-none focus:border-[#22d3ee]"
              />
              <select
                value={manualModality}
                onChange={(e) => setManualModality(e.target.value as RecordModalityId)}
                className="w-full px-3 py-2 rounded-lg bg-[#0a0e17]/90 border border-[#3c494c]/60 text-xs text-[#dfe2f0] focus:outline-none focus:border-[#22d3ee]"
              >
                <option value="all">ALL</option>
                {MODALITIES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.shortName}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2.5">
              <input
                type="number"
                min={0}
                max={100}
                required
                value={manualScore}
                onChange={(e) => setManualScore(e.target.value)}
                placeholder="Score %"
                className="w-28 px-3 py-2 rounded-lg bg-[#0a0e17]/90 border border-[#3c494c]/60 text-xs text-[#dfe2f0] focus:outline-none focus:border-[#22d3ee]"
              />
              <button
                type="submit"
                disabled={!user || uploading}
                className="flex-1 py-2 px-4 rounded-lg bg-[#22d3ee] hover:bg-[#8aebff] disabled:opacity-45 text-[#001f25] font-mono-label text-xs font-semibold cursor-pointer"
              >
                {language === 'en' ? 'Save to Database' : 'Simpan ke Pangkalan Data'}
              </button>
            </div>
          </div>

          {batches.length > 0 && (
            <div className="pt-2 border-t border-[#3c494c]/30">
              <p className="font-mono-label text-[10px] text-[#bbc9cd] uppercase mb-1.5">
                {language === 'en' ? 'Recent Uploads' : 'Muat Naik Terkini'}
              </p>
              <div className="space-y-1 max-h-20 overflow-y-auto">
                {batches.slice(0, 3).map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between text-[11px] font-mono-label text-[#8aebff]"
                  >
                    <span className="truncate pr-2">{b.fileName}</span>
                    <span className="text-[#bbc9cd] shrink-0">
                      {b.rowCount} rows ({b.fileType.toUpperCase()})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>
      </section>

      {/* KPI Metrics Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-[#0F172A]/75 border border-[#3c494c]/40 p-4">
          <p className="font-mono-label text-[11px] text-[#bbc9cd]">
            {language === 'en' ? 'Total Quiz Records' : 'Jumlah Rekod Kuiz'}
          </p>
          <p className="font-display text-2xl font-bold text-[#8aebff] tabular-nums mt-1">
            {stats.total}
          </p>
        </div>
        <div className="rounded-xl bg-[#0F172A]/75 border border-[#3c494c]/40 p-4">
          <p className="font-mono-label text-[11px] text-[#bbc9cd]">
            {language === 'en' ? 'Unique Students' : 'Pelajar Unik'}
          </p>
          <p className="font-display text-2xl font-bold text-[#6af2de] tabular-nums mt-1">
            {stats.uniqueNames}
          </p>
        </div>
        <div className="rounded-xl bg-[#0F172A]/75 border border-[#3c494c]/40 p-4">
          <p className="font-mono-label text-[11px] text-[#bbc9cd]">
            {language === 'en' ? 'Average Score' : 'Skor Purata'}
          </p>
          <p className="font-display text-2xl font-bold text-[#dfe2f0] tabular-nums mt-1">
            {stats.avg}%
          </p>
        </div>
        <div className="rounded-xl bg-[#0F172A]/75 border border-[#3c494c]/40 p-4">
          <p className="font-mono-label text-[11px] text-[#bbc9cd]">
            {language === 'en' ? 'Pass Rate (≥60%)' : 'Kadar Lulus (≥60%)'}
          </p>
          <p className="font-display text-2xl font-bold text-[#10B981] tabular-nums mt-1">
            {stats.passRate}%
          </p>
        </div>
      </section>

      {/* Records Table */}
      <section className="bg-[#0F172A]/80 backdrop-blur-md border border-[#3c494c]/40 rounded-xl p-5 space-y-4 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#8aebff]" />
            <h2 className="font-display text-lg font-semibold text-[#dfe2f0]">
              {language === 'en' ? 'Student Quiz Score Registry' : 'Daftar Skor Kuiz Pelajar'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#bbc9cd] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  language === 'en' ? 'Search name or ID...' : 'Cari nama atau ID...'
                }
                className="pl-9 pr-3 py-1.5 rounded-lg bg-[#0a0e17]/90 border border-[#3c494c]/60 text-xs text-[#dfe2f0] placeholder-[#bbc9cd]/50 focus:outline-none focus:border-[#22d3ee]"
              />
            </div>

            <select
              value={modalityFilter}
              onChange={(e) => setModalityFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-[#0a0e17]/90 border border-[#3c494c]/60 text-xs text-[#dfe2f0] focus:outline-none focus:border-[#22d3ee]"
            >
              <option value="all_filter">
                {language === 'en' ? 'All Modalities' : 'Semua Modaliti'}
              </option>
              <option value="all">General / All</option>
              {MODALITIES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.shortName}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={displayedRecords.length === 0}
              onClick={() => exportRecordsToCsv(displayedRecords)}
              className="px-3 py-1.5 rounded-lg bg-[#262a34] border border-[#3c494c]/50 text-[#dfe2f0] hover:bg-[#31353f] disabled:opacity-40 font-mono-label text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#8aebff]" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#3c494c]/40 font-mono-label text-[11px] text-[#bbc9cd] uppercase">
                <th className="py-2.5 pr-4">
                  {language === 'en' ? 'Student Name' : 'Nama Pelajar'}
                </th>
                <th className="py-2.5 px-3">{language === 'en' ? 'ID' : 'ID'}</th>
                <th className="py-2.5 px-3">{language === 'en' ? 'Modality' : 'Modaliti'}</th>
                <th className="py-2.5 px-3">{language === 'en' ? 'Quiz Score' : 'Skor Kuiz'}</th>
                <th className="py-2.5 px-3">{language === 'en' ? 'Source' : 'Sumber'}</th>
                <th className="py-2.5 px-3">{language === 'en' ? 'Batch' : 'Fail / Sesi'}</th>
                {isAdmin && <th className="py-2.5 pl-3 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3c494c]/25 text-xs">
              {displayedRecords.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 7 : 6}
                    className="py-10 text-center text-[#bbc9cd] text-sm"
                  >
                    {!user
                      ? language === 'en'
                        ? 'Sign in with Google above or upload a CSV/Excel file to populate and view database records.'
                        : 'Log masuk dengan Google di atas atau muat naik fail CSV/Excel untuk mengisi dan melihat rekod pangkalan data.'
                      : language === 'en'
                      ? 'No student quiz records found yet.'
                      : 'Tiada rekod kuiz pelajar ditemui lagi.'}
                  </td>
                </tr>
              ) : (
                displayedRecords.map((rec) => {
                  const pass = rec.quizScore >= 60;
                  return (
                    <tr key={rec.id} className="hover:bg-[#171c25]/70 transition-colors">
                      <td className="py-3 pr-4 font-semibold text-[#dfe2f0]">
                        {rec.studentName}
                      </td>
                      <td className="py-3 px-3 font-mono-label text-[#bbc9cd]">
                        {rec.studentId || '—'}
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded bg-[#22d3ee]/15 border border-[#22d3ee]/30 font-mono-label text-[11px] text-[#8aebff]">
                          {rec.modalityId.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono-label font-semibold tabular-nums ${
                              pass ? 'text-[#10B981]' : 'text-[#F59E0B]'
                            }`}
                          >
                            {rec.quizScore}%
                          </span>
                          <div className="w-16 h-1.5 rounded-full bg-[#0a0e17] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                pass ? 'bg-[#10B981]' : 'bg-[#F59E0B]'
                              }`}
                              style={{ width: `${rec.quizScore}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono-label text-[11px] text-[#bbc9cd]">
                        {rec.source === 'csv_import'
                          ? 'CSV'
                          : rec.source === 'excel_import'
                          ? 'Excel'
                          : rec.source === 'quiz_attempt'
                          ? 'Live Quiz'
                          : 'Manual'}
                      </td>
                      <td className="py-3 px-3 text-[#bbc9cd] max-w-[160px] truncate">
                        {rec.importBatchName || '—'}
                      </td>
                      {isAdmin && (
                        <td className="py-3 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => void handleDeleteRecord(rec.id)}
                            aria-label={`Delete ${rec.studentName}`}
                            className="p-1.5 rounded-lg text-[#bbc9cd] hover:text-[#F43F5E] hover:bg-[#F43F5E]/10 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
