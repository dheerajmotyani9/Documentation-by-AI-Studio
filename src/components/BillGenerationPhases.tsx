import { useState } from 'react';
import { FlaskConical, ArrowRight, FileSpreadsheet, ClipboardCheck } from 'lucide-react';
import type { ComputedBillSummary, BillMetadata } from '../types/billing';
import { formatINR, formatNumber } from '../utils/calculations';
import { InfoTooltip } from './InfoTooltip';

interface BillGenerationPhasesProps {
  metadata: BillMetadata;
  summary: ComputedBillSummary;
  language: 'en' | 'hi';
  onOpenChemModule: () => void;
}

export function BillGenerationPhases({
  metadata,
  summary,
  language,
  onOpenChemModule,
}: BillGenerationPhasesProps) {
  const [notice, setNotice] = useState<string | null>(null);

  const phases = [
    {
      id: 'ws',
      title: language === 'hi' ? 'वाटर सप्लाई बिल (WSDCP)' : 'Water Supply Bill',
      phaseCode: 'WSDCP',
      buttonLabel: language === 'hi' ? 'वाटर सप्लाई बिल बनाएं' : 'Generate Water Supply Bill',
      description: 'Execution / Capex phase running account billing for pipeline & WTP works.',
      formula: 'Based on approved BOQ measurement book items & milestone completion.',
    },
    {
      id: 'trp',
      title: language === 'hi' ? 'ट्रायल रन बिल (TRP)' : 'Trial Run Bill',
      phaseCode: 'TRP',
      buttonLabel: language === 'hi' ? 'ट्रायल रन बिल बनाएं' : 'Generate Trial Run Bill',
      description: 'Trial Run Phase reimbursement covering commissioning and stabilization tests.',
      formula: 'Payable upon satisfactory hydraulic testing & quality compliance.',
    },
    {
      id: 'om',
      title: language === 'hi' ? 'ओ एंड एम बिल (O&M)' : 'O&M Bill',
      phaseCode: 'O&M',
      buttonLabel: language === 'hi' ? 'ओ एंड एम बिल बनाएं' : 'Generate O&M Bill',
      description: 'Operation & Maintenance monthly bill covering pressure, complaints, power & UFW.',
      formula: 'Includes Payment Details, Residual Pressure, Complaints, Power & UFW sheets.',
    },
  ];

  const totalConsumptionKg =
    summary.alum.actualConsumptionKg +
    summary.lime.actualConsumptionKg +
    summary.chlorine.actualConsumptionKg;

  return (
    <div className="min-h-full">
      {/* Sub-header strip matching screenshot */}
      <div className="bg-gradient-to-b from-[#CCE8F9] to-[#E9F5FC] border-b border-[#B7D7EE] px-6 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-medium text-[#175185]">
            {language === 'hi' ? 'बिल जनरेशन' : 'Bill Generation'}
          </h1>
          <InfoTooltip
            meta={{
              title: 'Bill Generation Phases',
              source: 'Master',
              description:
                'Select the applicable billing phase under Aakalan. Chemical Module is placed below WSDCP, TRP, and O&M phases for quarterly chemical reimbursement.',
            }}
          />
        </div>
        <div className="hidden md:flex items-center gap-3 text-xs text-slate-700">
          <span>
            <strong className="font-semibold text-[#0F2C59]">PIU Name:</strong> {metadata.piuName}
          </span>
          <span className="text-slate-300">|</span>
          <span>
            <strong className="font-semibold text-[#0F2C59]">Scheme Name:</strong>{' '}
            {metadata.schemeName}
          </span>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {notice && (
          <div className="px-4 py-2.5 rounded-md bg-sky-50 border border-sky-200 text-xs text-sky-900 flex items-center justify-between gap-3">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs font-semibold text-[#1D6BC2] hover:underline whitespace-nowrap"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Row 1: Exact 3-column WSDCP, TRP, O&M phase cards matching screenshot 1 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {phases.map((p) => (
            <section
              key={p.id}
              className="rounded-md border border-[#C6DFF1] bg-[#E2EEF8] overflow-hidden flex flex-col shadow-xs"
            >
              <div className="bg-gradient-to-r from-[#4DA6E6] to-[#67BCEF] px-4 py-2.5 flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-medium text-white">{p.title}</h2>
                <InfoTooltip
                  tone="dark"
                  meta={{
                    title: `${p.title} (${p.phaseCode})`,
                    source: 'Master',
                    description: p.description,
                    formula: p.formula,
                  }}
                />
              </div>

              <div className="flex-1 min-h-[250px] flex flex-col items-center justify-center p-6 text-center gap-4">
                <button
                  type="button"
                  onClick={() =>
                    setNotice(
                      `${p.title} (${p.phaseCode}) is an existing portal phase. Click "Generate CHEM Bill" below to open the Chemical Module wireframe.`
                    )
                  }
                  className="px-5 py-2.5 rounded text-xs font-semibold text-white bg-[#2B6CB0] hover:bg-[#1E5693] shadow-xs transition-colors whitespace-nowrap"
                >
                  {p.buttonLabel}
                </button>
              </div>
            </section>
          ))}
        </div>

        {/* Row 2: NEW Chemical Module Card placed directly BELOW WSDCP, TRP & O&M phases */}
        <section className="rounded-md border border-[#96C5E8] bg-[#E2EEF8] overflow-hidden shadow-xs">
          <div className="bg-gradient-to-r from-[#1E63AE] to-[#3B95D8] px-5 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <FlaskConical className="w-5 h-5 text-white shrink-0" />
              <h2 className="text-[16px] font-semibold text-white">
                {language === 'hi'
                  ? 'केमिकल मॉड्यूल (CHEM Bill)'
                  : 'Chemical Module (CHEM Bill)'}
              </h2>
              <InfoTooltip
                tone="dark"
                meta={{
                  title: 'Chemical Module — CHEM Bill',
                  source: 'Formula',
                  description:
                    'Dedicated quarterly chemical reimbursement billing module covering Alum (C1), Chlorine Pre/Post (C2), Lime (C3), Received Chemical Sheet, Rate Comparison (DGS&D / MPLUN / Firm Invoice), and the 24-column Chemical Bill Sheet.',
                  formula:
                    'Net Payable = Σ(Eligible FIFO Qty × Min Rate) − Excess Raw Water Deduction + GST',
                  example: `Active Q1 FY ${metadata.financialYear}: ${formatINR(summary.netInclGst)} incl. GST`,
                }}
              />
            </div>

            <span className="text-xs text-sky-100 font-mono tabular-nums">
              FY {metadata.financialYear} · {metadata.durationLabel} · {metadata.billNo}
            </span>
          </div>

          <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center bg-[#EAF3FA]">
            {/* Description + Included Excel Sheets */}
            <div className="lg:col-span-5 space-y-3">
              <p className="text-xs text-slate-700 leading-relaxed">
                Dynamic editable wireframe for O&amp;M chemical reimbursement bills. All six Excel
                sheets are linked end-to-end with live FIFO slab pricing, excess raw water
                deduction, column formula tooltips, and multi-format exports.
              </p>

              <div className="text-[11px] text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#1E63AE] shrink-0" />
                <span>Alum Daily</span>
                <span aria-hidden="true">·</span>
                <span>CL2 Daily</span>
                <span aria-hidden="true">·</span>
                <span>Lime Daily</span>
                <span aria-hidden="true">·</span>
                <span>Received Sheet</span>
                <span aria-hidden="true">·</span>
                <span>Rate Comparison</span>
                <span aria-hidden="true">·</span>
                <span>Chemical Bill Sheet</span>
              </div>
            </div>

            {/* Live KPI Snapshot inside Phase Card */}
            <div className="lg:col-span-5 grid grid-cols-3 gap-2.5">
              <div className="bg-white border border-[#C6DFF1] rounded px-3 py-2.5 min-w-0">
                <div className="text-[10.5px] text-slate-500 whitespace-nowrap">Net Payable</div>
                <div className="text-[13px] font-bold font-mono tabular-nums text-[#0F2C59] mt-0.5 whitespace-nowrap">
                  {formatINR(summary.netInclGst)}
                </div>
              </div>
              <div className="bg-white border border-[#C6DFF1] rounded px-3 py-2.5 min-w-0">
                <div className="text-[10.5px] text-slate-500 whitespace-nowrap">Consumed</div>
                <div className="text-[13px] font-bold font-mono tabular-nums text-slate-900 mt-0.5 whitespace-nowrap">
                  {formatNumber(totalConsumptionKg, 0)} kg
                </div>
              </div>
              <div className="bg-white border border-[#C6DFF1] rounded px-3 py-2.5 min-w-0">
                <div className="text-[10.5px] text-slate-500 flex items-center gap-1 whitespace-nowrap">
                  <ClipboardCheck className="w-3 h-3 text-emerald-700 shrink-0" />
                  <span>HO Docs</span>
                </div>
                <div className="text-[13px] font-bold font-mono tabular-nums text-slate-900 mt-0.5 whitespace-nowrap">
                  {summary.compliance.hoVerified}/{summary.compliance.hoTotal}
                </div>
              </div>
            </div>

            {/* Primary CTA */}
            <div className="lg:col-span-2 flex lg:justify-end">
              <button
                type="button"
                onClick={onOpenChemModule}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded text-xs font-semibold text-white bg-[#2B6CB0] hover:bg-[#1E5693] shadow-xs transition-colors whitespace-nowrap w-full sm:w-auto"
              >
                <span>
                  {language === 'hi' ? 'CHEM बिल खोलें' : 'Generate CHEM Bill'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
