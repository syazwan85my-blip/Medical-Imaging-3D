import { Box, ClipboardCheck, Languages, LayoutDashboard, Settings, Sliders, Users } from 'lucide-react';
import { AppView, Language } from '../types';
import { UI_COPY } from '../data/modalities';

interface SideNavBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  language: Language;
  onToggleLanguage: () => void;
  onOpenSettings: () => void;
}

export function SideNavBar({
  activeView,
  onNavigate,
  language,
  onToggleLanguage,
  onOpenSettings,
}: SideNavBarProps) {
  const t = UI_COPY[language];

  const navItems: { view: AppView; label: string; Icon: typeof LayoutDashboard }[] = [
    { view: 'dashboard', label: t.navDashboard, Icon: LayoutDashboard },
    { view: 'viewer', label: t.navViewer, Icon: Box },
    { view: 'lab', label: t.navLab, Icon: Sliders },
    { view: 'clo_quiz', label: t.navQuizClo, Icon: ClipboardCheck },
    { view: 'records', label: t.navRecords, Icon: Users },
  ];

  return (
    <aside className="hidden lg:flex flex-col justify-between w-64 px-4 py-6 z-40 shrink-0 sticky top-16 h-[calc(100vh-4rem)] bg-[#0F172A]/75 backdrop-blur-md border-r border-[#3c494c]/30 shadow-xl rounded-r-xl my-4">
      <div className="space-y-6">
        {/* Rail Header */}
        <div className="flex items-center gap-3 px-2">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#22d3ee]/30 to-[#0566d9]/40 border border-[#8aebff]/40 flex items-center justify-center text-[#8aebff] font-mono-label text-sm font-semibold shrink-0">
            BM
          </div>
          <div>
            <p className="font-display text-lg text-[#dfe2f0] font-semibold leading-tight">
              MedImaging3D
            </p>
            <p className="font-mono-label text-[11px] text-[#bbc9cd]">{t.brandSubtitle}</p>
          </div>
        </div>

        {/* Rail Nav Links */}
        <nav className="space-y-1.5" aria-label="Sidebar navigation">
          {navItems.map(({ view, label, Icon }) => {
            const isActive = activeView === view;
            return (
              <button
                key={view}
                type="button"
                onClick={() => onNavigate(view)}
                className={`w-full flex items-center gap-3 py-2.5 rounded-lg pl-3 pr-3 transition-all duration-200 active:scale-95 text-left cursor-pointer ${
                  isActive
                    ? 'text-[#8aebff] bg-[#262a34]/50 border border-[#8aebff]/30 font-semibold'
                    : 'text-[#bbc9cd] hover:bg-[#262a34]/40 hover:text-[#dfe2f0]'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="font-mono-label text-xs whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Rail Footer */}
      <div className="space-y-1.5 pt-4 border-t border-[#3c494c]/30">
        <button
          type="button"
          onClick={onToggleLanguage}
          className="w-full flex items-center gap-3 py-2 px-3 rounded-lg text-[#bbc9cd] hover:bg-[#262a34]/40 hover:text-[#dfe2f0] transition-all duration-200 active:scale-95 cursor-pointer"
        >
          <Languages className="w-5 h-5 shrink-0" />
          <span className="font-mono-label text-xs whitespace-nowrap">{t.langLabel}</span>
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full flex items-center gap-3 py-2 px-3 rounded-lg text-[#bbc9cd] hover:bg-[#262a34]/40 hover:text-[#dfe2f0] transition-all duration-200 active:scale-95 cursor-pointer"
        >
          <Settings className="w-5 h-5 shrink-0" />
          <span className="font-mono-label text-xs whitespace-nowrap">{t.settings}</span>
        </button>
        <div className="pt-2 px-3">
          <p className="font-mono-label text-[10px] text-[#859397] leading-snug">
            {language === 'en' ? 'Developed by' : 'Dibangunkan oleh'}
          </p>
          <p className="font-mono-label text-[11px] text-[#8aebff] font-medium">
            Mohd Syazwan Md Yid
          </p>
        </div>
      </div>
    </aside>
  );
}
