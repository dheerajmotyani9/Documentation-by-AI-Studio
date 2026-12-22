import { useState } from 'react';
import { Download, Info } from 'lucide-react';
import type {
  BillingState,
  ChemicalType,
  ComputedBillSummary,
  OpeningStock,
  ReceivedChemicalEntry,
} from '../types/billing';
import { formatNumber, getAcceptedRate } from '../utils/calculations';
import { exportRateComparisonCsv } from '../utils/exportUtils';
import { SpecTag } from './SpecTag';
import { InfoTooltip } from './InfoTooltip';

interface RateComparisonViewProps {
  state: BillingState;
  summary: ComputedBillSummary;
  showSpecs: boolean;
  onUpdateOpeningStock: (chem: ChemicalType, patch: Partial<OpeningStock>) => void;
  onUpdateReceipt: (id: string, patch: Partial<ReceivedChemicalEntry>) => void;
}

export function RateComparisonView({
  state,
  summary,
  showSpecs,
  onUpdateOpeningStock,
  onUpdateReceipt,
}: RateComparisonViewProps) {
  const [chemFilter, setChemFilter] = useState<'all' | ChemicalType>('all');

  const visibleLots = summary.rateLots.filter(
    (l) => chemFilter === 'all' || l.chemical === chemFilter
  );

  const handleRateEdit = (
    lotId: string,
    isOpening: boolean,
    chem: ChemicalType,
    field: 'dgsdRate' | 'mplunRate' | 'firmRate',
    rawValue: string
  ) => {
    const parsed = rawValue.trim() === '' ? null : parseFloat(rawValue);
    const val = parsed !== null && Number.isFinite(parsed) && parsed >= 0 ? parsed : null;

    if (isOpening) {
      if (field === 'firmRate') {
        onUpdateOpeningStock(chem, { firmRate: val, ratePerKg: val ?? 0 });
      } else {
        onUpdateOpeningStock(chem, { [field]: val });
      }
      return;
    }

    if (field === 'firmRate') {
      onUpdateReceipt(lotId, { invoiceRate: val ?? 0 });
    } else {
      onUpdateReceipt(lotId, { [field]: val });
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold tracking-tight text-[#0F2C59]">
              Rate Comparison Sheet of Chemicals (Annexure C4)
            </h2>
            <InfoTooltip
              size="md"
              meta={{
                title: 'Rate Comparison Sheet (Annexure C4)',
                source: 'Formula',
                description:
                  'Compares DGS&D, MPLUN, and supplier Firm Invoice rates for every opening stock lot and received chemical batch. Each chemical lot automatically adopts the lowest valid positive rate for FIFO billing.',
                formula: 'Accepted Rate = MIN(positive values of DGS&D, MPLUN, Firm Invoice)',
                example: 'Alum Batch 3: DGS&D ₹10, MPLUN ₹9, Firm ₹12 → Accepts MPLUN ₹9.00/kg',
              }}
            />
            <SpecTag visible={showSpecs} kind="formula" label="min(DGS&D, MPLUN, Firm)" />
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Accepted rate automatically selects the lowest positive benchmark per stock batch. Edit any rate cell to recalculate the Bill Sheet live.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => exportRateComparisonCsv(state, summary)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap w-fit"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <InfoTooltip
            meta={{
              title: 'Export Rate Comparison CSV',
              source: 'Master',
              description:
                'Downloads Annexure C4 with all batch dates, DGS&D/MPLUN/Firm rates, selected accepted rate, winning source, and valid stock quantities.',
            }}
          />
        </div>
      </div>

      {/* Chemical Filter */}
      <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-md w-fit">
        {(['all', 'alum', 'lime', 'chlorine'] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setChemFilter(key)}
            className={`px-3 py-1 text-xs font-medium rounded capitalize transition-colors whitespace-nowrap ${
              chemFilter === key
                ? 'bg-[#1D6BC2] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {key === 'all' ? 'All Chemicals' : key}
          </button>
        ))}
      </div>

      {/* Matrix Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto table-scroll">
          <table className="w-full border-collapse text-xs min-w-[960px]">
            <thead>
              <tr className="bg-[#1E3A5F] text-white text-[11px]">
                <th className="px-3 py-2.5 border-r border-slate-600/40 text-left w-28">
                  <div className="flex items-center gap-1">
                    <span>Chemical</span>
                    <InfoTooltip
                      tone="dark"
                      meta={{
                        title: 'Chemical Type',
                        source: 'Master',
                        description:
                          'Water treatment chemical category tracked separately in FIFO rate lots: Alum (coagulant), Lime (pH correction), and Chlorine (disinfectant).',
                      }}
                    />
                  </div>
                </th>
                <th className="px-3 py-2.5 border-r border-slate-600/40 text-center w-28">
                  <div className="flex items-center justify-center gap-1">
                    <span>From – To</span>
                    <InfoTooltip
                      tone="dark"
                      meta={{
                        title: 'Rate Applicability Period',
                        source: 'Autofetch',
                        description:
                          'Month or period in which the stock lot was carried over or received. When rates change mid-quarter, FIFO allocates consumption chronologically across lots.',
                      }}
                    />
                  </div>
                </th>
                <th className="px-3 py-2.5 border-r border-slate-600/40 text-left min-w-[210px]">
                  <div className="flex items-center gap-1">
                    <span>Stock Batch / Invoice</span>
                    <InfoTooltip
                      tone="dark"
                      meta={{
                        title: 'Stock Batch / Invoice Reference',
                        source: 'Autofetch',
                        description:
                          'Row 1 of each chemical is Opening Stock carried forward from last quarter closing balance. Subsequent rows are pulled live from the Received Chemical Sheet invoices.',
                      }}
                    />
                  </div>
                </th>
                <th className="px-3 py-2.5 border-r border-slate-600/40 text-right w-32">
                  <div className="flex items-center justify-end gap-1">
                    <span>DGS&amp;D (Rs./kg)</span>
                    <InfoTooltip
                      tone="dark"
                      meta={{
                        title: 'DGS&D Benchmark Rate',
                        source: 'Manual',
                        description:
                          'Directorate General of Supplies & Disposals government rate contract value per kg (Rs./kg). Enter blank if no circular applies to this batch.',
                      }}
                    />
                  </div>
                </th>
                <th className="px-3 py-2.5 border-r border-slate-600/40 text-right w-32">
                  <div className="flex items-center justify-end gap-1">
                    <span>MPLUN (Rs./kg)</span>
                    <InfoTooltip
                      tone="dark"
                      meta={{
                        title: 'MPLUN Benchmark Rate',
                        source: 'Manual',
                        description:
                          'Madhya Pradesh Laghu Udyog Nigam notified rate per kg (Rs./kg). Compared directly against DGS&D and Firm Invoice rates.',
                      }}
                    />
                  </div>
                </th>
                <th className="px-3 py-2.5 border-r border-slate-600/40 text-right w-32">
                  <div className="flex items-center justify-end gap-1">
                    <span>Firm Invoice (Rs./kg)</span>
                    <InfoTooltip
                      tone="dark"
                      meta={{
                        title: 'Firm Invoice Rate',
                        source: 'Autofetch',
                        description:
                          'Actual purchase rate billed on the supplier tax invoice from the Received Chemical Sheet. Editing here updates both sheets in sync.',
                      }}
                    />
                  </div>
                </th>
                <th className="px-3 py-2.5 border-r border-slate-600/40 text-right w-40 bg-slate-800">
                  <div className="flex items-center justify-end gap-1">
                    <span>Recommended / Accepted</span>
                    <InfoTooltip
                      tone="dark"
                      meta={{
                        title: 'Recommended / Accepted Rate',
                        source: 'Formula',
                        description:
                          'Lowest positive rate among DGS&D, MPLUN, and Firm Invoice for this stock lot. Feeds Columns 9–11 of the Chemical Bill Sheet.',
                        formula: 'MIN(x ∈ {DGS&D, MPLUN, Firm} | x > 0)',
                        example: 'If DGS&D=10, MPLUN=9, Firm=12 → Accepted = ₹9.00 (MPLUN)',
                      }}
                    />
                  </div>
                </th>
                <th className="px-3 py-2.5 text-right w-36">
                  <div className="flex items-center justify-end gap-1">
                    <span>Valid For Stock (Kg)</span>
                    <InfoTooltip
                      tone="dark"
                      meta={{
                        title: 'Valid For Stock Quantity (Kg)',
                        source: 'Autofetch',
                        description:
                          'Maximum quantity (Kg) billed at this lot’s accepted rate under FIFO. Derived from Opening Stock (for Lot 1) or Received Invoice Qty (for later lots).',
                        formula: 'Lot Cap = OpeningStockKg OR Invoice.qtyKg',
                      }}
                    />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono tabular-nums text-[11px]">
              {visibleLots.map((lot) => {
                const accepted = getAcceptedRate(lot.dgsdRate, lot.mplunRate, lot.firmRate);
                const winning = accepted.source;
                return (
                  <tr key={lot.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 border-r border-slate-100 font-sans font-semibold text-slate-900 capitalize">
                      {lot.chemical}
                    </td>
                    <td className="px-3 py-2 border-r border-slate-100 text-center text-slate-700">
                      {lot.period}
                    </td>
                    <td className="px-3 py-2 border-r border-slate-100 font-sans text-slate-800">
                      <div className="font-medium">{lot.lotLabel}</div>
                      {lot.receivingDate && (
                        <div className="text-[10px] text-slate-400 font-mono">
                          Received {lot.receivingDate}
                        </div>
                      )}
                    </td>

                    {/* DGS&D Rate */}
                    <td
                      className={`px-2 py-1.5 border-r border-slate-100 text-right ${
                        winning === 'DGS&D' ? 'bg-emerald-50/70' : ''
                      }`}
                    >
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        placeholder="—"
                        aria-label={`DGS&D rate for ${lot.chemical} ${lot.lotLabel}`}
                        value={lot.dgsdRate ?? ''}
                        onChange={(e) =>
                          handleRateEdit(
                            lot.id,
                            lot.isOpeningStock,
                            lot.chemical,
                            'dgsdRate',
                            e.target.value
                          )
                        }
                        className={`w-20 text-right px-2 py-1 rounded border ${
                          winning === 'DGS&D'
                            ? 'border-emerald-300 bg-white font-bold text-emerald-900'
                            : 'border-slate-200 bg-white text-slate-700'
                        }`}
                      />
                    </td>

                    {/* MPLUN Rate */}
                    <td
                      className={`px-2 py-1.5 border-r border-slate-100 text-right ${
                        winning === 'MPLUN' ? 'bg-emerald-50/70' : ''
                      }`}
                    >
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        placeholder="—"
                        aria-label={`MPLUN rate for ${lot.chemical} ${lot.lotLabel}`}
                        value={lot.mplunRate ?? ''}
                        onChange={(e) =>
                          handleRateEdit(
                            lot.id,
                            lot.isOpeningStock,
                            lot.chemical,
                            'mplunRate',
                            e.target.value
                          )
                        }
                        className={`w-20 text-right px-2 py-1 rounded border ${
                          winning === 'MPLUN'
                            ? 'border-emerald-300 bg-white font-bold text-emerald-900'
                            : 'border-slate-200 bg-white text-slate-700'
                        }`}
                      />
                    </td>

                    {/* Firm Invoice Rate */}
                    <td
                      className={`px-2 py-1.5 border-r border-slate-100 text-right ${
                        winning === 'Firm Invoice' ? 'bg-emerald-50/70' : ''
                      }`}
                    >
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        placeholder="—"
                        aria-label={`Firm Invoice rate for ${lot.chemical} ${lot.lotLabel}`}
                        value={lot.firmRate ?? ''}
                        onChange={(e) =>
                          handleRateEdit(
                            lot.id,
                            lot.isOpeningStock,
                            lot.chemical,
                            'firmRate',
                            e.target.value
                          )
                        }
                        className={`w-20 text-right px-2 py-1 rounded border ${
                          winning === 'Firm Invoice'
                            ? 'border-emerald-300 bg-white font-bold text-emerald-900'
                            : 'border-slate-200 bg-white text-slate-700'
                        }`}
                      />
                    </td>

                    {/* Accepted / Recommended Rate */}
                    <td className="px-3 py-2 border-r border-slate-100 text-right bg-amber-50/40">
                      <div className="font-bold text-slate-900">₹{accepted.rate.toFixed(2)}</div>
                      <div className="font-sans text-[10px] text-emerald-800 font-medium">
                        {accepted.source}
                      </div>
                    </td>

                    {/* Valid For Stock in Kg */}
                    <td className="px-3 py-2 text-right font-semibold text-[#1E3A5F] bg-emerald-50/20">
                      {formatNumber(lot.validForStockKg)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Policy Note from Official Annexure C4 */}
      <div className="flex items-start gap-2.5 px-4 py-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-600">
        <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-slate-900">Policy Note:</strong> If the chemical rates change
          during a particular month, the revised rates are applied based on the respective
          consumption quantities within that month (FIFO slab allocation). Editing any benchmark or
          invoice rate above recalculates the Bill Sheet and Dashboard totals immediately.
        </p>
      </div>
    </div>
  );
}
