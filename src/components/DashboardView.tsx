import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Edit3,
  FileCheck2,
  AlertTriangle,
  X,
} from 'lucide-react';
import type {
  BillingState,
  BillingTab,
  BillMetadata,
  ChemicalType,
  ComputedBillSummary,
} from '../types/billing';
import { formatINR, formatNumber } from '../utils/calculations';
import { SpecTag } from './SpecTag';

interface DashboardViewProps {
  state: BillingState;
  summary: ComputedBillSummary;
  showSpecs: boolean;
  onNavigate: (tab: BillingTab, dailyChemical?: ChemicalType) => void;
  onUpdateMetadata: (patch: Partial<BillMetadata>) => void;
}

const CHEM_COLORS: Record<ChemicalType, string> = {
  alum: '#1E3A5F',
  lime: '#4F7CAC',
  chlorine: '#0F766E',
};

export function DashboardView({
  state,
  summary,
  showSpecs,
  onNavigate,
  onUpdateMetadata,
}: DashboardViewProps) {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);
  const [editingMeta, setEditingMeta] = useState(false);

  const totalConsumptionKg =
    summary.alum.actualConsumptionKg +
    summary.lime.actualConsumptionKg +
    summary.chlorine.actualConsumptionKg;

  const maxMonthlyKg = Math.max(
    1,
    ...summary.monthlySeries.flatMap((m) => [m.alumKg, m.limeKg, m.chlorineKg])
  );

  // Round chart ceiling cleanly
  const chartMax = Math.ceil(maxMonthlyKg / 1000) * 1000;

  const statusMeta =
    state.metadata.status === 'Submitted to HO' || state.metadata.status === 'Approved'
      ? { icon: CheckCircle2, color: 'text-emerald-700' }
      : { icon: Clock, color: 'text-amber-700' };
  const StatusIcon = statusMeta.icon;

  return (
    <div className="space-y-6">
      {/* Bill Header Context Strip */}
      <section className="bg-white border border-slate-200 rounded-lg px-5 py-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                Chemical Billing — {state.metadata.durationLabel} FY {state.metadata.financialYear}
              </h1>
              <SpecTag visible={showSpecs} kind="autofetch" label="Header Master" />
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span className="font-mono font-medium text-slate-700 tabular-nums">
                {state.metadata.billNo}
              </span>
              <span aria-hidden="true">·</span>
              <span>{state.metadata.piuName}</span>
              <span aria-hidden="true">·</span>
              <span>{state.metadata.schemeName}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {state.metadata.periodFrom} to {state.metadata.periodTo}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${statusMeta.color}`}
            >
              <StatusIcon className="w-4 h-4 shrink-0" />
              <span>{state.metadata.status}</span>
            </span>
            <button
              type="button"
              onClick={() => setEditingMeta(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Bill Info</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Net Payable (incl. GST)</span>
            <SpecTag visible={showSpecs} kind="formula" label="Sum+GST" />
          </div>
          <div className="text-2xl font-bold tracking-tight text-slate-900 mt-2 font-mono tabular-nums">
            {formatINR(summary.netInclGst)}
          </div>
          <div className="text-xs text-slate-500 mt-1.5 tabular-nums">
            Gross {formatINR(summary.totalGrossAmount)} · GST {state.metadata.gstPercent}%
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Excess Raw Water (Col 5)</span>
            <SpecTag visible={showSpecs} kind="formula" label="Max(0,C3-C4)" />
          </div>
          <div className="text-2xl font-bold tracking-tight text-slate-900 mt-2 font-mono tabular-nums">
            {formatNumber(summary.excessRawWaterKl)} KL
          </div>
          <div className="text-xs text-slate-500 mt-1.5 tabular-nums">
            Deduction {formatINR(summary.totalDeductionAmount)} (
            {(summary.excessRatio * 100).toFixed(2)}%)
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Total Chemical Consumed</span>
            <SpecTag visible={showSpecs} kind="formula" label="C1+C2+C3" />
          </div>
          <div className="text-2xl font-bold tracking-tight text-slate-900 mt-2 font-mono tabular-nums">
            {formatNumber(totalConsumptionKg)} kg
          </div>
          <div className="text-xs text-slate-500 mt-1.5 tabular-nums">
            Alum {formatNumber(summary.alum.actualConsumptionKg, 0)} · Lime{' '}
            {formatNumber(summary.lime.actualConsumptionKg, 0)} · CL2{' '}
            {formatNumber(summary.chlorine.actualConsumptionKg, 0)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">HO Pack &amp; Sign-Off</span>
            <SpecTag visible={showSpecs} kind="upload" label="HO / SQC / PIU" />
          </div>
          <div className="text-2xl font-bold tracking-tight text-slate-900 mt-2 font-mono tabular-nums">
            {summary.compliance.hoVerified}/{summary.compliance.hoTotal} Docs
          </div>
          <div className="text-xs text-slate-500 mt-1.5 tabular-nums">
            Sign-offs {summary.compliance.signOffsCompleted}/{summary.compliance.signOffsTotal} ·
            PIU {summary.compliance.piuVerified}/{summary.compliance.piuTotal}
          </div>
        </div>
      </section>

      {/* Primary Charts Row */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left: Monthly Consumption Trend Chart */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Quarterly Chemical Consumption Trend
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Calculated from daily EMF raw water drawn × dosing PPM / 1,000
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              {([
                { key: 'alum' as ChemicalType, label: 'Alum' },
                { key: 'lime' as ChemicalType, label: 'Lime' },
                { key: 'chlorine' as ChemicalType, label: 'Chlorine' },
              ]).map((c) => (
                <span key={c.key} className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: CHEM_COLORS[c.key] }}
                  />
                  <span>{c.label}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Hand-crafted crisp SVG grouped bar chart */}
          <div className="flex-1 flex flex-col justify-end min-h-[240px]">
            <svg
              viewBox="0 0 600 230"
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label="Grouped bar chart showing monthly consumption of Alum, Lime, and Chlorine in kilograms across April, May, and June 2026"
            >
              {/* Horizontal grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = 188 - t * 160;
                const val = Math.round(chartMax * t);
                return (
                  <g key={t}>
                    <line
                      x1="56"
                      y1={y}
                      x2="584"
                      y2={y}
                      stroke={t === 0 ? '#CBD5E1' : '#E2E8F0'}
                      strokeWidth="1"
                      strokeDasharray={t === 0 ? undefined : '3 3'}
                    />
                    <text
                      x="48"
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 font-mono"
                      fontSize="10"
                    >
                      {val.toLocaleString('en-IN')}
                    </text>
                  </g>
                );
              })}

              {/* Grouped Bars */}
              {summary.monthlySeries.map((m, groupIdx) => {
                const groupCenter = 148 + groupIdx * 176;
                const barWidth = 34;
                const gap = 8;
                const startX = groupCenter - (barWidth * 3 + gap * 2) / 2;
                const series = [
                  { key: 'alum' as ChemicalType, label: 'Alum', value: m.alumKg },
                  { key: 'lime' as ChemicalType, label: 'Lime', value: m.limeKg },
                  { key: 'chlorine' as ChemicalType, label: 'Chlorine', value: m.chlorineKg },
                ];
                const isHovered = hoveredMonth === m.month;

                return (
                  <g
                    key={m.month}
                    onMouseEnter={() => setHoveredMonth(m.month)}
                    onMouseLeave={() => setHoveredMonth(null)}
                    className="cursor-default"
                  >
                    <rect
                      x={startX - 10}
                      y="18"
                      width={barWidth * 3 + gap * 2 + 20}
                      height="170"
                      fill={isHovered ? '#F8FAFC' : 'transparent'}
                      rx="4"
                    />
                    {series.map((s, idx) => {
                      const height = Math.max(2, (s.value / chartMax) * 160);
                      const x = startX + idx * (barWidth + gap);
                      const y = 188 - height;
                      return (
                        <g key={s.key}>
                          <rect
                            x={x}
                            y={y}
                            width={barWidth}
                            height={height}
                            rx="2"
                            fill={CHEM_COLORS[s.key]}
                            opacity={hoveredMonth && !isHovered ? 0.5 : 1}
                          />
                          <text
                            x={x + barWidth / 2}
                            y={y - 6}
                            textAnchor="middle"
                            className="fill-slate-600 font-mono"
                            fontSize="9.5"
                          >
                            {Math.round(s.value).toLocaleString('en-IN')}
                          </text>
                        </g>
                      );
                    })}
                    <text
                      x={groupCenter}
                      y="210"
                      textAnchor="middle"
                      className="fill-slate-700 font-medium"
                      fontSize="11.5"
                    >
                      {m.label}
                    </text>
                    <text
                      x={groupCenter}
                      y="224"
                      textAnchor="middle"
                      className="fill-slate-400 font-mono"
                      fontSize="9.5"
                    >
                      {formatNumber(m.rawWaterKl / 1000, 1)}k KL drawn
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right: Cost & Deduction Breakdown */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Billing Breakdown by Chemical
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                FIFO slab valuation after excess raw water deduction
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('bill-sheet')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A5F] hover:underline whitespace-nowrap"
            >
              <span>Bill Sheet</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-4 flex-1">
            {[summary.alum, summary.lime, summary.chlorine].map((b) => {
              const maxGross = Math.max(
                1,
                summary.alum.grossAmount,
                summary.lime.grossAmount,
                summary.chlorine.grossAmount
              );
              const pct = Math.min(100, (b.grossAmount / maxGross) * 100);
              return (
                <div key={b.chemical} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-semibold text-slate-900">{b.label}</span>
                      <span className="text-xs text-slate-500 font-mono tabular-nums">
                        {formatNumber(b.actualConsumptionKg)} kg · ₹{b.weightedAvgRate.toFixed(2)}/kg avg
                      </span>
                    </div>
                    <span className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                      {formatINR(b.netAmount)}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-sm overflow-hidden">
                    <div
                      className="h-full rounded-sm transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: CHEM_COLORS[b.chemical],
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                    <span>Gross: {formatINR(b.grossAmount)}</span>
                    <span>Deducted: −{formatINR(b.deductionAmount)}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary Total Box */}
          <div className="mt-5 pt-4 border-t border-slate-200 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600 tabular-nums">
              <span>Net Payable (excl. GST)</span>
              <span className="font-mono font-medium">{formatINR(summary.netExclGst)}</span>
            </div>
            <div className="flex justify-between text-slate-600 tabular-nums">
              <span>GST ({state.metadata.gstPercent}%)</span>
              <span className="font-mono font-medium">{formatINR(summary.gstAmount)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-slate-900 pt-1.5 border-t border-slate-100 tabular-nums">
              <span>Grand Total Payable</span>
              <span className="font-mono text-[#1E3A5F]">{formatINR(summary.netInclGst)}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Water Balance & Stock Health */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Water Balance Simulator */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Intake-to-OHT Water Balance
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Controls excess raw water deduction (Col 5 = Max(0, Col 3 − Col 4))
              </p>
            </div>
            <SpecTag visible={showSpecs} kind="autofetch" label="EMF / OHT" />
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-slate-600">Col 3 · Intake EMF Reading (KL)</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatNumber(summary.emfIntakeKl)}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <div>
                <div className="text-slate-600">OHT + Bulk Water Supplied (KL)</div>
                <div className="text-[11px] text-slate-400">Divided by {state.metadata.allowableLossFactor} loss factor</div>
              </div>
              <input
                type="number"
                aria-label="OHT and bulk water supplied in KL"
                value={state.metadata.ohtSuppliedRawKl}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  onUpdateMetadata({
                    useManualOhtOverride: false,
                    ohtSuppliedRawKl: Number.isFinite(val) ? val : 0,
                  });
                }}
                className="w-32 text-right font-mono font-medium text-slate-900 bg-slate-50 border border-slate-300 rounded-md px-2.5 py-1.5"
              />
            </div>
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-slate-600">Col 4 · Eligible Water incl. Losses (KL)</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatNumber(summary.ohtSuppliedWithLossesKl)}
              </span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="font-semibold text-slate-900">Col 5 · Excess Raw Water (KL)</span>
              <span
                className={`font-mono font-bold tabular-nums inline-flex items-center gap-1 ${
                  summary.excessRawWaterKl > 0 ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {summary.excessRawWaterKl > 0 && <AlertTriangle className="w-3.5 h-3.5" />}
                {formatNumber(summary.excessRawWaterKl)} KL
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-200">
            <label htmlFor="dash-gst-select" className="text-xs font-medium text-slate-600">
              Applicable GST Rate
            </label>
            <select
              id="dash-gst-select"
              value={state.metadata.gstPercent}
              onChange={(e) => onUpdateMetadata({ gstPercent: Number(e.target.value) })}
              className="text-xs font-mono font-medium text-slate-900 bg-white border border-slate-300 rounded-md px-2.5 py-1.5"
            >
              <option value={0}>0% (Exempt)</option>
              <option value={5}>5% GST</option>
              <option value={12}>12% GST</option>
              <option value={18}>18% GST</option>
            </select>
          </div>
        </div>

        {/* Closing Stock & Weighted Average Table */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Stock Ledger Summary (Q1 FY {state.metadata.financialYear})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Opening balance, quarterly receipts, consumption &amp; weighted average accepted rate
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('received')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A5F] hover:underline whitespace-nowrap"
            >
              <span>Receipts</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto table-scroll flex-1">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold text-[11px]">
                  <th className="py-2 pr-2 whitespace-nowrap">Chemical</th>
                  <th className="py-2 px-2 text-right whitespace-nowrap">Opening</th>
                  <th className="py-2 px-2 text-right whitespace-nowrap">Received</th>
                  <th className="py-2 px-2 text-right whitespace-nowrap">Consumed</th>
                  <th className="py-2 px-2 text-right whitespace-nowrap">Closing</th>
                  <th className="py-2 px-2 text-right whitespace-nowrap">Wtd Rate</th>
                  <th className="py-2 pl-2 text-right whitespace-nowrap">Log</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[summary.alum, summary.lime, summary.chlorine].map((b) => (
                  <tr key={b.chemical} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 pr-2 font-semibold text-slate-900 whitespace-nowrap">{b.label}</td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {formatNumber(b.openingStockKg, 0)}
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {formatNumber(b.receivedStockKg, 0)}
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-900 font-medium whitespace-nowrap">
                      {formatNumber(b.actualConsumptionKg, 2)}
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                      {formatNumber(b.closingStockKg, 2)}
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      ₹{b.weightedAvgRate.toFixed(2)}
                    </td>
                    <td className="py-3 pl-2 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onNavigate('daily-logs', b.chemical)}
                        className="text-xs font-medium text-[#1E3A5F] hover:underline whitespace-nowrap"
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <FileCheck2 className="w-4 h-4 text-slate-400 shrink-0" />
              <span>
                HO Submission Checklist: <strong className="text-slate-900">{summary.compliance.hoVerified}/{summary.compliance.hoTotal}</strong> verified
                <span className="mx-1.5 text-slate-300">·</span>
                Mandatory 3-party sign-offs: <strong className="text-slate-900">{summary.compliance.signOffsCompleted}/{summary.compliance.signOffsTotal}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('checklists')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1E3A5F] hover:bg-[#172E4D] rounded-md transition-colors whitespace-nowrap"
            >
              <span>Review &amp; Submit</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Edit Bill Info Modal */}
      {editingMeta && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-meta-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingMeta(false);
          }}
        >
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50">
              <h2 id="edit-meta-title" className="text-sm font-semibold text-slate-900">
                Edit Chemical RA Bill Details
              </h2>
              <button
                type="button"
                onClick={() => setEditingMeta(false)}
                aria-label="Close bill info dialog"
                className="p-1 rounded text-slate-500 hover:bg-slate-200/70"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Chemical RA Bill No.</label>
                <input
                  type="text"
                  value={state.metadata.billNo}
                  onChange={(e) => onUpdateMetadata({ billNo: e.target.value })}
                  className="w-full font-mono border border-slate-300 rounded-md px-3 py-2 text-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">PIU Name</label>
                  <input
                    type="text"
                    value={state.metadata.piuName}
                    onChange={(e) => onUpdateMetadata({ piuName: e.target.value })}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">O&amp;M Firm Name</label>
                  <input
                    type="text"
                    value={state.metadata.firmName}
                    onChange={(e) => onUpdateMetadata({ firmName: e.target.value })}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Scheme Name</label>
                <input
                  type="text"
                  value={state.metadata.schemeName}
                  onChange={(e) => onUpdateMetadata({ schemeName: e.target.value })}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Financial Year</label>
                  <input
                    type="text"
                    value={state.metadata.financialYear}
                    onChange={(e) => onUpdateMetadata({ financialYear: e.target.value })}
                    className="w-full font-mono border border-slate-300 rounded-md px-3 py-2 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Quarter / Duration</label>
                  <select
                    value={state.metadata.durationLabel}
                    onChange={(e) => onUpdateMetadata({ durationLabel: e.target.value })}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900 bg-white"
                  >
                    <option value="Q1">Q1 (Apr–Jun)</option>
                    <option value="Q2">Q2 (Jul–Sep)</option>
                    <option value="Q3">Q3 (Oct–Dec)</option>
                    <option value="Q4">Q4 (Jan–Mar)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Loss Factor</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.5"
                    max="1"
                    value={state.metadata.allowableLossFactor}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      if (Number.isFinite(val) && val > 0 && val <= 1) {
                        onUpdateMetadata({ allowableLossFactor: val });
                      }
                    }}
                    className="w-full font-mono border border-slate-300 rounded-md px-3 py-2 text-slate-900"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end px-5 py-3 border-t border-slate-200 bg-slate-50">
              <button
                type="button"
                onClick={() => setEditingMeta(false)}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-[#1E3A5F] hover:bg-[#172E4D] rounded-md"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
