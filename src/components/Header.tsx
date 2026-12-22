import { Download, Menu, Eye, EyeOff } from 'lucide-react';
import type { BillingTab } from '../types/billing';

interface HeaderProps {
  activeTab: BillingTab;
  showSpecs: boolean;
  onToggleSpecs: () => void;
  onOpenExport: () => void;
  onOpenMobileMenu: () => void;
}

const TAB_TITLES: Record<BillingTab, string> = {
  dashboard: 'Overview Dashboard',
  'bill-sheet': 'Chemical Consumption Bill Sheet',
  'daily-logs': 'Daily Consumption Logs',
  received: 'Received Chemical Sheet',
  'rate-comparison': 'Rate Comparison Sheet',
  checklists: 'Checklists & Sign-Off',
};

export function Header({
  activeTab,
  showSpecs,
  onToggleSpecs,
  onOpenExport,
  onOpenMobileMenu,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
      {/* Left: Mobile menu + Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-1.5 -ml-1.5 rounded-md text-slate-600 hover:bg-slate-100"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-slate-500 whitespace-nowrap">Billing Modules</span>
          <span className="hidden sm:inline text-slate-300" aria-hidden="true">
            /
          </span>
          <span className="hidden md:inline text-slate-500 whitespace-nowrap">
            Chemical Billing
          </span>
          <span className="hidden md:inline text-slate-300" aria-hidden="true">
            /
          </span>
          <span className="font-semibold text-slate-900 truncate whitespace-nowrap">
            {TAB_TITLES[activeTab]}
          </span>
        </nav>
      </div>

      {/* Right: Wireframe spec toggle + Export primary action */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onToggleSpecs}
          aria-pressed={showSpecs}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
            showSpecs
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
        >
          {showSpecs ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          <span>{showSpecs ? 'Hide Field Specs' : 'Field Specs'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1E3A5F] hover:bg-[#172E4D] rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Pack</span>
        </button>
      </div>
    </header>
  );
}
