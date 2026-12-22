import { Download, Info } from 'lucide-react';
import type { BillingState, BillMetadata, ComputedBillSummary } from '../types/billing';
import { formatINR, formatNumber } from '../utils/calculations';
import { exportBillSheetCsv } from '../utils/exportUtils';
import { SpecTag } from './SpecTag';
import { InfoTooltip } from './InfoTooltip';

interface BillSheetViewProps {
  state: BillingState;
  summary: ComputedBillSummary;
  showSpecs: boolean;
  onUpdateMetadata: (patch: Partial<BillMetadata>) => void;
}

export function BillSheetView({
  state,
  summary,
  showSpecs,
  onUpdateMetadata,
}: BillSheetViewProps) {
  const maxSlabs = Math.max(
    summary.alum.slabs.length,
    summary.lime.slabs.length,
    summary.chlorine.slabs.length,
    1
  );

  const slabIndices = Array.from({ length: maxSlabs }, (_, i) => i);

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold tracking-tight text-[#0F2C59]">
              Chemical Consumption Bill Sheet
            </h2>
            <InfoTooltip
              size="md"
              meta={{
                title: 'Chemical Consumption Bill Sheet (24-Column Master)',
                source: 'Formula',
                description:
                  'Consolidates water intake, allowable losses, excess raw water deduction, daily consumption logs (Alum, Lime, CL2), FIFO slab pricing from Annexure C4, GST, and opening/closing balances.',
                formula: 'Net Payable = Σ(FIFO Qty × Accepted Rate) − Excess Deduction + GST',
              }}
            />
            <SpecTag visible={showSpecs} kind="formula" label="24-Column Master" />
          </div>
          <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
            {state.metadata.billNo} · {state.metadata.periodFrom} to {state.metadata.periodTo} · FY{' '}
            {state.metadata.financialYear}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 no-print">
          <button
            type="button"
            onClick={() => exportBillSheetCsv(state, summary)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <InfoTooltip
            meta={{
              title: 'Export Bill Sheet CSV',
              source: 'Master',
              description:
                'Exports all 24 columns, FIFO slab rows, total row, weighted average rates, and GST summary to a spreadsheet-ready CSV.',
            }}
          />
        </div>
      </div>

      {/* Main 24-Column Master Spreadsheet */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2 bg-slate-50 border-b border-slate-200 text-[11px] text-slate-500 no-print">
          <span className="flex items-center gap-1.5">
            <span>24-column O&amp;M Chemical Consumption Bill Sheet (FIFO slab valuation)</span>
            <InfoTooltip
              meta={{
                title: 'How to Read Column Tooltips',
                source: 'Master',
                description:
                  'Hover or click the info icon on any column header below to inspect its exact Excel formula, linked sheet source, and live example.',
              }}
            />
          </span>
          <span className="font-mono">Scroll horizontally for Col 1–24 →</span>
        </div>
        <div className="overflow-x-auto table-scroll">
          <table className="w-full border-collapse text-[11px] min-w-[1720px]">
            <thead>
              {/* Group Header Row */}
              <tr className="bg-[#1E3A5F] text-white text-left">
                <th rowSpan={2} className="px-2.5 py-2 border-r border-slate-600/40 text-center w-12">
                  <div className="flex flex-col items-center gap-0.5">
                    <span>S.No.</span>
                    <InfoTooltip
                      tone="dark"
                      meta={{
                        title: 'Col 1 — Serial Number',
                        source: 'Master',
                        description: 'Sequential quarterly bill row index.',
                      }}
                    />
                  </div>
                </th>
                <th rowSpan={2} className="px-2.5 py-2 border-r border-slate-600/40 min-w-[112px]">
                  <div className="flex items-center gap-1">
                    <span>Duration</span>
                    <InfoTooltip
                      tone="dark"
                      meta={{
                        title: 'Col 2 — Billing Duration',
                        source: 'Master',
                        description:
                          'Start and end dates of the active RA Bill Quarter (e.g., 01-04-2026 to 30-06-2026).',
                      }}
                    />
                  </div>
                </th>
                <th rowSpan={2} className="px-2.5 py-2 border-r border-slate-600/40 text-right min-w-[118px]">
                  <div className="flex items-center justify-end gap-1">
                    <span>Intake EMF (KL)</span>
                    <InfoTooltip
                      tone="dark"
                      meta={{
                        title: 'Col 3 — Raw Water Drawn (EMF)',
                        source: 'Autofetch',
                        description:
                          'Total raw water drawn from intake as per Electromagnetic Flowmeter (EMF) reading summed across the quarter.',
                        formula: 'Σ(Daily Raw Water KL)',
                        example: `${formatNumber(summary.emfIntakeKl)} KL`,
                      }}
                    />
                  </div>
                </th>
                <th rowSpan={2} className="px-2.5 py-2 border-r border-slate-600/40 text-right min-w-[132px]">
                  <div className="flex items-center justify-end gap-1">
                    <span>OHT + Losses (KL)</span>
                    <InfoTooltip
                      tone="dark"
                      meta={{
                        title: 'Col 4 — Water Supplied + Allowable Losses',
                        source: 'Formula',
                        description:
                          'Total clear water supplied to all OHTs & bulk points adjusted upward for permissible transmission/WTP losses.',
                        formula: `Σ(OHT Supplied KL) ÷ ${state.metadata.allowableLossFactor}`,
                        example: `${formatNumber(summary.ohtSuppliedWithLossesKl)} KL`,
                      }}
                    />
                  </div>
                </th>
                <th rowSpan={2} className="px-2.5 py-2 border-r border-slate-600/40 text-right min-w-[112px]">
                  <div className="flex items-center justify-end gap-1">
                    <span>Excess Water (KL)</span>
                    <InfoTooltip
                      tone="dark"
                      meta={{
                        title: 'Col 5 — Excess Raw Water Withdrawn',
                        source: 'Formula',
                        description:
                          'Raw water withdrawn beyond permissible losses. Triggers proportional chemical deduction in Columns 15–17.',
                        formula: 'MAX(0, Col 3 − Col 4)',
                        example: `MAX(0, ${formatNumber(summary.emfIntakeKl)} − ${formatNumber(summary.ohtSuppliedWithLossesKl)}) = ${formatNumber(summary.excessRawWaterKl)} KL`,
                      }}
                    />
                  </div>
                </th>
                <th colSpan={3} className="px-2 py-1.5 border-r border-b border-slate-600/40 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <span>Actual Consumption (Kg)</span>
                    <InfoTooltip
                      tone="dark"
                      meta={{
                        title: 'Cols 6–8 — Actual Chemical Consumption',
                        source: 'Autofetch',
                        description:
                          'Quarter totals pulled directly from Alum Daily Consumption (Col 6), Lime Daily Consumption (Col 7), and CL2 Daily Consumption (Col 8).',
                        formula: 'Σ(Daily Consumed Kg) from C1 / C3 / C2 sheets',
                      }}
                    />
                  </div>
                </th>
                <th colSpan={3} className="px-2 py-1.5 border-r border-b border-slate-600/40 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <span>Eligible Qty — FIFO Slab (Kg)</span>
                    <InfoTooltip
                      tone="dark"
                      meta={{
                        title: 'Eligible Consumption Qty (FIFO Split)',
                        source: 'Formula',
                        description:
                          'Splits each chemical’s actual consumption chronologically across available stock lots: Opening Stock is consumed first, then received invoice batches.',
                        formula: 'MIN(Remaining Consumption, Lot Valid Stock Kg)',
                      }}
                    />
                  </div>
                </th>
                <th colSpan={3} className="px-2 py-1.5 border-r border-b border-slate-600/40 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <span>Accepted Rate (Rs./Kg)</span>
                    <InfoTooltip
                      tone="dark"
                      meta={{
                        title: 'Cols 9–11 — Accepted Rate per Lot',
                        source: 'Formula',
                        description:
                          'Lowest positive benchmark rate for each FIFO lot pulled from the Rate Comparison Sheet (Annexure C4).',
                        formula: 'MIN(DGS&D, MPLUN, Firm Invoice) > 0',
                      }}
                    />
                  </div>
                </th>
                <th colSpan={3} className="px-2 py-1.5 border-r border-b border-slate-600/40 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <span>Gross Amount (Rs.)</span>
                    <InfoTooltip
                      tone="dark"
                      meta={{
                        title: 'Cols 12–14 — Gross Amount Before Deduction',
                        source: 'Formula',
                        description:
                          'Value of eligible chemical quantity billed at the accepted rate for each FIFO slab.',
                        formula: 'Alum: Col 6 × Col 9 | Lime: Col 7 × Col 10 | CL2: Col 8 × Col 11',
                      }}
                    />
                  </div>
                </th>
                <th colSpan={3} className="px-2 py-1.5 border-r border-b border-slate-600/40 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <span>Deduction (Rs.)</span>
                    <InfoTooltip
                      tone="dark"
                      meta={{
                        title: 'Cols 15–17 — Excess Raw Water Deduction',
                        source: 'Formula',
                        description:
                          'Proportional penalty deducted when intake EMF reading (Col 3) exceeds allowable OHT+losses water (Col 4).',
                        formula: '(Col 5 ÷ Col 3) × Gross Amount',
                        example: `Excess ratio: ${summary.emfIntakeKl > 0 ? ((summary.excessRawWaterKl / summary.emfIntakeKl) * 100).toFixed(2) : '0.00'}%`,
                      }}
                    />
                  </div>
                </th>
                <th colSpan={3} className="px-2 py-1.5 border-r border-b border-slate-600/40 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <span>Net Amount (Rs.)</span>
                    <InfoTooltip
                      tone="dark"
                      meta={{
                        title: 'Cols 18–20 — Net Payable per Chemical',
                        source: 'Formula',
                        description:
                          'Payable chemical amount after deducting excess raw water charges (before GST).',
                        formula: 'Alum: 12−15 | Lime: 13−16 | CL2: 14−17',
                      }}
                    />
                  </div>
                </th>
                <th colSpan={3} className="px-2 py-1.5 border-r border-b border-slate-600/40 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <span>Opening Balance (Kg)</span>
                    <InfoTooltip
                      tone="dark"
                      meta={{
                        title: 'Cols 21–23 — Opening Stock Balance',
                        source: 'Autofetch',
                        description:
                          'Opening chemical stock on the 1st day of the quarter carried forward from previous quarter closing stock. Fixes broken #REF! links present in the legacy Excel template.',
                      }}
                    />
                  </div>
                </th>
                <th rowSpan={2} className="px-2.5 py-2 min-w-[132px]">
                  <div className="flex items-center gap-1">
                    <span>Remarks / Lot</span>
                    <InfoTooltip
                      tone="dark"
                      meta={{
                        title: 'Col 24 — Remarks & Rate Source',
                        source: 'Autofetch',
                        description:
                          'Identifies which stock batch (Opening Stock or invoice) and benchmark source (DGS&D, MPLUN, or Firm Invoice) priced each FIFO slab row.',
                      }}
                    />
                  </div>
                </th>
              </tr>

              {/* Sub-header Row */}
              <tr className="bg-slate-800 text-slate-100 text-right">
                {Array.from({ length: 7 }).map((_, g) => (
                  <FragmentHeaders key={g} />
                ))}
              </tr>

              {/* Column Number Row (1..24 style from official sheet) */}
              <tr className="bg-slate-100 text-slate-500 font-mono text-[10px] border-b border-slate-300 text-center">
                <td className="py-1 border-r border-slate-200">1</td>
                <td className="py-1 border-r border-slate-200">2</td>
                <td className="py-1 border-r border-slate-200">3</td>
                <td className="py-1 border-r border-slate-200">4</td>
                <td className="py-1 border-r border-slate-200">5</td>
                <td className="py-1 border-r border-slate-200">6</td>
                <td className="py-1 border-r border-slate-200">7</td>
                <td className="py-1 border-r border-slate-200">8</td>
                <td className="py-1 border-r border-slate-200" colSpan={3}>
                  FIFO Split
                </td>
                <td className="py-1 border-r border-slate-200">9</td>
                <td className="py-1 border-r border-slate-200">10</td>
                <td className="py-1 border-r border-slate-200">11</td>
                <td className="py-1 border-r border-slate-200">12</td>
                <td className="py-1 border-r border-slate-200">13</td>
                <td className="py-1 border-r border-slate-200">14</td>
                <td className="py-1 border-r border-slate-200">15</td>
                <td className="py-1 border-r border-slate-200">16</td>
                <td className="py-1 border-r border-slate-200">17</td>
                <td className="py-1 border-r border-slate-200">18</td>
                <td className="py-1 border-r border-slate-200">19</td>
                <td className="py-1 border-r border-slate-200">20</td>
                <td className="py-1 border-r border-slate-200">21</td>
                <td className="py-1 border-r border-slate-200">22</td>
                <td className="py-1 border-r border-slate-200">23</td>
                <td className="py-1">24</td>
              </tr>

              {/* Optional Field Specs Row */}
              {showSpecs && (
                <tr className="bg-amber-50/60 text-[10px] font-mono text-slate-600 border-b border-amber-200 text-center">
                  <td className="py-1 border-r border-amber-200">#</td>
                  <td className="py-1 border-r border-amber-200">Master</td>
                  <td className="py-1 border-r border-amber-200 text-sky-700">EMF Auto</td>
                  <td className="py-1 border-r border-amber-200 text-sky-700">ΣOHT/0.85</td>
                  <td className="py-1 border-r border-amber-200 text-indigo-700">max(0,3-4)</td>
                  <td className="py-1 border-r border-amber-200 text-sky-700" colSpan={3}>
                    From C1/C3/C2
                  </td>
                  <td className="py-1 border-r border-amber-200 text-indigo-700" colSpan={3}>
                    FIFO Lots
                  </td>
                  <td className="py-1 border-r border-amber-200 text-indigo-700" colSpan={3}>
                    Min(C4)
                  </td>
                  <td className="py-1 border-r border-amber-200 text-indigo-700" colSpan={3}>
                    Qty × Rate
                  </td>
                  <td className="py-1 border-r border-amber-200 text-indigo-700" colSpan={3}>
                    (C5/C3)×Gross
                  </td>
                  <td className="py-1 border-r border-amber-200 text-indigo-700" colSpan={3}>
                    Gross − Ded
                  </td>
                  <td className="py-1 border-r border-amber-200 text-sky-700" colSpan={3}>
                    Prev Qtr Cls
                  </td>
                  <td className="py-1">Auto/Note</td>
                </tr>
              )}
            </thead>

            <tbody className="font-mono tabular-nums text-slate-800 divide-y divide-slate-200">
              {slabIndices.map((idx) => {
                const aSlab = summary.alum.slabs[idx];
                const lSlab = summary.lime.slabs[idx];
                const cSlab = summary.chlorine.slabs[idx];
                const isFirst = idx === 0;
                return (
                  <tr key={idx} className="hover:bg-slate-50/90">
                    {isFirst && (
                      <>
                        <td
                          rowSpan={maxSlabs}
                          className="px-2 py-3 border-r border-slate-200 text-center align-middle font-semibold text-slate-900"
                        >
                          1
                        </td>
                        <td
                          rowSpan={maxSlabs}
                          className="px-2.5 py-3 border-r border-slate-200 align-middle font-sans text-slate-700"
                        >
                          {state.metadata.periodFrom}
                          <div className="text-[10px] text-slate-400 my-0.5">to</div>
                          {state.metadata.periodTo}
                        </td>
                        <td
                          rowSpan={maxSlabs}
                          className="px-2.5 py-3 border-r border-slate-200 text-right align-middle font-medium text-sky-900 bg-sky-50/35"
                        >
                          {formatNumber(summary.emfIntakeKl)}
                        </td>
                        <td
                          rowSpan={maxSlabs}
                          className="px-2.5 py-3 border-r border-slate-200 text-right align-middle font-medium text-sky-900 bg-sky-50/35"
                        >
                          {formatNumber(summary.ohtSuppliedWithLossesKl)}
                        </td>
                        <td
                          rowSpan={maxSlabs}
                          className="px-2.5 py-3 border-r border-slate-200 text-right align-middle font-semibold text-amber-800 bg-amber-50/35"
                        >
                          {formatNumber(summary.excessRawWaterKl)}
                        </td>
                        <td
                          rowSpan={maxSlabs}
                          className="px-2 py-3 border-r border-slate-200 text-right align-middle font-medium bg-[#EFF4FA]/70"
                        >
                          {formatNumber(summary.alum.actualConsumptionKg)}
                        </td>
                        <td
                          rowSpan={maxSlabs}
                          className="px-2 py-3 border-r border-slate-200 text-right align-middle font-medium"
                        >
                          {formatNumber(summary.lime.actualConsumptionKg)}
                        </td>
                        <td
                          rowSpan={maxSlabs}
                          className="px-2 py-3 border-r border-slate-200 text-right align-middle font-medium"
                        >
                          {formatNumber(summary.chlorine.actualConsumptionKg)}
                        </td>
                      </>
                    )}

                    {/* Eligible Qty FIFO Slabs */}
                    <td className="px-2 py-2 border-r border-slate-200 text-right bg-[#EFF4FA]/40">
                      {aSlab && aSlab.eligibleQtyKg > 0 ? formatNumber(aSlab.eligibleQtyKg) : '—'}
                    </td>
                    <td className="px-2 py-2 border-r border-slate-200 text-right">
                      {lSlab && lSlab.eligibleQtyKg > 0 ? formatNumber(lSlab.eligibleQtyKg) : '—'}
                    </td>
                    <td className="px-2 py-2 border-r border-slate-200 text-right">
                      {cSlab && cSlab.eligibleQtyKg > 0 ? formatNumber(cSlab.eligibleQtyKg) : '—'}
                    </td>

                    {/* Accepted Rates */}
                    <td className="px-2 py-2 border-r border-slate-200 text-right bg-[#EFF4FA]/40">
                      {aSlab && aSlab.eligibleQtyKg > 0 ? aSlab.rate.toFixed(2) : '—'}
                    </td>
                    <td className="px-2 py-2 border-r border-slate-200 text-right">
                      {lSlab && lSlab.eligibleQtyKg > 0 ? lSlab.rate.toFixed(2) : '—'}
                    </td>
                    <td className="px-2 py-2 border-r border-slate-200 text-right">
                      {cSlab && cSlab.eligibleQtyKg > 0 ? cSlab.rate.toFixed(2) : '—'}
                    </td>

                    {/* Gross Amount */}
                    <td className="px-2 py-2 border-r border-slate-200 text-right">
                      {aSlab && aSlab.eligibleQtyKg > 0 ? formatNumber(aSlab.grossAmount) : '—'}
                    </td>
                    <td className="px-2 py-2 border-r border-slate-200 text-right">
                      {lSlab && lSlab.eligibleQtyKg > 0 ? formatNumber(lSlab.grossAmount) : '—'}
                    </td>
                    <td className="px-2 py-2 border-r border-slate-200 text-right">
                      {cSlab && cSlab.eligibleQtyKg > 0 ? formatNumber(cSlab.grossAmount) : '—'}
                    </td>

                    {/* Deduction Amount */}
                    <td className="px-2 py-2 border-r border-slate-200 text-right text-amber-800">
                      {aSlab && aSlab.eligibleQtyKg > 0 ? formatNumber(aSlab.deductionAmount) : '—'}
                    </td>
                    <td className="px-2 py-2 border-r border-slate-200 text-right text-amber-800">
                      {lSlab && lSlab.eligibleQtyKg > 0 ? formatNumber(lSlab.deductionAmount) : '—'}
                    </td>
                    <td className="px-2 py-2 border-r border-slate-200 text-right text-amber-800">
                      {cSlab && cSlab.eligibleQtyKg > 0 ? formatNumber(cSlab.deductionAmount) : '—'}
                    </td>

                    {/* Net Amount */}
                    <td className="px-2 py-2 border-r border-slate-200 text-right font-semibold text-slate-900">
                      {aSlab && aSlab.eligibleQtyKg > 0 ? formatNumber(aSlab.netAmount) : '—'}
                    </td>
                    <td className="px-2 py-2 border-r border-slate-200 text-right font-semibold text-slate-900">
                      {lSlab && lSlab.eligibleQtyKg > 0 ? formatNumber(lSlab.netAmount) : '—'}
                    </td>
                    <td className="px-2 py-2 border-r border-slate-200 text-right font-semibold text-slate-900">
                      {cSlab && cSlab.eligibleQtyKg > 0 ? formatNumber(cSlab.netAmount) : '—'}
                    </td>

                    {/* Opening Balance Stock (fixed #REF! from original Excel!) */}
                    {isFirst && (
                      <>
                        <td
                          rowSpan={maxSlabs}
                          className="px-2 py-3 border-r border-slate-200 text-right align-middle text-slate-700"
                        >
                          {formatNumber(summary.alum.openingStockKg, 0)}
                        </td>
                        <td
                          rowSpan={maxSlabs}
                          className="px-2 py-3 border-r border-slate-200 text-right align-middle text-slate-700"
                        >
                          {formatNumber(summary.lime.openingStockKg, 0)}
                        </td>
                        <td
                          rowSpan={maxSlabs}
                          className="px-2 py-3 border-r border-slate-200 text-right align-middle text-slate-700"
                        >
                          {formatNumber(summary.chlorine.openingStockKg, 0)}
                        </td>
                      </>
                    )}

                    {/* Remarks / Slab Source */}
                    <td className="px-2 py-2 font-sans text-[10px] text-slate-500">
                      {aSlab ? `${aSlab.lotLabel} · ${aSlab.rateSource}` : ''}
                    </td>
                  </tr>
                );
              })}

              {/* Total Row */}
              <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300">
                <td colSpan={2} className="px-2.5 py-2.5 border-r border-slate-200 font-sans">
                  Total
                </td>
                <td className="px-2.5 py-2.5 border-r border-slate-200 text-right">
                  {formatNumber(summary.emfIntakeKl)}
                </td>
                <td className="px-2.5 py-2.5 border-r border-slate-200 text-right">
                  {formatNumber(summary.ohtSuppliedWithLossesKl)}
                </td>
                <td className="px-2.5 py-2.5 border-r border-slate-200 text-right text-amber-800">
                  {formatNumber(summary.excessRawWaterKl)}
                </td>
                <td className="px-2 py-2.5 border-r border-slate-200 text-right">
                  {formatNumber(summary.alum.actualConsumptionKg)}
                </td>
                <td className="px-2 py-2.5 border-r border-slate-200 text-right">
                  {formatNumber(summary.lime.actualConsumptionKg)}
                </td>
                <td className="px-2 py-2.5 border-r border-slate-200 text-right">
                  {formatNumber(summary.chlorine.actualConsumptionKg)}
                </td>
                <td className="px-2 py-2.5 border-r border-slate-200 text-right" colSpan={3}>
                  FIFO matched
                </td>
                <td className="px-2 py-2.5 border-r border-slate-200 text-right" colSpan={3}>
                  —
                </td>
                <td className="px-2 py-2.5 border-r border-slate-200 text-right">
                  {formatNumber(summary.alum.grossAmount)}
                </td>
                <td className="px-2 py-2.5 border-r border-slate-200 text-right">
                  {formatNumber(summary.lime.grossAmount)}
                </td>
                <td className="px-2 py-2.5 border-r border-slate-200 text-right">
                  {formatNumber(summary.chlorine.grossAmount)}
                </td>
                <td className="px-2 py-2.5 border-r border-slate-200 text-right text-amber-800">
                  {formatNumber(summary.alum.deductionAmount)}
                </td>
                <td className="px-2 py-2.5 border-r border-slate-200 text-right text-amber-800">
                  {formatNumber(summary.lime.deductionAmount)}
                </td>
                <td className="px-2 py-2.5 border-r border-slate-200 text-right text-amber-800">
                  {formatNumber(summary.chlorine.deductionAmount)}
                </td>
                <td className="px-2 py-2.5 border-r border-slate-200 text-right text-[#1E3A5F]">
                  {formatNumber(summary.alum.netAmount)}
                </td>
                <td className="px-2 py-2.5 border-r border-slate-200 text-right text-[#1E3A5F]">
                  {formatNumber(summary.lime.netAmount)}
                </td>
                <td className="px-2 py-2.5 border-r border-slate-200 text-right text-[#1E3A5F]">
                  {formatNumber(summary.chlorine.netAmount)}
                </td>
                <td className="px-2 py-2.5 border-r border-slate-200 text-right" colSpan={3}>
                  Cls: {formatNumber(summary.alum.closingStockKg, 0)} /{' '}
                  {formatNumber(summary.lime.closingStockKg, 0)} /{' '}
                  {formatNumber(summary.chlorine.closingStockKg, 0)}
                </td>
                <td className="px-2 py-2.5 font-sans text-[10px] font-medium text-slate-500">
                  Closing stock (Kg)
                </td>
              </tr>

              {/* Weighted Average Row */}
              <tr className="bg-amber-50/50 text-slate-900">
                <td colSpan={11} className="px-2.5 py-2 border-r border-slate-200 font-sans font-semibold text-right">
                  Weighted average accepted rate (Rs./Kg)
                </td>
                <td className="px-2 py-2 border-r border-slate-200 text-right font-bold">
                  {summary.alum.weightedAvgRate.toFixed(2)}
                </td>
                <td className="px-2 py-2 border-r border-slate-200 text-right font-bold">
                  {summary.lime.weightedAvgRate.toFixed(2)}
                </td>
                <td className="px-2 py-2 border-r border-slate-200 text-right font-bold">
                  {summary.chlorine.weightedAvgRate.toFixed(2)}
                </td>
                <td colSpan={3} className="px-2 py-2 border-r border-slate-200 text-right font-bold">
                  {formatINR(summary.totalGrossAmount)}
                </td>
                <td colSpan={3} className="px-2 py-2 border-r border-slate-200 text-right font-bold text-amber-800">
                  {formatINR(summary.totalDeductionAmount)}
                </td>
                <td colSpan={3} className="px-2 py-2 border-r border-slate-200 text-right font-bold text-[#1E3A5F]">
                  {formatINR(summary.netExclGst)}
                </td>
                <td colSpan={4} className="px-2 py-2 font-sans text-[10px] text-slate-500">
                  Grand Total (excl. GST)
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Formula Legend & Final Payable GST Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-4 space-y-2.5 text-xs text-slate-600">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <Info className="w-4 h-4 text-slate-400" />
            <span>Formula &amp; Audit Notes</span>
          </div>
          <ul className="space-y-1.5 list-disc list-inside text-[11px] leading-relaxed">
            <li>
              <strong className="text-slate-800">Col 5 (Excess Raw Water):</strong>{' '}
              <code className="font-mono">max(0, Col 3 − Col 4)</code> where Col 4 = OHT &amp; bulk supplied ÷{' '}
              {state.metadata.allowableLossFactor} allowable loss factor.
            </li>
            <li>
              <strong className="text-slate-800">FIFO Consumption Split:</strong> Opening stock is
              consumed first at previous quarter&apos;s accepted rate, followed chronologically by each
              received invoice batch at <code className="font-mono">min(DGS&amp;D, MPLUN, Firm Invoice)</code>.
            </li>
            <li>
              <strong className="text-slate-800">Proportional Deduction (Col 15–17):</strong>{' '}
              <code className="font-mono">(Col 5 ÷ Col 3) × Gross Amount</code>.
            </li>
            <li>
              <strong className="text-slate-800">Opening Balance (Col 21–23):</strong> Fixed cleanly
              from Q4 closing stock (replacing broken <code className="font-mono">#REF!</code> links in
              the legacy spreadsheet).
            </li>
          </ul>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-900 flex items-center justify-between gap-2">
            <span>Final Payable Summary</span>
            <InfoTooltip
              meta={{
                title: 'Final Payable Calculation',
                source: 'Formula',
                description:
                  'Reconciles gross FIFO chemical charges, excess raw water deductions, net taxable total, and applicable GST.',
                formula: 'Net incl. GST = (Gross − Deduction) × (1 + GST%/100)',
              }}
            />
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            <div className="flex justify-between px-4 py-2.5">
              <span className="text-slate-600 flex items-center gap-1">
                Gross amount (Rs.)
                <InfoTooltip
                  meta={{
                    title: 'Total Gross Amount',
                    source: 'Formula',
                    description: 'Sum of Columns 12 + 13 + 14 across Alum, Lime, and Chlorine.',
                    formula: 'Gross = Alum Gross + Lime Gross + CL2 Gross',
                  }}
                />
              </span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {formatINR(summary.totalGrossAmount)}
              </span>
            </div>
            <div className="flex justify-between px-4 py-2.5">
              <span className="text-slate-600 flex items-center gap-1">
                Amount to be deducted (Rs.)
                <InfoTooltip
                  meta={{
                    title: 'Total Excess Raw Water Deduction',
                    source: 'Formula',
                    description: 'Sum of Columns 15 + 16 + 17 deducted proportionally when EMF intake exceeds allowable OHT + losses.',
                    formula: 'Deduction = (Col 5 ÷ Col 3) × Gross Amount',
                  }}
                />
              </span>
              <span className="font-mono tabular-nums font-medium text-amber-800">
                −{formatINR(summary.totalDeductionAmount)}
              </span>
            </div>
            <div className="flex justify-between px-4 py-2.5 bg-slate-50/50">
              <span className="font-medium text-slate-800 flex items-center gap-1">
                Net payable excluding GST (Rs.)
                <InfoTooltip
                  meta={{
                    title: 'Net Payable (Excl. GST)',
                    source: 'Formula',
                    description: 'Taxable reimbursement value equal to Sum of Columns 18 + 19 + 20.',
                    formula: 'Net excl. GST = Gross Amount − Deduction',
                  }}
                />
              </span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {formatINR(summary.netExclGst)}
              </span>
            </div>
            <div className="flex items-center justify-between px-4 py-2.5">
              <div className="flex items-center gap-2">
                <label htmlFor="billsheet-gst" className="text-slate-600 flex items-center gap-1">
                  Add GST (as applicable)
                  <InfoTooltip
                    meta={{
                      title: 'Goods & Services Tax (GST)',
                      source: 'Formula',
                      description: 'Applicable GST slab applied on the net payable amount excluding GST. Adjustable directly here.',
                      formula: 'GST = Net excl. GST × (GST% ÷ 100)',
                    }}
                  />
                </label>
                <select
                  id="billsheet-gst"
                  value={state.metadata.gstPercent}
                  onChange={(e) => onUpdateMetadata({ gstPercent: Number(e.target.value) })}
                  className="font-mono text-[11px] border border-slate-300 rounded px-1.5 py-0.5 bg-white text-slate-900 no-print"
                >
                  <option value={0}>0%</option>
                  <option value={5}>5%</option>
                  <option value={12}>12%</option>
                  <option value={18}>18%</option>
                </select>
              </div>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {formatINR(summary.gstAmount)}
              </span>
            </div>
            <div className="flex justify-between px-4 py-3 bg-[#EFF4FA]">
              <span className="text-sm font-bold text-[#1E3A5F] flex items-center gap-1.5">
                Net payable including GST
                <InfoTooltip
                  meta={{
                    title: 'Final Net Payable (Incl. GST)',
                    source: 'Formula',
                    description: 'Total quarterly chemical reimbursement amount claimable from Head Office.',
                    formula: 'Grand Total = Net excl. GST + GST Amount',
                  }}
                />
              </span>
              <span className="text-sm font-bold font-mono tabular-nums text-[#1E3A5F]">
                {formatINR(summary.netInclGst)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function FragmentHeaders() {
  return (
    <>
      <th className="px-2 py-1.5 border-r border-slate-700 font-medium">Alum</th>
      <th className="px-2 py-1.5 border-r border-slate-700 font-medium">Lime</th>
      <th className="px-2 py-1.5 border-r border-slate-700 font-medium">CL2</th>
    </>
  );
}
