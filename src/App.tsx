import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Download,
  Eye,
  EyeOff,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { JalRekhaShell, type PortalView } from './components/JalRekhaShell';
import { BillGenerationPhases } from './components/BillGenerationPhases';
import { DashboardView } from './components/DashboardView';
import { BillSheetView } from './components/BillSheetView';
import { DailyLogsView } from './components/DailyLogsView';
import { ReceivedChemicalsView } from './components/ReceivedChemicalsView';
import { RateComparisonView } from './components/RateComparisonView';
import { ChecklistsView } from './components/ChecklistsView';
import { ExportModal } from './components/ExportModal';
import { InfoTooltip, type TooltipMeta } from './components/InfoTooltip';
import {
  clearBillingState,
  createSeedBillingState,
  loadBillingState,
  saveBillingState,
} from './data/seedData';
import { computeBillSummary, formatINR } from './utils/calculations';
import type {
  BillingState,
  BillingTab,
  BillMetadata,
  ChecklistItem,
  ChemicalType,
  DailyChemicalEntry,
  DailyChlorineEntry,
  OpeningStock,
  ReceivedChemicalEntry,
  SignOffParty,
} from './types/billing';

type ChemSheetTab =
  | 'alum'
  | 'cl2'
  | 'lime'
  | 'received'
  | 'rates'
  | 'bill-sheet'
  | 'checklists';

const SHEET_TABS: Array<{ id: ChemSheetTab; label: string; tip: TooltipMeta }> = [
  {
    id: 'alum',
    label: 'Alum Daily Consumption report',
    tip: {
      title: 'Alum Daily Consumption Report (Annexure C1)',
      source: 'Autofetch',
      description:
        'Daily raw water drawn (KL), Alum dosing (PPM), jar test PDF uploads, auto-computed daily consumption, stock added, and running balance.',
      formula: 'Consumed (Kg) = Raw Water (KL) × Alum PPM ÷ 1000',
    },
  },
  {
    id: 'cl2',
    label: 'CL2 Daily Consumption report',
    tip: {
      title: 'CL2 Daily Consumption Report (Annexure C2)',
      source: 'Autofetch',
      description:
        'Pre-chlorination (raw water) and post-chlorination (clear water) daily logs with combined consumption and running stock balance.',
      formula: 'Total CL2 = (Raw KL × Pre PPM ÷ 1000) + (Clear KL × Post PPM ÷ 1000)',
    },
  },
  {
    id: 'lime',
    label: 'Lime Daily Consumption report',
    tip: {
      title: 'Lime Daily Consumption Report (Annexure C3)',
      source: 'Autofetch',
      description:
        'Daily raw water drawn (KL), Lime dosing (PPM), jar test PDF uploads, consumed Kg, stock added, and running balance.',
      formula: 'Consumed (Kg) = Raw Water (KL) × Lime PPM ÷ 1000',
    },
  },
  {
    id: 'received',
    label: 'Received chemical sheet',
    tip: {
      title: 'Received Chemical Sheet (Annexure C4 Ledger)',
      source: 'Manual',
      description:
        'Purchase invoice register for Alum, Chlorine, and Lime with supplier details, receiving date, Qty (Kg), invoice rate, taxable value, and Tax Invoice PDF attachments.',
      formula: 'Value (Rs.) = Qty (Kg) × Invoice Rate (Rs./Kg)',
    },
  },
  {
    id: 'rates',
    label: 'Rate comparison sheet',
    tip: {
      title: 'Rate Comparison Sheet (Annexure C4)',
      source: 'Formula',
      description:
        'Compares DGS&D, MPLUN, and Firm Invoice rates per stock lot and selects the lowest positive rate for FIFO billing.',
      formula: 'Accepted Rate = MIN(DGS&D, MPLUN, Firm Invoice > 0)',
    },
  },
  {
    id: 'bill-sheet',
    label: 'Chemical bill sheet',
    tip: {
      title: 'Chemical Consumption Bill Sheet (24-Column Master)',
      source: 'Formula',
      description:
        'Consolidated 24-column bill sheet calculating FIFO slab values, excess raw water deductions, net payable, GST, and opening/closing stock balances.',
      formula: 'Net Payable = (Gross − Deduction) × (1 + GST%/100)',
    },
  },
  {
    id: 'checklists',
    label: 'Checklists & Sign-Off',
    tip: {
      title: 'HO/PIU Document Checklists & 3-Party Sign-Off',
      source: 'Master',
      description:
        '6 mandatory HO submission documents, 13 PIU retention records, and mandatory Firm / SQC / PIU signatures before submitting the bill.',
    },
  },
];

