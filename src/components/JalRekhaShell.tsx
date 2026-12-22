import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Droplets,
  Menu,
  X,
  User,
  Check,
  Accessibility,
  FileText,
  Waves,
  ShieldCheck,
  Calculator,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { InfoTooltip } from './InfoTooltip';

export type PortalView = 'phases' | 'chem-billing';

interface JalRekhaShellProps {
  portalView: PortalView;
  onNavigateView: (view: PortalView) => void;
  language: 'en' | 'hi';
  onChangeLanguage: (lang: 'en' | 'hi') => void;
  children: ReactNode;
}

const OTHER_MENUS = [
  {
    id: 'vistrit',
    label: 'Vistrit',
    labelHi: 'विस्तृत',
    icon: FileText,
    tip: 'Detailed project reports, scheme estimates, and DPR approvals.',
  },
  {
    id: 'dhara',
    label: 'Dhara',
    labelHi: 'धारा',
    icon: Waves,
    tip: 'Water supply monitoring, EMF flow telemetry, and OHT supply logs.',
  },
  {
    id: 'nirmal',
    label: 'Nirmal',
    labelHi: 'निर्मल',
    icon: ShieldCheck,
    tip: 'Water quality lab registers: turbidity, pH, jar test, and residual chlorine.',
  },
];

