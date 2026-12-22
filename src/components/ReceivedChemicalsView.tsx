import { useRef, useState } from 'react';
import { Download, Plus, Trash2, Upload, FileText, X } from 'lucide-react';
import type {
  BillingState,
  ChemicalType,
  ReceivedChemicalEntry,
  UploadedAttachment,
} from '../types/billing';
import { computeReceivedWeightedAverage, formatINR, formatNumber } from '../utils/calculations';
import { exportReceivedCsv } from '../utils/exportUtils';
import { SpecTag } from './SpecTag';
import { InfoTooltip } from './InfoTooltip';

interface ReceivedChemicalsViewProps {
  state: BillingState;
  showSpecs: boolean;
  onAddReceipt: (entry: Omit<ReceivedChemicalEntry, 'id'>) => void;
  onUpdateReceipt: (id: string, patch: Partial<ReceivedChemicalEntry>) => void;
  onDeleteReceipt: (id: string) => void;
}

const SECTIONS: Array<{ key: ChemicalType; title: string; letter: string }> = [
  { key: 'alum', title: 'Alum', letter: 'A' },
  { key: 'chlorine', title: 'Chlorine', letter: 'B' },
  { key: 'lime', title: 'Lime', letter: 'C' },
];

export function ReceivedChemicalsView({
  state,
  showSpecs,
  onAddReceipt,
  onUpdateReceipt,
  onDeleteReceipt,
}: ReceivedChemicalsViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [formChem, setFormChem] = useState<ChemicalType>('alum');
  const [supplier, setSupplier] = useState('');
  const [receivingDate, setReceivingDate] = useState('15.06.2026');
  const [month, setMonth] = useState<'Apr-26' | 'May-26' | 'Jun-26'>('Jun-26');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [qtyKg, setQtyKg] = useState('');
  const [invoiceRate, setInvoiceRate] = useState('');
  const [dgsdRate, setDgsdRate] = useState('');
  const [mplunRate, setMplunRate] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetIdRef = useRef<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const id = uploadTargetIdRef.current;
    e.target.value = '';
    if (!file || !id) return;
    const attachment: UploadedAttachment = {
      name: file.name,
      sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      uploadedAt: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: '2-digit',
      }),
      type: 'invoice-pdf',
    };
    onUpdateReceipt(id, { invoicePdf: attachment });
    uploadTargetIdRef.current = null;
  };

  const resetModal = () => {
    setSupplier('');
    setInvoiceNo('');
    setQtyKg('');
    setInvoiceRate('');
    setDgsdRate('');
    setMplunRate('');
    setFormError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedQty = parseFloat(qtyKg);
    const parsedRate = parseFloat(invoiceRate);
    if (!supplier.trim() || !invoiceNo.trim()) {
      setFormError('Supplier name and invoice number are required.');
      return;
    }
    if (!Number.isFinite(parsedQty) || parsedQty < 0) {
      setFormError('Enter a valid non-negative quantity in Kg.');
      return;
    }
    if (!Number.isFinite(parsedRate) || parsedRate <= 0) {
      setFormError('Invoice rate must be greater than zero.');
      return;
    }

    onAddReceipt({
      chemical: formChem,
      supplierName: supplier.trim(),
      receivingDate: receivingDate.trim() || '01.06.2026',
      month,
      invoiceNo: invoiceNo.trim(),
      qtyKg: parsedQty,
      invoiceRate: parsedRate,
      dgsdRate: dgsdRate.trim() ? parseFloat(dgsdRate) : null,
      mplunRate: mplunRate.trim() ? parseFloat(mplunRate) : null,
    });
    resetModal();
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold tracking-tight text-slate-900">
              Received Chemical Sheet
            </h1>
            <SpecTag visible={showSpecs} kind="autofetch" label="Annexure C4 / C2" />
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Supplier receipts synced directly with Rate Comparison lots and FIFO billing slabs
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => exportReceivedCsv(state)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1E3A5F] hover:bg-[#172E4D] rounded-md transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Receipt</span>
          </button>
        </div>
      </div>

      {/* Sections A, B, C */}
      <div className="space-y-5">
        {SECTIONS.map((sec) => {
          const rows = state.received.filter((r) => r.chemical === sec.key);
          const avg = computeReceivedWeightedAverage(rows);
          return (
            <section
              key={sec.key}
              className="bg-white border border-slate-200 rounded-lg overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-200">
                <h2 className="text-sm font-semibold text-slate-900">
                  {sec.letter}) {sec.title}
                </h2>
                <div className="text-xs text-slate-600 font-mono tabular-nums">
                  Total: <strong className="text-slate-900">{formatNumber(avg.totalQtyKg)} kg</strong>
                  <span className="mx-2 text-slate-300">·</span>
                  Weighted Avg: <strong className="text-[#1E3A5F]">₹{avg.weightedAverageRate.toFixed(2)}/kg</strong>
                </div>
              </div>

              <div className="overflow-x-auto table-scroll">
                <table className="w-full border-collapse text-xs min-w-[900px]">
                  <thead>
                    <tr className="bg-white border-b border-slate-200 text-slate-500 text-[11px] font-semibold">
                      <th className="px-3 py-2 text-center w-12">S.No.</th>
                      <th className="px-3 py-2 text-left min-w-[180px]">
                        <span className="inline-flex items-center gap-1">
                          Name of Supplier
                          <InfoTooltip
                            meta={{
                              title: 'Name of Supplier',
                              source: 'Manual',
                              description: 'Legal vendor/firm name printed on the purchase tax invoice.',
                            }}
                          />
                          <SpecTag visible={showSpecs} kind="manual" />
                        </span>
                      </th>
                      <th className="px-3 py-2 text-left w-28">
                        <span className="inline-flex items-center gap-1">
                          Receiving Date
                          <InfoTooltip
                            meta={{
                              title: 'Chemical Receiving Date',
                              source: 'Autofetch',
                              description:
                                'Autofetched from the date where Stock Added (Kg) > 0 in the respective daily consumption report.',
                            }}
                          />
                          <SpecTag visible={showSpecs} kind="autofetch" />
                        </span>
                      </th>
                      <th className="px-3 py-2 text-left w-36">
                        <span className="inline-flex items-center gap-1">
                          Invoice No
                          <InfoTooltip
                            meta={{
                              title: 'Tax Invoice Number',
                              source: 'Manual',
                              description: 'Unique invoice reference number(s) used to link batch lots into Rate Comparison (Annexure C4).',
                            }}
                          />
                          <SpecTag visible={showSpecs} kind="manual" />
                        </span>
                      </th>
                      <th className="px-3 py-2 text-right w-28">
                        <span className="inline-flex items-center gap-1 justify-end">
                          Qty (Kg)
                          <InfoTooltip
                            meta={{
                              title: 'Quantity Received (Kg)',
                              source: 'Autofetch',
                              description:
                                'Batch stock quantity received (synced to Rate Comparison "Rates Valid for Stock in Kg" and FIFO billing slabs).',
                            }}
                          />
                          <SpecTag visible={showSpecs} kind="autofetch" />
                        </span>
                      </th>
                      <th className="px-3 py-2 text-right w-28">
                        <span className="inline-flex items-center gap-1 justify-end">
                          Invoice Rate
                          <InfoTooltip
                            meta={{
                              title: 'Invoice Rate (Rs./Kg)',
                              source: 'Manual',
                              description:
                                'Unit price billed by the supplier on the tax invoice. Compared against DGS&D and MPLUN rates in Annexure C4.',
                              formula: 'Weighted Avg Rate = Σ(Qty × Rate) / ΣQty',
                            }}
                          />
                          <SpecTag visible={showSpecs} kind="manual" />
                        </span>
                      </th>
                      <th className="px-3 py-2 text-right w-32">
                        <span className="inline-flex items-center gap-1 justify-end">
                          Value (Rs.)
                          <InfoTooltip
                            meta={{
                              title: 'Invoice Value (Rs.)',
                              source: 'Formula',
                              description: 'Total invoice amount for the received batch.',
                              formula: 'Value = Qty (Kg) × Invoice Rate (Rs./Kg)',
                            }}
                          />
                        </span>
                      </th>
                      <th className="px-3 py-2 text-left w-40">
                        <span className="inline-flex items-center gap-1">
                          Tax Invoice PDF
                          <InfoTooltip
                            meta={{
                              title: 'PDF — Autoshow / Upload',
                              source: 'Upload',
                              description: 'Displays uploaded tax invoice PDF linked from the daily stock addition row or uploaded directly here.',
                            }}
                          />
                          <SpecTag visible={showSpecs} kind="upload" />
                        </span>
                      </th>
                      <th className="px-3 py-2 text-center w-14">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-4 py-6 text-center text-slate-500">
                          No receipts recorded for {sec.title} in this quarter.
                        </td>
                      </tr>
                    ) : (
                      rows.map((r, idx) => (
                        <tr key={r.id} className="hover:bg-slate-50">
                          <td className="px-3 py-2 text-center font-mono text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="text"
                              value={r.supplierName}
                              aria-label={`Supplier name for ${r.invoiceNo}`}
                              onChange={(e) =>
                                onUpdateReceipt(r.id, { supplierName: e.target.value })
                              }
                              className="w-full px-2 py-1 rounded border border-transparent hover:border-slate-200 focus:border-slate-300 focus:bg-white text-slate-900 font-medium"
                            />
                          </td>
                          <td className="px-3 py-2 font-mono tabular-nums text-slate-700">
                            {r.receivingDate}
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="text"
                              value={r.invoiceNo}
                              aria-label={`Invoice number for ${r.supplierName}`}
                              onChange={(e) => onUpdateReceipt(r.id, { invoiceNo: e.target.value })}
                              className="w-full px-2 py-1 font-mono rounded border border-transparent hover:border-slate-200 focus:border-slate-300 focus:bg-white text-slate-900"
                            />
                          </td>
                          <td className="px-2 py-1.5 text-right">
                            <input
                              type="number"
                              min="0"
                              aria-label={`Quantity kg for invoice ${r.invoiceNo}`}
                              value={r.qtyKg}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value);
                                onUpdateReceipt(r.id, {
                                  qtyKg: Number.isFinite(val) ? Math.max(0, val) : 0,
                                });
                              }}
                              className="w-24 text-right font-mono tabular-nums px-2 py-1 rounded border border-slate-200 bg-white text-slate-900"
                            />
                          </td>
                          <td className="px-2 py-1.5 text-right">
                            <input
                              type="number"
                              min="0"
                              step="0.1"
                              aria-label={`Invoice rate for invoice ${r.invoiceNo}`}
                              value={r.invoiceRate}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value);
                                onUpdateReceipt(r.id, {
                                  invoiceRate: Number.isFinite(val) ? Math.max(0, val) : 0,
                                });
                              }}
                              className="w-20 text-right font-mono tabular-nums px-2 py-1 rounded border border-amber-200 bg-amber-50/40 text-slate-900"
                            />
                          </td>
                          <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-800">
                            {formatINR(r.qtyKg * r.invoiceRate)}
                          </td>
                          <td className="px-3 py-2">
                            <button
                              type="button"
                              onClick={() => {
                                uploadTargetIdRef.current = r.id;
                                fileInputRef.current?.click();
                              }}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap ${
                                r.invoicePdf
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              {r.invoicePdf ? (
                                <>
                                  <FileText className="w-3 h-3" />
                                  <span className="max-w-[110px] truncate">{r.invoicePdf.name}</span>
                                </>
                              ) : (
                                <>
                                  <Upload className="w-3 h-3" />
                                  <span>Upload PDF</span>
                                </>
                              )}
                            </button>
                          </td>
                          <td className="px-3 py-2 text-center">
                            <button
                              type="button"
                              aria-label={`Delete receipt ${r.invoiceNo}`}
                              onClick={() => onDeleteReceipt(r.id)}
                              className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  <tfoot className="bg-slate-50 border-t border-slate-200 font-semibold font-mono tabular-nums text-xs">
                    <tr>
                      <td colSpan={4} className="px-3 py-2 font-sans text-right text-slate-600">
                        {sec.title} Total &amp; Weighted Average
                      </td>
                      <td className="px-3 py-2 text-right text-slate-900">
                        {formatNumber(avg.totalQtyKg)}
                      </td>
                      <td className="px-3 py-2 text-right text-[#1E3A5F]">
                        ₹{avg.weightedAverageRate.toFixed(2)}
                      </td>
                      <td className="px-3 py-2 text-right text-slate-900">
                        {formatINR(avg.totalValue)}
                      </td>
                      <td colSpan={2} />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>
          );
        })}
      </div>

      {/* Add Receipt Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-receipt-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50">
              <h2 id="add-receipt-title" className="text-sm font-semibold text-slate-900">
                Add Received Chemical Batch
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close add receipt dialog"
                className="p-1 rounded text-slate-500 hover:bg-slate-200/70"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {formError && (
                <div className="px-3 py-2 rounded-md bg-red-50 border border-red-200 text-red-700 font-medium">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rec-chem" className="block font-medium text-slate-700 mb-1">
                    Chemical
                  </label>
                  <select
                    id="rec-chem"
                    value={formChem}
                    onChange={(e) => setFormChem(e.target.value as ChemicalType)}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 bg-white text-slate-900"
                  >
                    <option value="alum">Alum</option>
                    <option value="lime">Lime</option>
                    <option value="chlorine">Chlorine</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="rec-month" className="block font-medium text-slate-700 mb-1">
                    Billing Month
                  </label>
                  <select
                    id="rec-month"
                    value={month}
                    onChange={(e) => setMonth(e.target.value as 'Apr-26' | 'May-26' | 'Jun-26')}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 bg-white text-slate-900"
                  >
                    <option value="Apr-26">Apr-26</option>
                    <option value="May-26">May-26</option>
                    <option value="Jun-26">Jun-26</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="rec-supplier" className="block font-medium text-slate-700 mb-1">
                  Supplier Name *
                </label>
                <input
                  id="rec-supplier"
                  type="text"
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  placeholder="e.g., Malwa Chem Traders"
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rec-invoice" className="block font-medium text-slate-700 mb-1">
                    Invoice Number *
                  </label>
                  <input
                    id="rec-invoice"
                    type="text"
                    value={invoiceNo}
                    onChange={(e) => setInvoiceNo(e.target.value)}
                    placeholder="e.g., INV/26-27/0912"
                    className="w-full font-mono border border-slate-300 rounded-md px-3 py-2 text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="rec-date" className="block font-medium text-slate-700 mb-1">
                    Receiving Date
                  </label>
                  <input
                    id="rec-date"
                    type="text"
                    value={receivingDate}
                    onChange={(e) => setReceivingDate(e.target.value)}
                    placeholder="DD.MM.YYYY"
                    className="w-full font-mono border border-slate-300 rounded-md px-3 py-2 text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rec-qty" className="block font-medium text-slate-700 mb-1">
                    Quantity Received (Kg) *
                  </label>
                  <input
                    id="rec-qty"
                    type="number"
                    min="0"
                    value={qtyKg}
                    onChange={(e) => setQtyKg(e.target.value)}
                    placeholder="e.g., 5000"
                    className="w-full font-mono border border-slate-300 rounded-md px-3 py-2 text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="rec-rate" className="block font-medium text-slate-700 mb-1">
                    Firm Invoice Rate (Rs./Kg) *
                  </label>
                  <input
                    id="rec-rate"
                    type="number"
                    step="0.01"
                    min="0"
                    value={invoiceRate}
                    onChange={(e) => setInvoiceRate(e.target.value)}
                    placeholder="e.g., 7.50"
                    className="w-full font-mono border border-slate-300 rounded-md px-3 py-2 text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rec-dgsd" className="block font-medium text-slate-700 mb-1">
                    DGS&amp;D Benchmark Rate (optional)
                  </label>
                  <input
                    id="rec-dgsd"
                    type="number"
                    step="0.01"
                    min="0"
                    value={dgsdRate}
                    onChange={(e) => setDgsdRate(e.target.value)}
                    placeholder="Rs./Kg"
                    className="w-full font-mono border border-slate-300 rounded-md px-3 py-2 text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="rec-mplun" className="block font-medium text-slate-700 mb-1">
                    MPLUN Benchmark Rate (optional)
                  </label>
                  <input
                    id="rec-mplun"
                    type="number"
                    step="0.01"
                    min="0"
                    value={mplunRate}
                    onChange={(e) => setMplunRate(e.target.value)}
                    placeholder="Rs./Kg"
                    className="w-full font-mono border border-slate-300 rounded-md px-3 py-2 text-slate-900"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 px-5 py-3 border-t border-slate-200 bg-slate-50">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold text-white bg-[#1E3A5F] hover:bg-[#172E4D] rounded-md"
              >
                Save Receipt
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
