import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Send,
  Upload,
  RotateCcw,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import type {
  BillingState,
  ChecklistItem,
  ComputedBillSummary,
  SignOffParty,
  UploadedAttachment,
} from '../types/billing';
import { exportChecklistCsv } from '../utils/exportUtils';
import { InfoTooltip } from './InfoTooltip';

interface ChecklistsViewProps {
  state: BillingState;
  summary: ComputedBillSummary;
  onUpdateChecklistItem: (id: string, patch: Partial<ChecklistItem>) => void;
  onToggleSignOff: (role: SignOffParty['role']) => void;
  onSubmitBill: () => void;
  onReopenBill: () => void;
}

export function ChecklistsView({
  state,
  summary,
  onUpdateChecklistItem,
  onToggleSignOff,
  onSubmitBill,
  onReopenBill,
}: ChecklistsViewProps) {
  const [viewScope, setViewScope] = useState<'both' | 'HO' | 'PIU'>('both');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetRef = useRef<string | null>(null);

  const hoItems = state.checklists.filter((c) => c.scope === 'HO');
  const piuItems = state.checklists.filter((c) => c.scope === 'PIU');

  const isSubmitted =
    state.metadata.status === 'Submitted to HO' || state.metadata.status === 'Approved';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = uploadTargetRef.current;
    e.target.value = '';
    if (!file || !targetId) return;
    const attachment: UploadedAttachment = {
      name: file.name,
      sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      uploadedAt: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: '2-digit',
      }),
      type: 'checklist-doc',
    };
    onUpdateChecklistItem(targetId, { attachment, verified: true });
    uploadTargetRef.current = null;
  };

  const renderChecklistPanel = (
    title: string,
    subtitle: string,
    items: ChecklistItem[],
    verifiedCount: number
  ) => (
    <section className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
            <InfoTooltip
              meta={{
                title,
                source: 'Master',
                description: title.includes('HO')
                  ? 'Mandatory 6-document package submitted to Head Office with the quarterly chemical reimbursement bill (Form 27 A, Bill Sheet, Deductions, Received Sheet, Invoices, Rate Comparison).'
                  : '13-document audit archive retained at the PIU office, including monthly Alum/Lime/CL2 logs, daily jar tests, turbidity, pH logs, and GM PIU documents.',
              }}
            />
          </div>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <div className="text-xs font-mono tabular-nums font-semibold text-[#1E3A5F] shrink-0">
          {verifiedCount}/{items.length} verified
        </div>
      </div>

      {/* Hairline progress bar */}
      <div className="h-1 w-full bg-slate-100">
        <div
          className="h-full bg-[#1E3A5F] transition-all duration-300"
          style={{ width: `${items.length > 0 ? (verifiedCount / items.length) * 100 : 0}%` }}
        />
      </div>

      <div className="divide-y divide-slate-100">
        {items.map((item) => (
          <div key={item.id} className="px-4 py-3 hover:bg-slate-50/80 transition-colors">
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id={`chk-${item.id}`}
                checked={item.verified}
                onChange={(e) => onUpdateChecklistItem(item.id, { verified: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#1E3A5F]"
              />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <label
                    htmlFor={`chk-${item.id}`}
                    className={`text-xs font-semibold cursor-pointer ${
                      item.verified ? 'text-slate-900' : 'text-slate-700'
                    }`}
                  >
                    {item.sno}. {item.documentName}
                  </label>
                  {item.annexureCode !== '—' && (
                    <span className="font-mono text-[10px] text-slate-500 shrink-0">
                      {item.annexureCode}
                    </span>
                  )}
                </div>

                {item.subDetails && (
                  <div className="mt-1 flex flex-wrap gap-x-3 text-[11px] text-slate-500">
                    {item.subDetails.map((s) => (
                      <span key={s}>{s}</span>
                    ))}
                  </div>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={item.remarks}
                    placeholder="Add remark..."
                    aria-label={`Remark for ${item.scope} checklist item ${item.documentName}`}
                    onChange={(e) => onUpdateChecklistItem(item.id, { remarks: e.target.value })}
                    className="flex-1 min-w-[160px] text-[11px] text-slate-700 bg-slate-50 border border-slate-200 rounded px-2 py-1 focus:bg-white focus:border-slate-300"
                  />

                  <button
                    type="button"
                    onClick={() => {
                      uploadTargetRef.current = item.id;
                      fileInputRef.current?.click();
                    }}
                    className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded border transition-colors whitespace-nowrap shrink-0 ${
                      item.attachment
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {item.attachment ? (
                      <>
                        <FileText className="w-3 h-3" />
                        <span className="max-w-[110px] truncate">{item.attachment.name}</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-3 h-3" />
                        <span>Attach</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="px-4 py-2.5 bg-red-50/60 border-t border-red-100 text-[11px] font-medium text-red-700">
        Note: All documents must be signed by Firm Representative, SQC, and PIU officials.
      </div>
    </section>
  );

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
          <h1 className="text-lg font-bold tracking-tight text-slate-900">
            Document Checklists &amp; Sign-Off
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Verify required HO submission documents, PIU retention archives, and 3-party approvals
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-md">
            {([
              ['both', 'Both'],
              ['HO', `HO (${hoItems.length})`],
              ['PIU', `PIU (${piuItems.length})`],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setViewScope(key)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  viewScope === key
                    ? 'bg-[#1E3A5F] text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => exportChecklistCsv(state)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Submission Status Banner if Submitted */}
      {isSubmitted && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              Bill <strong>{state.metadata.billNo}</strong> submitted to HO
              {state.metadata.submittedAt ? ` on ${state.metadata.submittedAt}` : ''}.
            </span>
          </div>
          <button
            type="button"
            onClick={onReopenBill}
            className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-white border border-emerald-300 text-emerald-800 rounded-md hover:bg-emerald-100/60 w-fit"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reopen as Draft</span>
          </button>
        </div>
      )}

      {/* Dual Checklists Grid */}
      {(() => {
        const signOffCard = (
          <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#1E3A5F]" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Mandatory 3-Party Sign-Off &amp; Submission
                </h2>
                <InfoTooltip
                  meta={{
                    title: '3-Party Sign-Off Policy',
                    source: 'Master',
                    description:
                      'Per official HO/PIU annexure notes, all chemical billing documents must be signed by the Firm Representative, SQC, and PIU Official before final bill submission.',
                  }}
                />
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {summary.compliance.signOffsCompleted}/{summary.compliance.signOffsTotal} signatures
                completed
              </span>
            </div>

            <div className={`grid gap-3 ${viewScope === 'both' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'}`}>
              {state.signOffs.map((party) => (
                <div
                  key={party.role}
                  className={`p-3.5 rounded-md border flex items-center justify-between gap-3 ${
                    party.signed
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-slate-200 bg-slate-50/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900">{party.role}</div>
                    <div className="text-xs text-slate-700 mt-0.5 truncate">
                      {party.name} · <span className="text-slate-500">{party.designation}</span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                      {party.signed ? party.signedAt ?? 'Signed' : 'Pending signature'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleSignOff(party.role)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                      party.signed
                        ? 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                        : 'bg-[#1E3A5F] text-white border-[#1E3A5F] hover:bg-[#172E4D]'
                    }`}
                  >
                    {party.signed ? 'Revoke' : 'Sign Off'}
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-slate-200">
              <div className="text-xs text-slate-600 flex items-start gap-2">
                {!summary.compliance.isReadyToSubmit && !isSubmitted ? (
                  <>
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      Verify remaining HO items ({summary.compliance.hoVerified}/
                      {summary.compliance.hoTotal}) &amp; signatures (
                      {summary.compliance.signOffsCompleted}/{summary.compliance.signOffsTotal})
                      before final submission.
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>All HO checklist documents and approvals are verified.</span>
                  </>
                )}
              </div>

              <button
                type="button"
                disabled={isSubmitted}
                onClick={() => setConfirmOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A5F] hover:bg-[#172E4D] disabled:bg-slate-300 disabled:text-slate-500 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSubmitted ? 'Submitted to HO' : 'Submit Chemical Bill'}</span>
              </button>
            </div>
          </section>
        );

        if (viewScope === 'both') {
          return (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
              <div className="space-y-5">
                {renderChecklistPanel(
                  'Checklist to be Sent to HO',
                  'Mandatory Head Office reimbursement submission package',
                  hoItems,
                  summary.compliance.hoVerified
                )}
                {signOffCard}
              </div>
              {renderChecklistPanel(
                'Checklist to be Kept in PIU',
                'Retained at Project Implementation Unit for audit inspection',
                piuItems,
                summary.compliance.piuVerified
              )}
            </div>
          );
        }

        return (
          <div className="space-y-5">
            {viewScope === 'HO'
              ? renderChecklistPanel(
                  'Checklist to be Sent to HO',
                  'Mandatory Head Office reimbursement submission package',
                  hoItems,
                  summary.compliance.hoVerified
                )
              : renderChecklistPanel(
                  'Checklist to be Kept in PIU',
                  'Retained at Project Implementation Unit for audit inspection',
                  piuItems,
                  summary.compliance.piuVerified
                )}
            {signOffCard}
          </div>
        );
      })()}

      {/* Submission Confirmation Modal (matching meeting transcript requirement) */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-confirm-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmOpen(false);
          }}
        >
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 id="submit-confirm-title" className="text-sm font-semibold text-slate-900">
                Confirm Chemical Bill Submission
              </h2>
            </div>
            <div className="p-5 space-y-3 text-xs text-slate-600 leading-relaxed">
              <p className="text-slate-900 font-medium text-sm">
                Are you sure you want to submit this chemical reimbursement bill?
              </p>
              <p className="font-mono text-[11px] bg-slate-50 border border-slate-200 rounded p-2.5 text-slate-800">
                RA Bill: {state.metadata.billNo}
                <br />
                HO Docs Verified: {summary.compliance.hoVerified}/{summary.compliance.hoTotal}
                <br />
                Sign-Offs: {summary.compliance.signOffsCompleted}/
                {summary.compliance.signOffsTotal}
              </p>
              {!summary.compliance.isReadyToSubmit && (
                <p className="text-amber-800 bg-amber-50 border border-amber-200 rounded p-2.5">
                  Note: Some HO checklist items or signatures are still marked pending. Submitting
                  now records a provisional wireframe submission.
                </p>
              )}
            </div>
            <div className="flex justify-end gap-2 px-5 py-3 bg-slate-50 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onSubmitBill();
                  setConfirmOpen(false);
                }}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-[#1E3A5F] hover:bg-[#172E4D] rounded-md"
              >
                Yes, Submit Bill
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
