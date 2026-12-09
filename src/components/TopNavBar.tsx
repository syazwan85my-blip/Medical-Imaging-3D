import { useState } from 'react';
import { Bell, Box, HelpCircle, Search, Users, X } from 'lucide-react';
import { AppView, Language, StudentProfile } from '../types';
import { UI_COPY } from '../data/modalities';

interface TopNavBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  language: Language;
  onToggleLanguage: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenHelp: () => void;
  onLaunchAssignment: () => void;
  studentProfile?: StudentProfile | null;
  onSwitchStudent?: () => void;
}

export function TopNavBar({
  activeView,
  onNavigate,
  language,
  onToggleLanguage,
  searchQuery,
  onSearchChange,
  onOpenHelp,
  onLaunchAssignment,
  studentProfile,
  onSwitchStudent,
}: TopNavBarProps) {
  const t = UI_COPY[language];
  const [notifOpen, setNotifOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full bg-[#0F172A]/85 backdrop-blur-md border-b border-[#3c494c]/30 shadow-lg">
      <div className="flex items-center justify-between w-full px-4 sm:px-6 py-3 max-w-7xl mx-auto gap-4">
        {/* Left: Brand + Search */}
        <div className="flex items-center gap-4 flex-1 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-2.5 shrink-0 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee] rounded-lg"
          >
            <div className="w-9 h-9 rounded-lg bg-[#22d3ee]/20 border border-[#8aebff]/30 flex items-center justify-center text-[#8aebff] group-hover:bg-[#22d3ee]/30 transition-colors">
              <Box className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-display text-xl sm:text-2xl text-[#dfe2f0] font-bold tracking-tight leading-none whitespace-nowrap">
                MedImaging3D
              </span>
              <span className="font-mono-label text-[11px] text-[#8aebff] tracking-wider whitespace-nowrap">
                {t.brandSubtitle}
              </span>
            </div>
          </button>

          {/* Global Search Bar */}
          <div className="hidden md:flex items-center flex-1 max-w-md ml-2 relative">
            <Search className="w-4 h-4 absolute left-3 text-[#bbc9cd]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#0a0e17]/80 border border-[#3c494c]/50 text-[#dfe2f0] placeholder-[#bbc9cd]/60 text-xs focus:outline-none focus:border-[#22d3ee] focus:ring-1 focus:ring-[#22d3ee] transition-all duration-200"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 text-[#bbc9cd] hover:text-[#dfe2f0]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Center: Web Navigation Links */}
        <nav className="hidden xl:flex items-center gap-6 shrink-0" aria-label="Primary navigation">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className={`font-mono-label text-xs pb-1 transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'dashboard'
                ? 'text-[#8aebff] border-b-2 border-[#8aebff] font-semibold'
                : 'text-[#bbc9cd] hover:text-[#dfe2f0]'
            }`}
          >
            {t.navDashboard}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('viewer')}
            className={`font-mono-label text-xs pb-1 transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'viewer'
                ? 'text-[#8aebff] border-b-2 border-[#8aebff] font-semibold'
                : 'text-[#bbc9cd] hover:text-[#dfe2f0]'
            }`}
          >
            {t.navModalities}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('lab')}
            className={`font-mono-label text-xs pb-1 transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'lab'
                ? 'text-[#8aebff] border-b-2 border-[#8aebff] font-semibold'
                : 'text-[#bbc9cd] hover:text-[#dfe2f0]'
            }`}
          >
            {t.navLab}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('clo_quiz')}
            className={`font-mono-label text-xs pb-1 transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'clo_quiz' || activeView === 'quiz'
                ? 'text-[#8aebff] border-b-2 border-[#8aebff] font-semibold'
                : 'text-[#bbc9cd] hover:text-[#dfe2f0]'
            }`}
          >
            {t.navAssessments}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('records')}
            className={`font-mono-label text-xs pb-1 transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'records'
                ? 'text-[#8aebff] border-b-2 border-[#8aebff] font-semibold'
                : 'text-[#bbc9cd] hover:text-[#dfe2f0]'
            }`}
          >
            {t.navRecords}
          </button>
        </nav>

        {/* Right: EN/BM Toggle, Notifications, Help, Profile */}
        <div className="flex items-center gap-2.5 shrink-0 relative">
          <button
            type="button"
            onClick={onToggleLanguage}
            className="px-3 py-1.5 rounded-lg bg-[#262a34]/70 border border-[#3c494c]/50 font-mono-label text-xs text-[#8aebff] hover:bg-[#31353f] transition-all duration-200 active:scale-95 whitespace-nowrap cursor-pointer"
          >
            {language === 'en' ? 'EN / BM' : 'BM / EN'}
          </button>

          <div className="relative">
            <button
              type="button"
              aria-label="Notifications"
              onClick={() => setNotifOpen((prev) => !prev)}
              className="p-2 rounded-lg text-[#bbc9cd] hover:text-[#dfe2f0] hover:bg-[#262a34]/60 transition-all duration-200 active:scale-95 relative cursor-pointer"
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#22d3ee]" />
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-xl bg-[#0F172A]/95 backdrop-blur-xl border border-[#3c494c]/80 shadow-2xl p-4 z-50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-semibold text-[#dfe2f0]">
                    {language === 'en' ? 'Course Updates' : 'Kemas Kini Kursus'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-[#bbc9cd] hover:text-[#dfe2f0]"
                    aria-label="Close notifications"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onLaunchAssignment();
                    }}
                    className="w-full text-left p-2.5 rounded-lg bg-[#171c25] border border-[#22d3ee]/30 hover:border-[#22d3ee] transition-colors cursor-pointer"
                  >
                    <p className="font-semibold text-[#8aebff]">
                      {language === 'en' ? '3D Signal Chain Explorer' : 'Peneroka Rantaian Isyarat 3D'}
                    </p>
                    <p className="text-[#bbc9cd] mt-0.5">
                      {language === 'en'
                        ? 'Inspect all 9 clinical imaging modalities and interactive hardware cutaways.'
                        : 'Periksa kesemua 9 modaliti pengimejan klinikal dan keratan rentas perkakasan interaktif.'}
                    </p>
                  </button>
                  <div className="p-2.5 rounded-lg bg-[#171c25] border border-[#3c494c]/40">
                    <p className="font-semibold text-[#6af2de]">
                      {language === 'en' ? 'CLO 3 Parameter Challenge' : 'Cabaran Parameter CLO 3'}
                    </p>
                    <p className="text-[#bbc9cd] mt-0.5">
                      {language === 'en'
                        ? 'Interactive labs and modality quizzes available across all 9 modules.'
                        : 'Makmal interaktif dan kuiz modaliti tersedia untuk kesemua 9 modul.'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            aria-label={t.navRecords}
            title={t.navRecords}
            onClick={() => onNavigate('records')}
            className={`lg:hidden p-2 rounded-lg transition-all duration-200 active:scale-95 cursor-pointer ${
              activeView === 'records'
                ? 'text-[#8aebff] bg-[#22d3ee]/15'
                : 'text-[#bbc9cd] hover:text-[#dfe2f0] hover:bg-[#262a34]/60'
            }`}
          >
            <Users className="w-5 h-5" />
          </button>

          <button
            type="button"
            aria-label="Help"
            onClick={onOpenHelp}
            className="hidden sm:inline-flex p-2 rounded-lg text-[#bbc9cd] hover:text-[#dfe2f0] hover:bg-[#262a34]/60 transition-all duration-200 active:scale-95 cursor-pointer"
          >
            <HelpCircle className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onSwitchStudent}
            title={
              studentProfile
                ? `${studentProfile.studentName} — ${
                    language === 'en' ? 'Click to switch student' : 'Klik untuk tukar pelajar'
                  }`
                : 'UniKL BMI BMET Student Profile'
            }
            className="px-2.5 h-9 rounded-full bg-gradient-to-br from-[#22d3ee]/30 to-[#0566d9]/40 border border-[#8aebff]/50 flex items-center justify-center gap-1.5 text-[#8aebff] font-mono-label text-xs font-semibold shrink-0 cursor-pointer hover:border-[#8aebff]"
          >
            <span>
              {studentProfile?.studentName
                ? studentProfile.studentName
                    .split(' ')
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase() ?? '')
                    .join('')
                : 'BM'}
            </span>
            {studentProfile?.studentName && (
              <span className="hidden sm:inline max-w-[110px] truncate font-normal text-[#dfe2f0]">
                {studentProfile.studentName}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