const DURATION_OPTIONS = [
  { value: 'Q1', label: 'Q1 (Apr – Jun)', from: '01-04', to: '30-06' },
  { value: 'Q2', label: 'Q2 (Jul – Sep)', from: '01-07', to: '30-09' },
  { value: 'Q3', label: 'Q3 (Oct – Dec)', from: '01-10', to: '31-12' },
  { value: 'Q4', label: 'Q4 (Jan – Mar)', from: '01-01', to: '31-03' },
];

const FY_OPTIONS = ['2025-26', '2026-27', '2027-28'];

export default function App() {
  const [state, setState] = useState<BillingState>(() => loadBillingState());
  const [portalView, setPortalView] = useState<PortalView>('phases');
  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const [chemTab, setChemTab] = useState<ChemSheetTab>('alum');
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [showSpecs, setShowSpecs] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  useEffect(() => {
    saveBillingState(state);
  }, [state]);

  const summary = useMemo(() => computeBillSummary(state), [state]);

  const handleNavigateFromDashboard = (tab: BillingTab, chem?: ChemicalType) => {
    if (tab === 'daily-logs') {
      if (chem === 'chlorine') setChemTab('cl2');
      else if (chem === 'lime') setChemTab('lime');
      else setChemTab('alum');
    } else if (tab === 'received') {
      setChemTab('received');
    } else if (tab === 'rate-comparison') {
      setChemTab('rates');
    } else if (tab === 'bill-sheet') {
      setChemTab('bill-sheet');
    } else if (tab === 'checklists') {
      setChemTab('checklists');
    } else if (tab === 'dashboard') {
      setDashboardOpen(true);
    }
  };

  const handleUpdateMetadata = (patch: Partial<BillMetadata>) => {
    setState((prev) => ({
      ...prev,
      metadata: { ...prev.metadata, ...patch },
    }));
  };

  const handleDurationChange = (newQ: string) => {
    const fyStart = parseInt(state.metadata.financialYear.split('-')[0] || '2026', 10);
    const opt = DURATION_OPTIONS.find((o) => o.value === newQ);
    const yr = newQ === 'Q4' ? fyStart + 1 : fyStart;
    const updatedBillNo = state.metadata.billNo.replace(/\/Q[1-4]\//, `/${newQ}/`);
    handleUpdateMetadata({
      durationLabel: newQ,
      periodFrom: opt ? `${opt.from}-${yr}` : state.metadata.periodFrom,
      periodTo: opt ? `${opt.to}-${yr}` : state.metadata.periodTo,
      billNo: updatedBillNo,
    });
  };

  const handleFinancialYearChange = (newFy: string) => {
    const fyStart = parseInt(newFy.split('-')[0] || '2026', 10);
    const opt = DURATION_OPTIONS.find((o) => o.value === state.metadata.durationLabel);
    const yr = state.metadata.durationLabel === 'Q4' ? fyStart + 1 : fyStart;
    const updatedBillNo = state.metadata.billNo.replace(/\/\d{4}-\d{2}\//, `/${newFy}/`);
    handleUpdateMetadata({
      financialYear: newFy,
      periodFrom: opt ? `${opt.from}-${yr}` : state.metadata.periodFrom,
      periodTo: opt ? `${opt.to}-${yr}` : state.metadata.periodTo,
      billNo: updatedBillNo,
    });
  };

  const handleUpdateOpeningStock = (chem: ChemicalType, patch: Partial<OpeningStock>) => {
    setState((prev) => ({
      ...prev,
      openingStock: {
        ...prev.openingStock,
        [chem]: { ...prev.openingStock[chem], ...patch },
      },
    }));
  };

  const handleUpdateAlumRow = (id: string, patch: Partial<DailyChemicalEntry>) => {
    setState((prev) => ({
      ...prev,
      alumDaily: prev.alumDaily.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  };

  const handleUpdateLimeRow = (id: string, patch: Partial<DailyChemicalEntry>) => {
    setState((prev) => ({
      ...prev,
      limeDaily: prev.limeDaily.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  };

  const handleUpdateChlorineRow = (id: string, patch: Partial<DailyChlorineEntry>) => {
    setState((prev) => ({
      ...prev,
      chlorineDaily: prev.chlorineDaily.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  };

  const handleAddReceipt = (entry: Omit<ReceivedChemicalEntry, 'id'>) => {
    const newId = `rec-${entry.chemical}-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      received: [...prev.received, { ...entry, id: newId }],
    }));
  };

  const handleUpdateReceipt = (id: string, patch: Partial<ReceivedChemicalEntry>) => {
    setState((prev) => ({
      ...prev,
      received: prev.received.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  };

  const handleDeleteReceipt = (id: string) => {
    setState((prev) => ({
      ...prev,
      received: prev.received.filter((r) => r.id !== id),
    }));
  };

  const handleUpdateChecklistItem = (id: string, patch: Partial<ChecklistItem>) => {
    setState((prev) => ({
      ...prev,
      checklists: prev.checklists.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const handleToggleSignOff = (role: SignOffParty['role']) => {
    const nowLabel = new Date().toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    setState((prev) => ({
      ...prev,
      signOffs: prev.signOffs.map((s) =>
        s.role === role
          ? { ...s, signed: !s.signed, signedAt: !s.signed ? nowLabel : undefined }
          : s
      ),
    }));
  };

  const handleSubmitBill = () => {
    const submittedAt = new Date().toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    setState((prev) => ({
      ...prev,
      metadata: {
        ...prev.metadata,
        status: 'Submitted to HO',
        submittedAt,
      },
    }));
  };

  const handleReopenBill = () => {
    setState((prev) => ({
      ...prev,
      metadata: {
        ...prev.metadata,
        status: 'Pending Sign-Off',
        submittedAt: undefined,
      },
    }));
  };

  const handleConfirmReset = () => {
    clearBillingState();
    setState(createSeedBillingState());
    setResetConfirmOpen(false);
  };

  return (
    <JalRekhaShell
      portalView={portalView}
      onNavigateView={setPortalView}
      language={language}
      onChangeLanguage={setLanguage}
    >
      {portalView === 'phases' ? (
        <BillGenerationPhases
          metadata={state.metadata}
          summary={summary}
          language={language}
          onOpenChemModule={() => setPortalView('chem-billing')}
        />
      ) : (
        <div className={`min-h-full ${showSpecs ? 'wireframe-grid-bg' : ''}`}>
          {/* Jal Rekha Sub-Header Strip matching screenshot 2 (O&M Billing → CHEM Billing) */}
          <div className="bg-gradient-to-b from-[#CCE8F9] to-[#E9F5FC] border-b border-[#B7D7EE] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setPortalView('phases')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1D6BC2] hover:text-[#0E4A86] bg-white/80 hover:bg-white border border-[#B7D7EE] rounded px-2.5 py-1 transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{language === 'hi' ? 'बिल जनरेशन' : 'Bill Generation'}</span>
              </button>

              <div className="flex items-center gap-1.5 min-w-0">
                <h1 className="text-lg font-medium text-[#175185] truncate">
                  {language === 'hi' ? 'केमिकल बिलिंग (CHEM Billing)' : 'CHEM Billing'}
                </h1>
                <InfoTooltip
                  size="md"
                  meta={{
                    title: 'CHEM Billing Module',
                    source: 'Master',
                    description:
                      'Quarterly chemical reimbursement workspace adapted from the O&M Billing screen. Select the RA Bill Duration, Financial Year, and edit any Excel sheet tab below.',
                  }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700">
              <span className="whitespace-nowrap">
                <strong className="font-semibold text-[#0F2C59]">PIU Name</strong>{' '}
                {state.metadata.piuName}
              </span>
              <span className="whitespace-nowrap">
                <strong className="font-semibold text-[#0F2C59]">Scheme Name</strong>{' '}
                {state.metadata.schemeName}
              </span>

              <div className="flex items-center gap-1.5 pl-1 border-l border-[#B7D7EE]">
                <button
                  type="button"
                  onClick={() => setShowSpecs((s) => !s)}
                  aria-pressed={showSpecs}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                    showSpecs
                      ? 'bg-[#1D6BC2] text-white border-[#1D6BC2]'
                      : 'bg-white text-slate-700 border-[#B7D7EE] hover:bg-sky-50'
                  }`}
                >
                  {showSpecs ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showSpecs ? 'Hide Field Specs' : 'Field Specs'}</span>
                </button>
                <InfoTooltip
                  meta={{
                    title: 'Toggle Field Spec Tags',
                    source: 'Master',
                    description:
                      'Reveals Autofetch / Manual / Formula lineage tags directly inside table headers and wireframe cards.',
                  }}
                />

                <button
                  type="button"
                  onClick={() => setExportOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-white bg-[#1D6BC2] hover:bg-[#1659A4] border border-[#1D6BC2] rounded transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Pack</span>
                </button>
                <InfoTooltip
                  meta={{
                    title: 'Export Pack',
                    source: 'Master',
                    description:
                      'Download CSVs for individual Excel sheets, formatted multi-sheet Excel (.xls) workbook, print-ready bill summary, or JSON audit snapshot.',
                  }}
                />

                <button
                  type="button"
                  onClick={() => setResetConfirmOpen(true)}
                  aria-label="Reset sample data"
                  title="Reset sample data"
                  className="inline-flex items-center justify-center p-1.5 text-slate-600 bg-white border border-[#B7D7EE] rounded hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="px-4 sm:px-6 py-4 space-y-4">
            {/* Control Row: Exactly 3 fields matching screenshot 2 — NO Select Month dropdown, renamed to CHEM Bill */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 no-print">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="chem-duration"
                  className="text-xs font-semibold text-slate-800 flex items-center gap-1.5"
                >
                  <span>RA Bill Duration</span>
                  <InfoTooltip
                    meta={{
                      title: 'RA Bill Duration (Quarter)',
                      source: 'Master',
                      description:
                        'Select the quarterly billing cycle. Changing the quarter automatically updates the Bill Sheet duration dates and CHEM Bill reference code.',
                      example: 'Q1 covers 01-Apr to 30-Jun',
                    }}
                  />
                </label>
                <select
                  id="chem-duration"
                  value={state.metadata.durationLabel}
                  onChange={(e) => handleDurationChange(e.target.value)}
                  className="h-9 px-3 text-xs bg-white border border-[#C6D5E3] rounded focus:border-[#1D6BC2] focus:outline-none text-slate-900"
                >
                  {DURATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="chem-fy"
                  className="text-xs font-semibold text-slate-800 flex items-center gap-1.5"
                >
                  <span>Financial Year</span>
                  <InfoTooltip
                    meta={{
                      title: 'Financial Year',
                      source: 'Master',
                      description:
                        'Indian government financial year (April–March). Updates billing period dates and embeds the selected FY into the CHEM Bill number.',
                    }}
                  />
                </label>
                <select
                  id="chem-fy"
                  value={state.metadata.financialYear}
                  onChange={(e) => handleFinancialYearChange(e.target.value)}
                  className="h-9 px-3 text-xs bg-white border border-[#C6D5E3] rounded focus:border-[#1D6BC2] focus:outline-none text-slate-900 font-mono"
                >
                  {FY_OPTIONS.map((fy) => (
                    <option key={fy} value={fy}>
                      {fy}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="chem-bill-no"
                  className="text-xs font-semibold text-slate-800 flex items-center gap-1.5"
                >
                  <span>CHEM Bill</span>
                  <InfoTooltip
                    meta={{
                      title: 'CHEM Bill Number',
                      source: 'Manual',
                      description:
                        'Renamed from O&M RA Bill No to CHEM Bill. Unique tracking number for this quarterly chemical reimbursement claim, stamped onto all CSV/Excel exports and HO checklists.',
                      example: 'CHEM/RA/2/108/2026-27/Q1/22',
                    }}
                  />
                </label>
                <input
                  id="chem-bill-no"
                  type="text"
                  value={state.metadata.billNo}
                  onChange={(e) => handleUpdateMetadata({ billNo: e.target.value })}
                  placeholder="CHEM Bill Number"
                  className="h-9 px-3 text-xs bg-[#EBF0F5] focus:bg-white border border-[#C6D5E3] rounded focus:border-[#1D6BC2] focus:outline-none text-slate-900 font-mono tabular-nums"
                />
              </div>
            </div>

            {/* Jal Rekha Horizontal Sheet Tab Bar (styled after screenshot 2) */}
            <nav
              aria-label="Chemical billing Excel sheets"
              className="flex flex-wrap items-stretch gap-1.5 pb-1 no-print"
            >
              {SHEET_TABS.map((tab) => {
                const isActive = chemTab === tab.id;
                return (
                  <div
                    key={tab.id}
                    className={`inline-flex items-center gap-1 px-2 py-1.5 text-[11px] rounded-t border transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-white text-[#1D6BC2] font-semibold border-[#C6DFF1] border-b-2 border-b-[#1D6BC2] shadow-xs'
                        : 'bg-white/85 text-slate-700 font-medium border-[#D5E4F0] hover:bg-white hover:text-[#0F2C59]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setChemTab(tab.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className="whitespace-nowrap focus-visible:outline-none"
                    >
                      {tab.label}
                      {tab.id === 'checklists' && (
                        <span className="ml-1 text-[10px] font-mono tabular-nums text-slate-500">
                          {summary.compliance.hoVerified}/{summary.compliance.hoTotal}
                        </span>
                      )}
                    </button>
                    <InfoTooltip meta={tab.tip} />
                  </div>
                );
              })}
            </nav>

            {/* Collapsible Summary & Analytics Dashboard Accordion (styled like + Primary Details in screenshot 2) */}
            <section className="bg-white border border-[#C6DFF1] rounded-md overflow-hidden no-print">
              <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 bg-white hover:bg-sky-50/40 transition-colors">
                <button
                  type="button"
                  onClick={() => setDashboardOpen((o) => !o)}
                  aria-expanded={dashboardOpen}
                  className="inline-flex items-center gap-2.5 text-left"
                >
                  <span className="w-7 h-7 rounded-full bg-[#1E3B63] text-white flex items-center justify-center shrink-0">
                    {dashboardOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  </span>
                  <span className="text-[13px] font-semibold text-[#174675]">
                    Summary &amp; Analytics Dashboard
                  </span>
                </button>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] font-mono tabular-nums text-slate-600">
                  <span>
                    Gross: <strong className="text-slate-900">{formatINR(summary.totalGrossAmount)}</strong>
                  </span>
                  <span>
                    Deduction:{' '}
                    <strong className="text-amber-800">
                      −{formatINR(summary.totalDeductionAmount)}
                    </strong>
                  </span>
                  <span>
                    Net incl. GST:{' '}
                    <strong className="text-[#1D6BC2]">{formatINR(summary.netInclGst)}</strong>
                  </span>
                  <InfoTooltip
                    meta={{
                      title: 'Dashboard & Water Balance Simulator',
                      source: 'Formula',
                      description:
                        'Expand to view chemical consumption charts, billing waterfall, Intake-to-OHT loss slider simulator, and Stock Ledger summary.',
                      formula: 'Net incl. GST = (Gross − Deduction) × (1 + GST%/100)',
                    }}
                  />
                </div>
              </div>

              {dashboardOpen && (
                <div className="border-t border-[#D5E4F0] p-4 sm:p-5 bg-[#F8FBFE]">
                  <DashboardView
                    state={state}
                    summary={summary}
                    showSpecs={showSpecs}
                    onNavigate={handleNavigateFromDashboard}
                    onUpdateMetadata={handleUpdateMetadata}
                  />
                </div>
              )}
            </section>

            {/* Active Excel Sheet Content Card */}
            <section className="bg-white border border-[#C6DFF1] rounded-md p-4 sm:p-5 shadow-xs print-full">
              {chemTab === 'alum' && (
                <DailyLogsView
                  state={state}
                  summary={summary}
                  selectedChemical="alum"
                  showSpecs={showSpecs}
                  hideChemicalTabs
                  onSelectChemical={(chem) =>
                    setChemTab(chem === 'chlorine' ? 'cl2' : chem)
                  }
                  onUpdateOpeningStock={handleUpdateOpeningStock}
                  onUpdateAlumRow={handleUpdateAlumRow}
                  onUpdateLimeRow={handleUpdateLimeRow}
                  onUpdateChlorineRow={handleUpdateChlorineRow}
                />
              )}

              {chemTab === 'cl2' && (
                <DailyLogsView
                  state={state}
                  summary={summary}
                  selectedChemical="chlorine"
                  showSpecs={showSpecs}
                  hideChemicalTabs
                  onSelectChemical={(chem) =>
                    setChemTab(chem === 'chlorine' ? 'cl2' : chem)
                  }
                  onUpdateOpeningStock={handleUpdateOpeningStock}
                  onUpdateAlumRow={handleUpdateAlumRow}
                  onUpdateLimeRow={handleUpdateLimeRow}
                  onUpdateChlorineRow={handleUpdateChlorineRow}
                />
              )}

              {chemTab === 'lime' && (
                <DailyLogsView
                  state={state}
                  summary={summary}
                  selectedChemical="lime"
                  showSpecs={showSpecs}
                  hideChemicalTabs
                  onSelectChemical={(chem) =>
                    setChemTab(chem === 'chlorine' ? 'cl2' : chem)
                  }
                  onUpdateOpeningStock={handleUpdateOpeningStock}
                  onUpdateAlumRow={handleUpdateAlumRow}
                  onUpdateLimeRow={handleUpdateLimeRow}
                  onUpdateChlorineRow={handleUpdateChlorineRow}
                />
              )}

              {chemTab === 'received' && (
                <ReceivedChemicalsView
                  state={state}
                  showSpecs={showSpecs}
                  onAddReceipt={handleAddReceipt}
                  onUpdateReceipt={handleUpdateReceipt}
                  onDeleteReceipt={handleDeleteReceipt}
                />
              )}

              {chemTab === 'rates' && (
                <RateComparisonView
                  state={state}
                  summary={summary}
                  showSpecs={showSpecs}
                  onUpdateOpeningStock={handleUpdateOpeningStock}
                  onUpdateReceipt={handleUpdateReceipt}
                />
              )}

              {chemTab === 'bill-sheet' && (
                <BillSheetView
                  state={state}
                  summary={summary}
                  showSpecs={showSpecs}
                  onUpdateMetadata={handleUpdateMetadata}
                />
              )}

              {chemTab === 'checklists' && (
                <ChecklistsView
                  state={state}
                  summary={summary}
                  onUpdateChecklistItem={handleUpdateChecklistItem}
                  onToggleSignOff={handleToggleSignOff}
                  onSubmitBill={handleSubmitBill}
                  onReopenBill={handleReopenBill}
                />
              )}
            </section>
          </div>
        </div>
      )}

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        state={state}
        summary={summary}
      />

      {/* Reset Sample Data Confirmation Dialog */}
      {resetConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-confirm-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setResetConfirmOpen(false);
          }}
        >
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200">
              <h2 id="reset-confirm-title" className="text-sm font-semibold text-slate-900">
                Reset Sample Data?
              </h2>
            </div>
            <p className="p-5 text-xs text-slate-600 leading-relaxed">
              This will restore the default Q1 FY 2026-27 Chemical Billing sample dataset (PIU
              Ujjain / Agar Malwa) and clear any local edits made in this browser.
            </p>
            <div className="flex justify-end gap-2 px-5 py-3 bg-slate-50 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-md"
              >
                Reset Data
              </button>
            </div>
          </div>
        </div>
      )}
    </JalRekhaShell>
  );
}
