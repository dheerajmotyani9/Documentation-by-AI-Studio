import { useMemo, useRef, useState } from 'react';
import { Download, Search, Upload, CheckCircle2, FileText } from 'lucide-react';
import type {
  BillingState,
  ChemicalType,
  ComputedBillSummary,
  DailyChemicalEntry,
  DailyChlorineEntry,
  MonthFilter,
  OpeningStock,
  UploadedAttachment,
} from '../types/billing';
import { formatNumber } from '../utils/calculations';
import { exportDailyLogCsv } from '../utils/exportUtils';
import { SpecTag } from './SpecTag';
import { InfoTooltip } from './InfoTooltip';

interface DailyLogsViewProps {
  state: BillingState;
  summary: ComputedBillSummary;
  selectedChemical: ChemicalType;
  showSpecs: boolean;
  hideChemicalTabs?: boolean;
  onSelectChemical: (chem: ChemicalType) => void;
  onUpdateOpeningStock: (chem: ChemicalType, patch: Partial<OpeningStock>) => void;
  onUpdateAlumRow: (id: string, patch: Partial<DailyChemicalEntry>) => void;
  onUpdateLimeRow: (id: string, patch: Partial<DailyChemicalEntry>) => void;
  onUpdateChlorineRow: (id: string, patch: Partial<DailyChlorineEntry>) => void;
}

const CHEM_META: Record<ChemicalType, { label: string; annexure: string; uploadLabel: string }> = {
  alum: { label: 'Alum Daily Log', annexure: 'Annexure C1', uploadLabel: 'Jar Test PDF' },
  chlorine: { label: 'Chlorine Daily Log', annexure: 'Annexure C2', uploadLabel: 'Geotag Photo' },
  lime: { label: 'Lime Daily Log', annexure: 'Annexure C3', uploadLabel: 'Jar Test PDF' },
};

