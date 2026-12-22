import { X, FileSpreadsheet, FileText, Printer, Braces, Download, Check } from 'lucide-react';
import { useState } from 'react';
import type { BillingState, ComputedBillSummary } from '../types/billing';
import {
  exportBillSheetCsv,
  exportChecklistCsv,
  exportDailyLogCsv,
  exportFullExcelWorkbook,
  exportJsonSnapshot,
  exportRateComparisonCsv,
  exportReceivedCsv,
} from '../utils/exportUtils';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  state: BillingState;
  summary: ComputedBillSummary;
}

export function ExportModal({ open, onClose, state, summary }: ExportModalProps) {
  const [recentExport, setRecentExport] = useState<string | null>(null);

  if (!open) return null;

  const markExported = (label: string, fn: () => void) => {
    fn();
    setRecentExport(label);
    window.setTimeout(() => setRecentExport(null), 2600);
  };

  const handlePrint = () => {
    onClose();
    window.setTimeout(() => {
      window.print();
    }, 180);
  };

  const sheetExports = [
    {
      id: 'bill-csv',
      label: 'Chemical Consumption Bill Sheet (CSV)',
      detail: '24-column FIFO slabs, excess water deduction, GST total',
      action: () => markExported('Bill Sheet CSV', () => exportBillSheetCsv(state, summary)),
    },
    {
      id: 'alum-csv',
      label: 'Annexure C1 — Alum Daily Log (CSV)',
      detail: `${summary.alumSummary.rows.length} daily rows · Closing ${summary.alumSummary.closingStockKg.toFixed(2)} kg`,
      action: () => markExported('Alum Daily CSV', () => exportDailyLogCsv(state, summary, 'alum')),
    },
    {
      id: 'cl2-csv',
      label: 'Annexure C2 — Chlorine Daily Log (CSV)',
      detail: `${summary.chlorineSummary.rows.length} daily rows · Pre & Post CL2`,
      action: () => markExported('Chlorine Daily CSV', () => exportDailyLogCsv(state, summary, 'chlorine')),
    },
    {
      id: 'lime-csv',
      label: 'Annexure C3 — Lime Daily Log (CSV)',
      detail: `${summary.limeSummary.rows.length} daily rows · Closing ${summary.limeSummary.closingStockKg.toFixed(2)} kg`,
      action: () => markExported('Lime Daily CSV', () => exportDailyLogCsv(state, summary, 'lime')),
    },
    {
      id: 'rates-csv',
      label: 'Annexure C4 — Rate Comparison Matrix (CSV)',
      detail: 'DGS&D vs MPLUN vs Firm Invoice per batch lot',
      action: () => markExported('Rate Comparison CSV', () => exportRateComparisonCsv(state, summary)),
    },
    {
      id: 'received-csv',
      label: 'Received Chemical Sheet (CSV)',
      detail: `${state.received.length} supplier invoice batches with values`,
      action: () => markExported('Received Sheet CSV', () => exportReceivedCsv(state)),
    },
    {
      id: 'checklists-csv',
      label: 'HO & PIU Checklists + Sign-Offs (CSV)',
      detail: `${summary.compliance.hoVerified}/${summary.compliance.hoTotal} HO · ${summary.compliance.piuVerified}/${summary.compliance.piuTotal} PIU`,
      action: () => markExported('Checklists CSV', () => exportChecklistCsv(state)),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden">
        <div className="flex items-start justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div>
            <h2 id="export-modal-title" className="text-base font-semibold text-slate-900">
              Export Billing Pack
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
              {state.metadata.billNo} · {state.metadata.periodFrom} to {state.metadata.periodTo}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {recentExport && (
            <div className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md">
              <Check className="w-4 h-4 shrink-0" />
              <span>Downloaded {recentExport}</span>
            </div>
          )}

          {/* Complete Pack Actions */}
          <div>
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
              Complete Submission Pack
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() =>
                  markExported('Excel Workbook (.xls)', () =>
                    exportFullExcelWorkbook(state, summary)
                  )
                }
                className="flex flex-col items-start gap-2 p-3.5 rounded-md border border-[#1E3A5F] bg-[#EFF4FA] hover:bg-[#E2EBF6] text-left transition-colors"
              >
                <FileSpreadsheet className="w-5 h-5 text-[#1E3A5F]" />
                <div>
                  <div className="text-sm font-semibold text-[#1E3A5F]">Excel Workbook</div>
                  <div className="text-xs text-slate-600 mt-0.5">Formatted .xls pack</div>
                </div>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="flex flex-col items-start gap-2 p-3.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-left transition-colors"
              >
                <Printer className="w-5 h-5 text-slate-700" />
                <div>
                  <div className="text-sm font-semibold text-slate-900">Print / Save PDF</div>
                  <div className="text-xs text-slate-500 mt-0.5">Landscape active view</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  markExported('JSON Audit Snapshot', () => exportJsonSnapshot(state, summary))
                }
                className="flex flex-col items-start gap-2 p-3.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-left transition-colors"
              >
                <Braces className="w-5 h-5 text-slate-700" />
                <div>
                  <div className="text-sm font-semibold text-slate-900">JSON Snapshot</div>
                  <div className="text-xs text-slate-500 mt-0.5">Structured API payload</div>
                </div>
              </button>
            </div>
          </div>

          {/* Individual Annexures */}
          <div>
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Individual Annexure Exports (CSV)
            </h3>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-md overflow-hidden">
              {sheetExports.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 px-4 py-2.5 bg-white hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">{item.label}</div>
                      <div className="text-xs text-slate-500 truncate">{item.detail}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={item.action}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    CSV
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-200 bg-slate-50">
          <span className="text-xs text-slate-500">
            Generated client-side from current unsaved or saved edits.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
