import { FormEvent, useState } from 'react';
import { ArrowRight, Box, GraduationCap, IdCard, Languages, UploadCloud, User } from 'lucide-react';
import { Language, StudentProfile } from '../types';

interface StudentNameGateProps {
  language: Language;
  onToggleLanguage: () => void;
  initialProfile?: StudentProfile | null;
  onEnterSystem: (profile: StudentProfile, targetView?: 'dashboard' | 'records') => void;
}

export function StudentNameGate({
  language,
  onToggleLanguage,
  initialProfile,
  onEnterSystem,
}: StudentNameGateProps) {
  const [studentName, setStudentName] = useState(initialProfile?.studentName ?? '');
  const [studentId, setStudentId] = useState(initialProfile?.studentId ?? '');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = studentName.trim().slice(0, 120);
    if (!trimmed) {
      setError(
        language === 'en'
          ? 'Please enter your full name before entering MedImaging3D.'
          : 'Sila masukkan nama penuh anda sebelum memasuki MedImaging3D.'
      );
      return;
    }
    onEnterSystem(
      {
        studentName: trimmed,
        studentId: studentId.trim().slice(0, 40),
      },
      'dashboard'
    );
  };

  return (
    <div className="min-h-screen bg-[#0f131d] text-[#dfe2f0] relative flex items-center justify-center p-4 overflow-hidden">
      {/* Ambient Physics Glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-[#22d3ee]/12 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-[#0566d9]/12 blur-3xl" />
      </div>

      <div className="relative z-10 max-w-md w-full rounded-2xl bg-[#0F172A]/85 backdrop-blur-xl border border-[#3c494c]/60 shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Top Row: Brand + Language Toggle */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#22d3ee]/20 border border-[#8aebff]/40 flex items-center justify-center text-[#8aebff]">
              <Box className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-[#dfe2f0] leading-tight">
                MedImaging3D
              </h1>
              <p className="font-mono-label text-[11px] text-[#8aebff]">
                UniKL BMI • BMET Curriculum
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleLanguage}
            className="px-3 py-1.5 rounded-lg bg-[#262a34]/80 border border-[#3c494c]/50 font-mono-label text-xs text-[#8aebff] hover:bg-[#31353f] flex items-center gap-1.5 cursor-pointer"
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{language === 'en' ? 'EN / BM' : 'BM / EN'}</span>
          </button>
        </div>

        {/* Welcome Header */}
        <div className="space-y-1.5 pt-1">
          <div className="inline-flex items-center gap-2 text-[#6af2de] font-mono-label text-xs">
            <GraduationCap className="w-4 h-4" />
            <span>
              {language === 'en' ? 'Student Check-In Required' : 'Daftar Masuk Pelajar Diperlukan'}
            </span>
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#dfe2f0]">
            {language === 'en'
              ? 'Enter your name to continue'
              : 'Masukkan nama anda untuk meneruskan'}
          </h2>
          <p className="text-sm text-[#bbc9cd] leading-relaxed">
            {language === 'en'
              ? 'Your name identifies your learning session and records your quiz performance across all 9 medical imaging modalities.'
              : 'Nama anda mengenal pasti sesi pembelajaran anda dan merekodkan prestasi kuiz anda bagi kesemua 9 modaliti pengimejan.'}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="gate-student-name"
              className="block font-mono-label text-xs text-[#dfe2f0]"
            >
              {language === 'en' ? 'Student Full Name *' : 'Nama Penuh Pelajar *'}
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#8aebff] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="gate-student-name"
                type="text"
                autoFocus
                maxLength={120}
                value={studentName}
                onChange={(e) => {
                  setStudentName(e.target.value);
                  if (error) setError('');
                }}
                placeholder={
                  language === 'en' ? 'e.g. Aiman Hakim bin Razak' : 'cth. Aiman Hakim bin Razak'
                }
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0a0e17]/90 border border-[#3c494c]/70 text-[#dfe2f0] placeholder-[#bbc9cd]/50 text-sm focus:outline-none focus:border-[#22d3ee] focus:ring-1 focus:ring-[#22d3ee]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="gate-student-id"
              className="block font-mono-label text-xs text-[#bbc9cd]"
            >
              {language === 'en'
                ? 'Student / Matric ID (Optional)'
                : 'ID Pelajar / No. Matrik (Pilihan)'}
            </label>
            <div className="relative">
              <IdCard className="w-4 h-4 text-[#bbc9cd] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="gate-student-id"
                type="text"
                maxLength={40}
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="e.g. 51221123045"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0a0e17]/90 border border-[#3c494c]/70 text-[#dfe2f0] placeholder-[#bbc9cd]/50 text-sm focus:outline-none focus:border-[#22d3ee] focus:ring-1 focus:ring-[#22d3ee]"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs text-[#F43F5E] bg-[#F43F5E]/10 border border-[#F43F5E]/30 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full py-3 px-4 rounded-xl bg-[#22d3ee] hover:bg-[#8aebff] text-[#001f25] font-mono-label text-xs font-semibold flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.99] shadow-lg cursor-pointer"
          >
            <span>{language === 'en' ? 'Enter MedImaging3D' : 'Masuk MedImaging3D'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Instructor quick shortcut */}
        <div className="pt-3 border-t border-[#3c494c]/40 flex items-center justify-between gap-2">
          <span className="font-mono-label text-[11px] text-[#bbc9cd]">
            {language === 'en' ? 'Lecturer / Roster Upload?' : 'Pensyarah / Muat Naik Rekod?'}
          </span>
          <button
            type="button"
            onClick={() =>
              onEnterSystem(
                {
                  studentName: studentName.trim().slice(0, 120) || 'Lecturer',
                  studentId: studentId.trim().slice(0, 40),
                },
                'records'
              )
            }
            className="font-mono-label text-[11px] text-[#8aebff] hover:text-[#6af2de] flex items-center gap-1.5 cursor-pointer"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>{language === 'en' ? 'Open Student Records' : 'Buka Rekod Pelajar'}</span>
          </button>
        </div>

        <p className="text-center font-mono-label text-[11px] text-[#859397] pt-1">
          {language === 'en' ? 'Developed by' : 'Dibangunkan oleh'}{' '}
          <span className="text-[#8aebff]">Mohd Syazwan Md Yid</span>
        </p>
      </div>
    </div>
  );
}