export function JalRekhaShell({
  portalView,
  onNavigateView,
  language,
  onChangeLanguage,
  children,
}: JalRekhaShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [aakalanExpanded, setAakalanExpanded] = useState(true);
  const [expandedSibling, setExpandedSibling] = useState<string | null>(null);
  const [largeFont, setLargeFont] = useState(false);

  return (
    <div
      className={`min-h-screen flex flex-col bg-[#EDF3F8] text-slate-900 ${
        largeFont ? 'text-[15px]' : ''
      }`}
    >
      {/* Top Portal Bar matching JAL REKHA screenshot */}
      <header className="sticky top-0 z-40 h-14 bg-gradient-to-r from-[#1D6BC2] via-[#2778D0] to-[#3B8CE0] text-white px-4 flex items-center justify-between gap-4 shadow-sm no-print">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setSidebarOpen((o) => !o)}
            aria-label={sidebarOpen ? 'Hide navigation menu' : 'Show navigation menu'}
            className="p-1.5 rounded-md hover:bg-white/15 transition-colors shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateView('phases')}
            className="flex items-center gap-2.5 text-left min-w-0"
          >
            <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center shrink-0 shadow-xs">
              <Droplets className="w-5 h-5 text-[#1D6BC2]" />
            </div>
            <div className="leading-tight min-w-0">
              <div className="text-[15px] font-bold tracking-wide whitespace-nowrap">
                {language === 'hi' ? 'जल रेखा' : 'JAL REKHA'}
              </div>
              <div className="text-[10.5px] text-sky-100 whitespace-nowrap truncate">
                {language === 'hi'
                  ? 'मध्य प्रदेश जल निगम विभाग'
                  : 'Madhya Pradesh Jal Nigam Department'}
              </div>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              aria-pressed={language === 'en'}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded text-xs font-semibold border transition-colors whitespace-nowrap ${
                language === 'en'
                  ? 'bg-[#175BA8] border-sky-200/70 text-white'
                  : 'bg-white text-[#1D6BC2] border-white hover:bg-sky-50'
              }`}
            >
              {language === 'en' && <Check className="w-3.5 h-3.5" />}
              English
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('hi')}
              aria-pressed={language === 'hi'}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded text-xs font-semibold border transition-colors whitespace-nowrap ${
                language === 'hi'
                  ? 'bg-[#175BA8] border-sky-200/70 text-white'
                  : 'bg-white text-[#1D6BC2] border-white hover:bg-sky-50'
              }`}
            >
              {language === 'hi' && <Check className="w-3.5 h-3.5" />}
              हिन्दी
            </button>
          </div>

          <button
            type="button"
            onClick={() => setLargeFont((v) => !v)}
            aria-label="Toggle accessible larger text size"
            aria-pressed={largeFont}
            title="Toggle text size"
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
              largeFont ? 'bg-white text-[#1D6BC2]' : 'bg-white/20 hover:bg-white/30 text-white'
            }`}
          >
            <Accessibility className="w-4 h-4" />
          </button>

          <div
            className="w-8 h-8 rounded-full bg-white text-[#1D6BC2] flex items-center justify-center border border-sky-200 shrink-0"
            title="PIU Ujjain Official"
          >
            <User className="w-4 h-4" />
          </div>
        </div>
      </header>

      {/* Main Body with Left Menu */}
      <div className="flex-1 flex min-h-0">
        {sidebarOpen && (
          <aside className="w-[212px] shrink-0 bg-[#D7ECFA] border-r border-[#B8D7EE] flex flex-col no-print">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#C0DCEF]">
              <span className="text-[11px] font-bold tracking-wider text-slate-700">MENU</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar menu"
                className="p-0.5 rounded hover:bg-sky-200/70 text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="p-2.5 space-y-2 flex-1 overflow-y-auto" aria-label="Portal modules">
              {OTHER_MENUS.map((item) => {
                const Icon = item.icon;
                const isOpen = expandedSibling === item.id;
                return (
                  <div key={item.id} className="rounded-md">
                    <button
                      type="button"
                      onClick={() => setExpandedSibling(isOpen ? null : item.id)}
                      className="w-full flex items-center justify-between px-3 py-2 text-[13px] font-medium text-[#1D3B5E] hover:bg-white/55 rounded-md transition-colors"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 text-[#256FB8] shrink-0" />
                        <span className="truncate">
                          {language === 'hi' ? item.labelHi : item.label}
                        </span>
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-3 pb-2 pt-1 text-[11px] text-slate-600 leading-snug">
                        {item.tip}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Aakalan (Active Billing Module) */}
              <div className="pt-1">
                <div className="w-full flex items-center justify-between px-3 py-2.5 text-[13px] font-semibold text-[#0F3D73] bg-white rounded-xl shadow-xs border border-[#C3DCF0] transition-colors gap-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => setAakalanExpanded((v) => !v)}
                      className="flex items-center gap-2 min-w-0 text-left focus-visible:outline-2 focus-visible:outline-[#1D6BC2] rounded"
                    >
                      <Calculator className="w-4 h-4 text-[#1D6BC2] shrink-0" />
                      <span className="truncate">
                        {language === 'hi' ? 'आकलन' : 'Aakalan'}
                      </span>
                    </button>
                    <InfoTooltip
                      meta={{
                        title: 'Aakalan (Billing Module)',
                        source: 'Master',
                        description:
                          'Central billing hub covering WSDCP (Water Supply), TRP (Trial Run), O&M, and the Chemical Billing module.',
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setAakalanExpanded((v) => !v)}
                    aria-label={aakalanExpanded ? 'Collapse Aakalan menu' : 'Expand Aakalan menu'}
                    className="p-0.5 rounded hover:bg-sky-50 text-slate-600 shrink-0"
                  >
                    {aakalanExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {aakalanExpanded && (
                  <div className="mt-2 space-y-1 pl-1">
                    <button
                      type="button"
                      onClick={() => onNavigateView('phases')}
                      className="w-full text-left px-3 py-2 text-[12.5px] font-medium rounded-md text-[#1D3B5E] bg-[#C8E4F7]/70 hover:bg-[#BADBF3] transition-colors"
                    >
                      {language === 'hi' ? 'अनुबंध विवरण' : 'Contract Details'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigateView('phases')}
                      aria-current={portalView === 'phases' ? 'page' : undefined}
                      className={`w-full text-left px-3 py-2 text-[12.5px] rounded-md transition-colors ${
                        portalView === 'phases'
                          ? 'bg-gradient-to-r from-[#2D7DD2] to-[#5BB4E5] text-white font-semibold shadow-xs'
                          : 'text-[#1D3B5E] bg-[#C8E4F7]/70 hover:bg-[#BADBF3] font-medium'
                      }`}
                    >
                      {language === 'hi' ? 'बिल जनरेट करें' : 'Generate Bill'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigateView('chem-billing')}
                      aria-current={portalView === 'chem-billing' ? 'page' : undefined}
                      className={`w-full text-left px-3 py-2 text-[12.5px] rounded-md transition-colors flex items-center justify-between gap-1 ${
                        portalView === 'chem-billing'
                          ? 'bg-gradient-to-r from-[#2D7DD2] to-[#5BB4E5] text-white font-semibold shadow-xs'
                          : 'text-[#1D3B5E] bg-[#C8E4F7]/70 hover:bg-[#BADBF3] font-medium'
                      }`}
                    >
                      <span className="truncate">
                        {language === 'hi' ? 'केमिकल बिल (CHEM)' : 'CHEM Bill'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigateView('chem-billing')}
                      className="w-full text-left px-3 py-2 text-[12.5px] font-medium rounded-md text-[#1D3B5E] bg-[#C8E4F7]/70 hover:bg-[#BADBF3] transition-colors"
                    >
                      {language === 'hi' ? 'RA बिल ट्रैकिंग' : 'RA Bill Tracking'}
                    </button>
                  </div>
                )}
              </div>
            </nav>
          </aside>
        )}

        {/* Content Viewport */}
        <div className="flex-1 flex flex-col min-w-0">
          <main className="flex-1 bg-[#F5FAFE] min-w-0 print-full">{children}</main>

          {/* Portal Footer matching screenshot */}
          <footer className="h-7 px-4 bg-[#E6EFF6] border-t border-[#CBDCE9] text-[10.5px] text-slate-600 flex items-center justify-between no-print">
            <span>Copyright © 2026 Madhya Pradesh Jal Nigam Department</span>
            <span>Aakalan · Chemical Billing Module Wireframe</span>
          </footer>
        </div>
      </div>
    </div>
  );
}
