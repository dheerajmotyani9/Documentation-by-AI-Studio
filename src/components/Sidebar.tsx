import {
  LayoutDashboard,
  Table2,
  ClipboardList,
  PackageCheck,
  Scale,
  CheckSquare,
  ChevronRight,
  RotateCcw,
  FileSpreadsheet,
  X,
} from 'lucide-react';
import type { BillingTab, BillStatus } from '../types/billing';

interface SidebarProps {
  activeTab: BillingTab;
  onSelectTab: (tab: BillingTab) => void;
  billNo: string;
  financialYear: string;
  durationLabel: string;
  status: BillStatus;
  hoVerified: number;
  hoTotal: number;
  onResetDemo: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const CHEMICAL_NAV: Array<{
  id: BillingTab;
  label: string;
  annexure?: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'bill-sheet', label: 'Bill Sheet (24-Col)', annexure: 'C1', icon: Table2 },
  { id: 'daily-logs', label: 'Daily Logs', annexure: 'C1–C3', icon: ClipboardList },
  { id: 'received', label: 'Received Chemicals', annexure: 'C4', icon: PackageCheck },
  { id: 'rate-comparison', label: 'Rate Comparison', annexure: 'C4', icon: Scale },
  { id: 'checklists', label: 'Checklists & Sign-Off', annexure: 'HO/PIU', icon: CheckSquare },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  billNo,
  financialYear,
  durationLabel,
  status,
  hoVerified,
  hoTotal,
  onResetDemo,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (tab: BillingTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Brand header */}
      <div className="flex items-center justify-between h-14 px-5 border-b border-slate-200 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-md bg-[#1E3A5F] text-white flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
          <span className="text-[15px] font-bold tracking-tight text-slate-900 whitespace-nowrap truncate">
            Billing Modules
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1 rounded-md text-slate-500 hover:bg-slate-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Module navigation">
        {/* Module Context */}
        <div>
          <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            O&amp;M Billing Suite
          </div>
          <div className="space-y-0.5 text-xs text-slate-500 px-2.5 py-1.5 border border-slate-200 rounded-md bg-slate-50/70">
            <div className="flex items-center justify-between py-0.5 text-slate-400">
              <span>WSDCP Civil / Capex</span>
              <span className="font-mono text-[10px]">Sibling</span>
            </div>
            <div className="flex items-center justify-between py-0.5 text-slate-400">
              <span>O&amp;M Energy Billing</span>
              <span className="font-mono text-[10px]">Sibling</span>
            </div>
            <div className="flex items-center justify-between py-1 text-[#1E3A5F] font-semibold">
              <span className="flex items-center gap-1">
                <ChevronRight className="w-3.5 h-3.5" />
                Chemical Billing
              </span>
              <span className="font-mono text-[10px]">Active</span>
            </div>
          </div>
        </div>

        {/* Active Chemical Billing Sub-Navigation */}
        <div>
          <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Chemical Module Views
          </div>
          <div className="space-y-1">
            {CHEMICAL_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-[13px] transition-colors text-left whitespace-nowrap ${
                    isActive
                      ? 'bg-[#EFF4FA] text-[#1E3A5F] font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0 truncate">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#1E3A5F]' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'checklists' ? (
                    <span
                      className={`font-mono text-[11px] tabular-nums shrink-0 ${
                        isActive ? 'text-[#1E3A5F]' : 'text-slate-400'
                      }`}
                    >
                      {hoVerified}/{hoTotal}
                    </span>
                  ) : item.annexure ? (
                    <span
                      className={`font-mono text-[10px] shrink-0 ${
                        isActive ? 'text-[#1E3A5F]/80' : 'text-slate-400'
                      }`}
                    >
                      {item.annexure}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Active RA Bill Context Footer */}
      <div className="p-4 border-t border-slate-200 bg-slate-50/70 space-y-3 shrink-0">
        <div>
          <div className="text-[11px] font-medium text-slate-500">Active RA Bill</div>
          <div className="font-mono text-[11px] font-semibold text-slate-900 mt-0.5 break-all tabular-nums">
            {billNo}
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
            <span>FY {financialYear}</span>
            <span aria-hidden="true">·</span>
            <span>{durationLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-700">{status}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetDemo}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-md hover:bg-slate-100 hover:text-slate-900 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Sample Data
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 h-screen sticky top-0 no-print">
        {sidebarContent}
      </aside>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="absolute inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[272px] max-w-[85vw] h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