export function DailyLogsView({
  state,
  summary,
  selectedChemical,
  showSpecs,
  hideChemicalTabs = false,
  onSelectChemical,
  onUpdateOpeningStock,
  onUpdateLimeRow,
  onUpdateAlumRow,
  onUpdateChlorineRow,
}: DailyLogsViewProps) {
  const [monthFilter, setMonthFilter] = useState<MonthFilter>('all');
  const [search, setSearch] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingUploadRef = useRef<{
    rowId: string;
    field: 'jarTestReport' | 'purchaseInvoice' | 'geotagPhoto';
  } | null>(null);

  const meta = CHEM_META[selectedChemical];
  const opening = state.openingStock[selectedChemical];

  const triggerFileUpload = (
    rowId: string,
    field: 'jarTestReport' | 'purchaseInvoice' | 'geotagPhoto'
  ) => {
    pendingUploadRef.current = { rowId, field };
    fileInputRef.current?.click();
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const target = pendingUploadRef.current;
    e.target.value = '';
    if (!file || !target) return;

    const attachment: UploadedAttachment = {
      name: file.name,
      sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      uploadedAt: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: '2-digit',
      }),
      type:
        target.field === 'jarTestReport'
          ? 'jar-test'
          : target.field === 'geotagPhoto'
            ? 'geotag-photo'
            : 'invoice-pdf',
    };

    if (selectedChemical === 'alum') {
      onUpdateAlumRow(target.rowId, { [target.field]: attachment });
    } else if (selectedChemical === 'lime') {
      onUpdateLimeRow(target.rowId, { [target.field]: attachment });
    } else {
      onUpdateChlorineRow(target.rowId, { [target.field]: attachment });
    }
    pendingUploadRef.current = null;
  };

  const filteredSingleRows = useMemo(() => {
    if (selectedChemical === 'chlorine') return [];
    const ds = selectedChemical === 'alum' ? summary.alumSummary : summary.limeSummary;
    const q = search.trim().toLowerCase();
    return ds.rows.filter((r) => {
      if (monthFilter !== 'all' && r.month !== monthFilter) return false;
      if (q && !r.date.toLowerCase().includes(q) && !r.remarks.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [selectedChemical, summary.alumSummary, summary.limeSummary, monthFilter, search]);

  const filteredChlorineRows = useMemo(() => {
    if (selectedChemical !== 'chlorine') return [];
    const q = search.trim().toLowerCase();
    return summary.chlorineSummary.rows.filter((r) => {
      if (monthFilter !== 'all' && r.month !== monthFilter) return false;
      if (q && !r.date.toLowerCase().includes(q) && !r.remarks.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [selectedChemical, summary.chlorineSummary, monthFilter, search]);

  const activeTotals =
    selectedChemical === 'alum'
      ? summary.alumSummary
      : selectedChemical === 'lime'
        ? summary.limeSummary
        : null;

  return (
    <div className="space-y-5">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,image/*"
        className="hidden"
        onChange={handleFileSelected}
      />

      {/* Top Switcher & Export */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        {!hideChemicalTabs ? (
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
            {(['alum', 'chlorine', 'lime'] as ChemicalType[]).map((chem) => {
              const active = selectedChemical === chem;
              return (
                <button
                  key={chem}
                  type="button"
                  onClick={() => onSelectChemical(chem)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#1E3A5F] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {CHEM_META[chem].label} ({CHEM_META[chem].annexure})
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[#0F2C59]">
              {selectedChemical === 'alum'
                ? 'Alum Daily Consumption Report (Annexure C1)'
                : selectedChemical === 'chlorine'
                  ? 'CL2 Daily Consumption Report — Pre & Post Chlorination (Annexure C2)'
                  : 'Lime Daily Consumption Report (Annexure C3)'}
            </h2>
            <InfoTooltip
              meta={{
                title: `${meta.label} (${meta.annexure})`,
                source: 'Formula',
                description:
                  selectedChemical === 'chlorine'
                    ? 'Tracks both Pre-chlorination (raw water intake) and Post-chlorination (clear water outlet) daily dosing. Total consumption sums both stages and updates stock balance.'
                    : `Daily consumption ledger for ${selectedChemical}. Raw water EMF readings autofetch from Dhara telemetry; editing PPM or Stock Added immediately updates the running balance and Chemical Bill Sheet.`,
                formula:
                  selectedChemical === 'chlorine'
                    ? 'Total CL2 (Kg) = (Raw KL × Pre PPM / 1000) + (Clear KL × Post PPM / 1000)'
                    : 'Consumed (Kg) = Raw Water (KL) × Dosing (PPM) / 1000',
              }}
            />
          </div>
        )}

        <button
          type="button"
          onClick={() => exportDailyLogCsv(state, summary, selectedChemical)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap w-fit"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export {meta.annexure} CSV</span>
        </button>
      </div>

      {/* Opening Stock Configuration Strip */}
      <section className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <div>
          <label
            htmlFor="opening-stock-qty"
            className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-1"
          >
            <span>Opening Stock</span>
            <InfoTooltip
              meta={{
                title: 'Opening Stock (Kg)',
                source: 'Autofetch',
                description:
                  'Balance stock carried forward from closing stock of the previous quarter (editable for simulation). Used as the first FIFO slab on the Bill Sheet.',
                formula: 'Row 1 Balance = Opening Stock + Stock Added − Consumed',
              }}
            />
            <SpecTag visible={showSpecs} kind="manual" />
          </label>
          <div className="flex items-stretch rounded-md border border-slate-300 overflow-hidden bg-slate-50 focus-within:border-[#1D6BC2] focus-within:bg-white transition-colors">
            <input
              id="opening-stock-qty"
              type="number"
              min="0"
              value={opening.qtyKg}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                onUpdateOpeningStock(selectedChemical, { qtyKg: Number.isFinite(val) ? val : 0 });
              }}
              className="flex-1 min-w-0 font-mono tabular-nums text-sm font-medium text-slate-900 px-3 py-1.5 bg-transparent focus:outline-none"
            />
            <span className="inline-flex items-center px-3 text-xs font-semibold font-mono text-slate-700 bg-slate-200/80 border-l border-slate-300 whitespace-nowrap select-none">
              (Kg)
            </span>
          </div>
        </div>

        <div>
          <label
            htmlFor="opening-accepted-rate"
            className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-1"
          >
            <span>Opening Accepted Rate</span>
            <InfoTooltip
              meta={{
                title: 'Opening Accepted Rate (Rs./Kg)',
                source: 'Autofetch',
                description:
                  'Rate carried forward from the last accepted lot of the previous quarter. Prices the Opening Stock FIFO slab on the Bill Sheet.',
                formula: 'Opening Slab Cost = MIN(Consumed, Opening Stock) × Rate',
              }}
            />
            <SpecTag visible={showSpecs} kind="autofetch" label="Prev Qtr" />
          </label>
          <div className="flex items-stretch rounded-md border border-slate-300 overflow-hidden bg-slate-50 focus-within:border-[#1D6BC2] focus-within:bg-white transition-colors">
            <input
              id="opening-accepted-rate"
              type="number"
              min="0"
              step="0.1"
              value={opening.ratePerKg}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                onUpdateOpeningStock(selectedChemical, {
                  ratePerKg: Number.isFinite(val) ? val : 0,
                  firmRate: Number.isFinite(val) ? val : 0,
                });
              }}
              className="flex-1 min-w-0 font-mono tabular-nums text-sm font-medium text-slate-900 px-3 py-1.5 bg-transparent focus:outline-none"
            />
            <span className="inline-flex items-center px-3 text-xs font-semibold font-mono text-slate-700 bg-slate-200/80 border-l border-slate-300 whitespace-nowrap select-none">
              (Rs./Kg)
            </span>
          </div>
        </div>

        <div className="text-xs">
          <div className="text-slate-500 mb-1">Closing Stock (Auto-calculated)</div>
          <div className="text-base font-bold font-mono tabular-nums text-[#1E3A5F]">
            {selectedChemical === 'chlorine'
              ? formatNumber(summary.chlorineSummary.closingStockKg)
              : formatNumber(activeTotals?.closingStockKg ?? 0)}{' '}
            kg
          </div>
        </div>

        <div className="text-xs">
          <div className="text-slate-500 mb-1">Total Consumed (Q1)</div>
          <div className="text-base font-bold font-mono tabular-nums text-slate-900">
            {selectedChemical === 'chlorine'
              ? formatNumber(summary.chlorineSummary.totalConsumedKg)
              : formatNumber(activeTotals?.totalConsumedKg ?? 0)}{' '}
            kg
          </div>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-md w-fit">
          {(['all', 'Apr-26', 'May-26', 'Jun-26'] as MonthFilter[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMonthFilter(m)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                monthFilter === m
                  ? 'bg-[#1E3A5F] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {m === 'all' ? 'All Q1 (91d)' : m}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by date or remark..."
            aria-label="Filter daily log entries by date or remark"
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Data Grid */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto table-scroll max-h-[540px]">
          {selectedChemical === 'chlorine' ? (
            <table className="w-full border-collapse text-xs min-w-[1160px]">
              <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200">
                <tr className="bg-[#1E3A5F] text-white text-[11px]">
                  <th rowSpan={2} className="px-2.5 py-2 border-r border-slate-600/40 text-center w-12">
                    S.No.
                  </th>
                  <th rowSpan={2} className="px-3 py-2 border-r border-slate-600/40 text-left w-24">
                    Date
                  </th>
                  <th colSpan={3} className="px-2 py-1.5 border-r border-b border-slate-600/40 text-center">
                    Pre-chlorination
                  </th>
                  <th colSpan={3} className="px-2 py-1.5 border-r border-b border-slate-600/40 text-center">
                    Post-chlorination
                  </th>
                  <th rowSpan={2} className="px-2.5 py-2 border-r border-slate-600/40 text-right w-24">
                    <span className="inline-flex items-center gap-1">
                      Total CL2 (Kg)
                      <InfoTooltip
                        tone="dark"
                        meta={{
                          title: 'Col 9 — Total CL2 Consumed (Kg)',
                          source: 'Formula',
                          description: 'Combined daily chlorine consumed across pre- and post-chlorination stages.',
                          formula: 'Col 9 = Col 5 (Pre CL2 Kg) + Col 8 (Post CL2 Kg)',
                        }}
                      />
                    </span>
                  </th>
                  <th rowSpan={2} className="px-2.5 py-2 border-r border-slate-600/40 text-right w-24">
                    <span className="inline-flex items-center gap-1">
                      Balance (Kg)
                      <InfoTooltip
                        tone="dark"
                        meta={{
                          title: 'Col 10 — Balance Chlorine Stock (Kg)',
                          source: 'Formula',
                          description: 'Running daily closing stock balance carried to the next row and finally into the Bill Sheet.',
                          formula: 'Row 1: Opening + Col 11 − Col 9 · Row N: Prev Balance + Col 11 − Col 9',
                        }}
                      />
                    </span>
                  </th>
                  <th rowSpan={2} className="px-2.5 py-2 border-r border-slate-600/40 text-right w-24">
                    <span className="inline-flex items-center gap-1">
                      Added (Kg)
                      <InfoTooltip
                        tone="dark"
                        meta={{
                          title: 'Col 11 — Stock Added (Kg)',
                          source: 'Manual',
                          description: 'Enter chlorine cylinder/tonner quantity received on that date. Requires uploading the purchase tax invoice.',
                        }}
                      />
                    </span>
                  </th>
                  <th rowSpan={2} className="px-2.5 py-2 border-r border-slate-600/40 text-left w-36">
                    <span className="inline-flex items-center gap-1">
                      Geotag / Invoice
                      <InfoTooltip
                        tone="dark"
                        meta={{
                          title: 'Supporting Evidence Upload',
                          source: 'Upload',
                          description: 'Upload daily residual chlorine test geotagged photo (or tax invoice PDF whenever Stock Added > 0).',
                        }}
                      />
                    </span>
                  </th>
                  <th rowSpan={2} className="px-3 py-2 text-left min-w-[160px]">
                    <span className="inline-flex items-center gap-1">
                      Remarks
                      <InfoTooltip
                        tone="dark"
                        meta={{
                          title: 'Col 12 — Remarks',
                          source: 'Manual',
                          description: 'Note plant shutdowns, cylinder receipts, or residual chlorine observations.',
                        }}
                      />
                    </span>
                  </th>
                </tr>
                <tr className="bg-slate-800 text-slate-100 text-[10px]">
                  <th className="px-2 py-1.5 border-r border-slate-700 text-right">
                    <span className="inline-flex items-center gap-1">
                      Raw KL
                      <InfoTooltip
                        tone="dark"
                        meta={{
                          title: 'Col 3 — Raw Water Quantity (KL)',
                          source: 'Autofetch',
                          description: 'Daily raw water drawn from intake EMF reading, autofetched from flow meter telemetry.',
                        }}
                      />
                    </span>
                  </th>
                  <th className="px-2 py-1.5 border-r border-slate-700 text-right">
                    <span className="inline-flex items-center gap-1">
                      PPM
                      <InfoTooltip
                        tone="dark"
                        meta={{
                          title: 'Col 4 — Pre-chlorination Dosing (PPM)',
                          source: 'Manual',
                          description: 'Manual entry of pre-chlorination dose rate in parts per million (mg/L).',
                        }}
                      />
                    </span>
                  </th>
                  <th className="px-2 py-1.5 border-r border-slate-700 text-right">
                    <span className="inline-flex items-center gap-1">
                      CL2 Kg
                      <InfoTooltip
                        tone="dark"
                        meta={{
                          title: 'Col 5 — Pre CL2 Consumed (Kg)',
                          source: 'Formula',
                          description: 'Auto-calculated pre-chlorination chlorine consumption.',
                          formula: 'Col 5 = Col 3 × Col 4 / 1000',
                        }}
                      />
                    </span>
                  </th>
                  <th className="px-2 py-1.5 border-r border-slate-700 text-right">
                    <span className="inline-flex items-center gap-1">
                      Clear KL
                      <InfoTooltip
                        tone="dark"
                        meta={{
                          title: 'Col 6 — Clear Water Quantity (KL)',
                          source: 'Autofetch',
                          description: 'Daily treated clear water output reading autofetched from WTP outlet meter.',
                        }}
                      />
                    </span>
                  </th>
                  <th className="px-2 py-1.5 border-r border-slate-700 text-right">
                    <span className="inline-flex items-center gap-1">
                      PPM
                      <InfoTooltip
                        tone="dark"
                        meta={{
                          title: 'Col 7 — Post-chlorination Dosing (PPM)',
                          source: 'Manual',
                          description: 'Manual entry of post-chlorination disinfection dose rate in ppm (mg/L).',
                        }}
                      />
                    </span>
                  </th>
                  <th className="px-2 py-1.5 border-r border-slate-700 text-right">
                    <span className="inline-flex items-center gap-1">
                      CL2 Kg
                      <InfoTooltip
                        tone="dark"
                        meta={{
                          title: 'Col 8 — Post CL2 Consumed (Kg)',
                          source: 'Formula',
                          description: 'Auto-calculated post-chlorination chlorine consumption.',
                          formula: 'Col 8 = Col 6 × Col 7 / 1000',
                        }}
                      />
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-[11px]">
                {filteredChlorineRows.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="py-10 text-center text-slate-500 font-sans">
                      No daily chlorine logs match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredChlorineRows.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="px-2 py-1.5 text-center text-slate-400">{row.sno}</td>
                      <td className="px-3 py-1.5 font-sans font-medium text-slate-900 whitespace-nowrap">
                        {row.date}
                      </td>
                      <td className="px-2 py-1.5 text-right text-sky-900 bg-sky-50/35">
                        {formatNumber(row.rawWaterKl)}
                      </td>
                      <td className="px-1.5 py-1 text-right">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          aria-label={`Pre chlorination dosing PPM for ${row.date}`}
                          value={row.preDosingPpm}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            onUpdateChlorineRow(row.id, {
                              preDosingPpm: Number.isFinite(val) ? Math.max(0, val) : 0,
                            });
                          }}
                          className="w-16 text-right px-1.5 py-1 rounded border border-amber-200 bg-amber-50/40 text-slate-900"
                        />
                      </td>
                      <td className="px-2 py-1.5 text-right text-slate-700">
                        {row.preConsumedKg.toFixed(2)}
                      </td>
                      <td className="px-2 py-1.5 text-right text-sky-900 bg-sky-50/35">
                        {formatNumber(row.clearWaterKl)}
                      </td>
                      <td className="px-1.5 py-1 text-right">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          aria-label={`Post chlorination dosing PPM for ${row.date}`}
                          value={row.postDosingPpm}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            onUpdateChlorineRow(row.id, {
                              postDosingPpm: Number.isFinite(val) ? Math.max(0, val) : 0,
                            });
                          }}
                          className="w-16 text-right px-1.5 py-1 rounded border border-amber-200 bg-amber-50/40 text-slate-900"
                        />
                      </td>
                      <td className="px-2 py-1.5 text-right text-slate-700">
                        {row.postConsumedKg.toFixed(2)}
                      </td>
                      <td className="px-2 py-1.5 text-right font-semibold text-slate-900">
                        {row.totalConsumedKg.toFixed(2)}
                      </td>
                      <td className="px-2 py-1.5 text-right font-semibold text-[#1E3A5F]">
                        {formatNumber(row.balanceKg)}
                      </td>
                      <td className="px-1.5 py-1 text-right">
                        <input
                          type="number"
                          min="0"
                          aria-label={`Chlorine stock added kg for ${row.date}`}
                          value={row.stockAddedKg || ''}
                          placeholder="0"
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            onUpdateChlorineRow(row.id, {
                              stockAddedKg: Number.isFinite(val) ? Math.max(0, val) : 0,
                            });
                          }}
                          className="w-20 text-right px-1.5 py-1 rounded border border-slate-200 bg-white text-slate-900"
                        />
                      </td>
                      <td className="px-2 py-1.5 font-sans">
                        <button
                          type="button"
                          onClick={() =>
                            triggerFileUpload(
                              row.id,
                              row.stockAddedKg > 0 ? 'purchaseInvoice' : 'geotagPhoto'
                            )
                          }
                          className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded border transition-colors whitespace-nowrap ${
                            row.geotagPhoto || row.purchaseInvoice
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {row.geotagPhoto || row.purchaseInvoice ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" />
                              <span>{row.stockAddedKg > 0 ? 'Invoice' : 'Geotag'}</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-3 h-3" />
                              <span>{row.stockAddedKg > 0 ? 'Upload Inv' : 'Upload Photo'}</span>
                            </>
                          )}
                        </button>
                      </td>
                      <td className="px-2 py-1 font-sans">
                        <input
                          type="text"
                          value={row.remarks}
                          placeholder="Add remark..."
                          aria-label={`Remark for ${row.date}`}
                          onChange={(e) => onUpdateChlorineRow(row.id, { remarks: e.target.value })}
                          className="w-full px-1.5 py-1 text-[11px] text-slate-700 bg-transparent border border-transparent hover:border-slate-200 focus:border-slate-300 focus:bg-white rounded"
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot className="sticky bottom-0 bg-slate-100 border-t-2 border-slate-300 font-mono tabular-nums text-[11px] font-bold text-slate-900">
                <tr>
                  <td colSpan={2} className="px-3 py-2 font-sans">
                    Q1 Total (91 days)
                  </td>
                  <td className="px-2 py-2 text-right">
                    {formatNumber(summary.chlorineSummary.totalRawWaterKl)}
                  </td>
                  <td className="px-2 py-2" />
                  <td className="px-2 py-2 text-right">
                    {formatNumber(summary.chlorineSummary.totalPreConsumedKg)}
                  </td>
                  <td className="px-2 py-2 text-right">
                    {formatNumber(summary.chlorineSummary.totalClearWaterKl)}
                  </td>
                  <td className="px-2 py-2" />
                  <td className="px-2 py-2 text-right">
                    {formatNumber(summary.chlorineSummary.totalPostConsumedKg)}
                  </td>
                  <td className="px-2 py-2 text-right">
                    {formatNumber(summary.chlorineSummary.totalConsumedKg)}
                  </td>
                  <td className="px-2 py-2 text-right text-[#1E3A5F]">
                    {formatNumber(summary.chlorineSummary.closingStockKg)}
                  </td>
                  <td className="px-2 py-2 text-right">
                    {formatNumber(summary.chlorineSummary.totalStockAddedKg)}
                  </td>
                  <td colSpan={2} className="px-2 py-2 font-sans text-[11px] font-medium text-slate-500">
                    {summary.chlorineSummary.geotagCount} geotag photos attached
                  </td>
                </tr>
              </tfoot>
            </table>
          ) : (
            <table className="w-full border-collapse text-xs min-w-[1000px]">
              <thead className="sticky top-0 z-10 bg-[#1E3A5F] text-white text-[11px]">
                <tr>
                  <th className="px-2.5 py-2.5 border-r border-slate-600/40 text-center w-12">
                    S.No.
                  </th>
                  <th className="px-3 py-2.5 border-r border-slate-600/40 text-left w-24">Date</th>
                  <th className="px-3 py-2.5 border-r border-slate-600/40 text-right w-32">
                    <span className="inline-flex items-center gap-1">
                      Raw Water (KL)
                      <InfoTooltip
                        tone="dark"
                        meta={{
                          title: 'Col 3 — Total Raw Water Drawn (KL)',
                          source: 'Autofetch',
                          description:
                            'Daily raw water intake volume fetched from EMF flow meter telemetry (Dhara module).',
                          example: '1-Apr-26: 5,000.000 KL',
                        }}
                      />
                    </span>
                  </th>
                  <th className="px-3 py-2.5 border-r border-slate-600/40 text-right w-28">
                    <span className="inline-flex items-center gap-1">
                      Dosing (PPM)
                      <InfoTooltip
                        tone="dark"
                        meta={{
                          title: `Col 4 — ${selectedChemical === 'alum' ? 'Alum' : 'Lime'} Dosing (PPM)`,
                          source: 'Manual',
                          description:
                            'Operator-entered daily dosing rate determined by raw water jar test (mg/L = PPM). Editable inline.',
                        }}
                      />
                    </span>
                  </th>
                  <th className="px-3 py-2.5 border-r border-slate-600/40 text-left w-36">
                    <span className="inline-flex items-center gap-1">
                      Jar Test Report
                      <InfoTooltip
                        tone="dark"
                        meta={{
                          title: 'Upload Jar Test Report (PDF)',
                          source: 'Upload',
                          description:
                            'Daily lab jar test report justifying the applied PPM dosing. Mandatory for PIU retention checklist (Item 10).',
                        }}
                      />
                    </span>
                  </th>
                  <th className="px-3 py-2.5 border-r border-slate-600/40 text-right w-28">
                    <span className="inline-flex items-center gap-1">
                      Consumed (Kg)
                      <InfoTooltip
                        tone="dark"
                        meta={{
                          title: `Col 5 — Total ${selectedChemical === 'alum' ? 'Alum' : 'Lime'} Consumed (Kg)`,
                          source: 'Formula',
                          description:
                            'Converts volume (KL) and concentration (PPM) into total dry chemical weight consumed in kilograms.',
                          formula: 'Col 5 = Col 3 (KL) × Col 4 (PPM) / 1,000',
                          example: '5,000 KL × 10 PPM / 1,000 = 50.00 Kg',
                        }}
                      />
                    </span>
                  </th>
                  <th className="px-3 py-2.5 border-r border-slate-600/40 text-right w-28">
                    <span className="inline-flex items-center gap-1">
                      Balance (Kg)
                      <InfoTooltip
                        tone="dark"
                        meta={{
                          title: 'Col 6 — Balance Stock (Kg)',
                          source: 'Formula',
                          description:
                            'Running daily inventory balance. Last row becomes the quarter Closing Stock carried forward.',
                          formula:
                            'Row 1: Opening + Col 7 − Col 5 · Row N+: Previous Balance + Col 7 − Col 5',
                        }}
                      />
                    </span>
                  </th>
                  <th className="px-3 py-2.5 border-r border-slate-600/40 text-right w-28">
                    <span className="inline-flex items-center gap-1">
                      Stock Added (Kg)
                      <InfoTooltip
                        tone="dark"
                        meta={{
                          title: 'Col 7 — Stock Added (Kg)',
                          source: 'Manual',
                          description:
                            'Quantity of chemical received at WTP stores on this date. Automatically triggers purchase invoice upload requirement.',
                        }}
                      />
                    </span>
                  </th>
                  <th className="px-3 py-2.5 border-r border-slate-600/40 text-left w-36">
                    <span className="inline-flex items-center gap-1">
                      Purchase Invoice
                      <InfoTooltip
                        tone="dark"
                        meta={{
                          title: 'Tax Invoice Upload (PDF)',
                          source: 'Upload',
                          description:
                            'Upload supplier tax invoice whenever Stock Added > 0. Synced with the Received Chemical Sheet.',
                        }}
                      />
                    </span>
                  </th>
                  <th className="px-3 py-2.5 text-left min-w-[180px]">
                    <span className="inline-flex items-center gap-1">
                      Remarks
                      <InfoTooltip
                        tone="dark"
                        meta={{
                          title: 'Col 8 — Remarks',
                          source: 'Manual',
                          description:
                            'Record delivery receipts, turbidity surges, monsoon shocks, or plant shutdown notes.',
                        }}
                      />
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-[11px]">
                {filteredSingleRows.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-10 text-center text-slate-500 font-sans">
                      No daily log entries match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredSingleRows.map((row) => {
                    const updateFn =
                      selectedChemical === 'alum' ? onUpdateAlumRow : onUpdateLimeRow;
                    return (
                      <tr key={row.id} className="hover:bg-slate-50">
                        <td className="px-2.5 py-1.5 text-center text-slate-400">{row.sno}</td>
                        <td className="px-3 py-1.5 font-sans font-medium text-slate-900 whitespace-nowrap">
                          {row.date}
                        </td>
                        <td className="px-3 py-1.5 text-right text-sky-900 bg-sky-50/35">
                          {formatNumber(row.rawWaterKl, 3)}
                        </td>
                        <td className="px-2 py-1 text-right">
                          <input
                            type="number"
                            min="0"
                            step="1"
                            aria-label={`${selectedChemical} dosing PPM for ${row.date}`}
                            value={row.dosingPpm}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              updateFn(row.id, {
                                dosingPpm: Number.isFinite(val) ? Math.max(0, val) : 0,
                              });
                            }}
                            className="w-20 text-right px-2 py-1 rounded border border-amber-200 bg-amber-50/40 text-slate-900"
                          />
                        </td>
                        <td className="px-3 py-1.5 font-sans">
                          <button
                            type="button"
                            onClick={() => triggerFileUpload(row.id, 'jarTestReport')}
                            className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded border transition-colors whitespace-nowrap ${
                              row.jarTestReport
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {row.jarTestReport ? (
                              <>
                                <FileText className="w-3 h-3" />
                                <span>Attached</span>
                              </>
                            ) : (
                              <>
                                <Upload className="w-3 h-3" />
                                <span>Upload PDF</span>
                              </>
                            )}
                          </button>
                        </td>
                        <td className="px-3 py-1.5 text-right font-semibold text-slate-900">
                          {row.consumedKg.toFixed(2)}
                        </td>
                        <td className="px-3 py-1.5 text-right font-semibold text-[#1E3A5F]">
                          {formatNumber(row.balanceKg, 2)}
                        </td>
                        <td className="px-2 py-1 text-right">
                          <input
                            type="number"
                            min="0"
                            placeholder="0"
                            aria-label={`${selectedChemical} stock added kg for ${row.date}`}
                            value={row.stockAddedKg || ''}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              updateFn(row.id, {
                                stockAddedKg: Number.isFinite(val) ? Math.max(0, val) : 0,
                              });
                            }}
                            className="w-24 text-right px-2 py-1 rounded border border-slate-200 bg-white text-slate-900"
                          />
                        </td>
                        <td className="px-3 py-1.5 font-sans">
                          {row.stockAddedKg > 0 || row.purchaseInvoice ? (
                            <button
                              type="button"
                              onClick={() => triggerFileUpload(row.id, 'purchaseInvoice')}
                              className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded border transition-colors whitespace-nowrap ${
                                row.purchaseInvoice
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                  : 'border-amber-200 bg-amber-50 text-amber-800'
                              }`}
                            >
                              {row.purchaseInvoice ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Invoice PDF</span>
                                </>
                              ) : (
                                <>
                                  <Upload className="w-3 h-3" />
                                  <span>Upload Inv</span>
                                </>
                              )}
                            </button>
                          ) : (
                            <span className="text-slate-300 text-[11px]">—</span>
                          )}
                        </td>
                        <td className="px-2 py-1 font-sans">
                          <input
                            type="text"
                            value={row.remarks}
                            placeholder="Add remark..."
                            aria-label={`Remark for ${row.date}`}
                            onChange={(e) => updateFn(row.id, { remarks: e.target.value })}
                            className="w-full px-1.5 py-1 text-[11px] text-slate-700 bg-transparent border border-transparent hover:border-slate-200 focus:border-slate-300 focus:bg-white rounded"
                          />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {activeTotals && (
                <tfoot className="sticky bottom-0 bg-slate-100 border-t-2 border-slate-300 font-mono tabular-nums text-[11px] font-bold text-slate-900">
                  <tr>
                    <td colSpan={2} className="px-3 py-2 font-sans">
                      Q1 Total (91 days)
                    </td>
                    <td className="px-3 py-2 text-right">
                      {formatNumber(activeTotals.totalRawWaterKl, 3)}
                    </td>
                    <td className="px-3 py-2" />
                    <td className="px-3 py-2 font-sans text-[11px] font-medium text-slate-600">
                      {activeTotals.jarTestUploadedCount}/91 uploaded
                    </td>
                    <td className="px-3 py-2 text-right">
                      {formatNumber(activeTotals.totalConsumedKg, 2)}
                    </td>
                    <td className="px-3 py-2 text-right text-[#1E3A5F]">
                      {formatNumber(activeTotals.closingStockKg, 2)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {formatNumber(activeTotals.totalStockAddedKg, 2)}
                    </td>
                    <td colSpan={2} className="px-3 py-2 font-sans text-[11px] font-medium text-slate-500">
                      Formula: Consumed = KL × PPM ÷ 1,000
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
