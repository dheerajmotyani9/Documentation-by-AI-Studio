import type { BillingState, ComputedBillSummary } from '../types/billing';
import { getAcceptedRate, round2 } from './calculations';

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeHtml(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeFilePrefix(billNo: string): string {
  return billNo.replace(/[^a-zA-Z0-9_-]+/g, '_');
}

export function exportBillSheetCsv(state: BillingState, summary: ComputedBillSummary): void {
  const rows: Array<Array<string | number>> = [
    ['Chemical Consumption Bill Sheet'],
    ['PIU Name', state.metadata.piuName, 'Scheme Name', state.metadata.schemeName],
    ['Chemical RA Bill No', state.metadata.billNo, 'Duration', `${state.metadata.periodFrom} to ${state.metadata.periodTo}`],
    ['Financial Year', state.metadata.financialYear, 'Status', state.metadata.status],
    [],
    [
      'Chemical',
      'Slab / Lot',
      'Period',
      'Eligible Qty (Kg)',
      'Rate Source',
      'Accepted Rate (Rs/Kg)',
      'Gross Amount (Rs)',
      'Excess Water Deduction (Rs)',
      'Net Payable (Rs)',
    ],
  ];

  for (const b of [summary.alum, summary.lime, summary.chlorine]) {
    b.slabs.forEach((s) => {
      rows.push([
        b.label,
        s.lotLabel,
        s.period,
        s.eligibleQtyKg,
        s.rateSource,
        s.rate,
        s.grossAmount,
        s.deductionAmount,
        s.netAmount,
      ]);
    });
    rows.push([
      `${b.label} Total`,
      '',
      '',
      b.actualConsumptionKg,
      'Weighted Avg',
      b.weightedAvgRate,
      b.grossAmount,
      b.deductionAmount,
      b.netAmount,
    ]);
  }

  rows.push([]);
  rows.push(['Intake EMF Reading (KL)', summary.emfIntakeKl]);
  rows.push(['OHT Supplied incl. Allowable Losses (KL)', summary.ohtSuppliedWithLossesKl]);
  rows.push(['Excess Raw Water Withdrawn (KL)', summary.excessRawWaterKl]);
  rows.push(['Gross Amount (Rs)', summary.totalGrossAmount]);
  rows.push(['Amount to be Deducted (Rs)', summary.totalDeductionAmount]);
  rows.push(['Net Payable Excl. GST (Rs)', summary.netExclGst]);
  rows.push([`Add GST (${state.metadata.gstPercent}%) (Rs)`, summary.gstAmount]);
  rows.push(['Net Payable Incl. GST (Rs)', summary.netInclGst]);

  const csv = rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  triggerDownload(csv, `${safeFilePrefix(state.metadata.billNo)}_BillSheet.csv`, 'text/csv;charset=utf-8;');
}

export function exportDailyLogCsv(
  state: BillingState,
  summary: ComputedBillSummary,
  chemical: 'alum' | 'lime' | 'chlorine'
): void {
  const prefix = safeFilePrefix(state.metadata.billNo);
  if (chemical === 'chlorine') {
    const header = [
      'S.No.',
      'Date',
      'Raw Water (KL)',
      'Pre Dosing (ppm)',
      'Pre CL2 Consumed (Kg)',
      'Clear Water (KL)',
      'Post Dosing (ppm)',
      'Post CL2 Consumed (Kg)',
      'Total Consumed (Kg)',
      'Balance Stock (Kg)',
      'Stock Added (Kg)',
      'Remarks',
    ];
    const body = summary.chlorineSummary.rows.map((r) => [
      r.sno,
      r.date,
      r.rawWaterKl,
      r.preDosingPpm,
      r.preConsumedKg,
      r.clearWaterKl,
      r.postDosingPpm,
      r.postConsumedKg,
      r.totalConsumedKg,
      r.balanceKg,
      r.stockAddedKg,
      r.remarks,
    ]);
    const totalRow = [
      'TOTAL',
      '',
      summary.chlorineSummary.totalRawWaterKl,
      '',
      summary.chlorineSummary.totalPreConsumedKg,
      summary.chlorineSummary.totalClearWaterKl,
      '',
      summary.chlorineSummary.totalPostConsumedKg,
      summary.chlorineSummary.totalConsumedKg,
      summary.chlorineSummary.closingStockKg,
      summary.chlorineSummary.totalStockAddedKg,
      '',
    ];
    const csv = [header, ...body, totalRow].map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
    triggerDownload(csv, `${prefix}_Chlorine_Daily_C2.csv`, 'text/csv;charset=utf-8;');
    return;
  }

  const ds = chemical === 'alum' ? summary.alumSummary : summary.limeSummary;
  const header = [
    'S.No.',
    'Date',
    'Raw Water Drawn (KL)',
    `${chemical === 'alum' ? 'Alum' : 'Lime'} Dosing (PPM)`,
    'Total Consumed (Kg)',
    'Balance Stock (Kg)',
    'Stock Added (Kg)',
    'Jar Test Uploaded',
    'Remarks',
  ];
  const body = ds.rows.map((r) => [
    r.sno,
    r.date,
    r.rawWaterKl,
    r.dosingPpm,
    r.consumedKg,
    r.balanceKg,
    r.stockAddedKg,
    r.jarTestReport ? r.jarTestReport.name : 'No',
    r.remarks,
  ]);
  const totalRow = [
    'TOTAL',
    '',
    ds.totalRawWaterKl,
    '',
    ds.totalConsumedKg,
    ds.closingStockKg,
    ds.totalStockAddedKg,
    `${ds.jarTestUploadedCount} files`,
    '',
  ];
  const properCsv = [header, ...body, totalRow].map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  triggerDownload(
    properCsv,
    `${prefix}_${chemical === 'alum' ? 'Alum_Daily_C1' : 'Lime_Daily_C3'}.csv`,
    'text/csv;charset=utf-8;'
  );
}

export function exportRateComparisonCsv(state: BillingState, summary: ComputedBillSummary): void {
  const header = [
    'Chemical',
    'Period',
    'Batch / Lot',
    'DGS&D Rate (Rs/Kg)',
    'MPLUN Rate (Rs/Kg)',
    'Firm Invoice Rate (Rs/Kg)',
    'Accepted Rate (Rs/Kg)',
    'Accepted Source',
    'Valid For Stock (Kg)',
  ];
  const body = summary.rateLots.map((lot) => {
    const acc = getAcceptedRate(lot.dgsdRate, lot.mplunRate, lot.firmRate);
    return [
      lot.chemical.toUpperCase(),
      lot.period,
      lot.lotLabel,
      lot.dgsdRate ?? '',
      lot.mplunRate ?? '',
      lot.firmRate ?? '',
      acc.rate,
      acc.source,
      lot.validForStockKg,
    ];
  });
  const csv = [header, ...body].map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  triggerDownload(csv, `${safeFilePrefix(state.metadata.billNo)}_RateComparison.csv`, 'text/csv;charset=utf-8;');
}

export function exportReceivedCsv(state: BillingState): void {
  const header = [
    'Chemical',
    'Supplier Name',
    'Receiving Date',
    'Invoice No',
    'Qty (Kg)',
    'Invoice Rate (Rs/Kg)',
    'Invoice Value (Rs)',
    'PDF Attachment',
  ];
  const body = state.received.map((r) => [
    r.chemical.toUpperCase(),
    r.supplierName,
    r.receivingDate,
    r.invoiceNo,
    r.qtyKg,
    r.invoiceRate,
    round2(r.qtyKg * r.invoiceRate),
    r.invoicePdf ? r.invoicePdf.name : '',
  ]);
  const csv = [header, ...body].map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  triggerDownload(csv, `${safeFilePrefix(state.metadata.billNo)}_ReceivedChemicals.csv`, 'text/csv;charset=utf-8;');
}

export function exportChecklistCsv(state: BillingState): void {
  const header = [
    'Scope',
    'S.No.',
    'Document Name',
    'Annexure',
    'Required',
    'Verified',
    'Attachment',
    'Remarks',
  ];
  const body = state.checklists.map((c) => [
    c.scope,
    c.sno,
    c.documentName,
    c.annexureCode,
    c.required ? 'Yes' : 'Optional',
    c.verified ? 'Verified' : 'Pending',
    c.attachment ? c.attachment.name : '',
    c.remarks,
  ]);
  const signRows = [
    [],
    ['Sign-Off Role', 'Official Name', 'Designation', 'Status', 'Timestamp'],
    ...state.signOffs.map((s) => [s.role, s.name, s.designation, s.signed ? 'Signed' : 'Pending', s.signedAt ?? '']),
  ];
  const csv = [header, ...body, ...signRows].map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  triggerDownload(csv, `${safeFilePrefix(state.metadata.billNo)}_Checklists.csv`, 'text/csv;charset=utf-8;');
}

/**
 * Generates a formatted Excel-compatible (.xls) multi-section workbook matching the official annexure sheets.
 */
export function exportFullExcelWorkbook(state: BillingState, summary: ComputedBillSummary): void {
  const m = state.metadata;
  const chemRows = [summary.alum, summary.lime, summary.chlorine]
    .map(
      (b) => `
      <tr style="background:#f1f5f9;font-weight:bold;">
        <td colspan="9">${escapeHtml(b.label)} — Opening: ${b.openingStockKg} kg | Received: ${b.receivedStockKg} kg | Consumed: ${b.actualConsumptionKg} kg | Closing: ${b.closingStockKg} kg</td>
      </tr>
      ${b.slabs
        .map(
          (s) => `
        <tr>
          <td>${escapeHtml(b.label)}</td>
          <td>${escapeHtml(s.lotLabel)}</td>
          <td>${escapeHtml(s.period)}</td>
          <td style="text-align:right;">${s.eligibleQtyKg.toFixed(2)}</td>
          <td>${escapeHtml(s.rateSource)}</td>
          <td style="text-align:right;">${s.rate.toFixed(2)}</td>
          <td style="text-align:right;">${s.grossAmount.toFixed(2)}</td>
          <td style="text-align:right;">${s.deductionAmount.toFixed(2)}</td>
          <td style="text-align:right;">${s.netAmount.toFixed(2)}</td>
        </tr>`
        )
        .join('')}
      <tr style="font-weight:bold;background:#eef2f7;">
        <td colspan="3">${escapeHtml(b.label)} Subtotal (Weighted Avg: Rs.${b.weightedAvgRate.toFixed(2)}/kg)</td>
        <td style="text-align:right;">${b.actualConsumptionKg.toFixed(2)}</td>
        <td colspan="2"></td>
        <td style="text-align:right;">${b.grossAmount.toFixed(2)}</td>
        <td style="text-align:right;">${b.deductionAmount.toFixed(2)}</td>
        <td style="text-align:right;">${b.netAmount.toFixed(2)}</td>
      </tr>`
    )
    .join('');

  const rateRows = summary.rateLots
    .map((l) => {
      const acc = getAcceptedRate(l.dgsdRate, l.mplunRate, l.firmRate);
      return `<tr>
        <td>${escapeHtml(l.chemical.toUpperCase())}</td>
        <td>${escapeHtml(l.period)}</td>
        <td>${escapeHtml(l.lotLabel)}</td>
        <td style="text-align:right;">${l.dgsdRate ?? '-'}</td>
        <td style="text-align:right;">${l.mplunRate ?? '-'}</td>
        <td style="text-align:right;">${l.firmRate ?? '-'}</td>
        <td style="text-align:right;font-weight:bold;">${acc.rate.toFixed(2)} (${escapeHtml(acc.source)})</td>
        <td style="text-align:right;">${l.validForStockKg.toFixed(2)}</td>
      </tr>`;
    })
    .join('');

  const checklistRows = state.checklists
    .map(
      (c) => `<tr>
        <td>${escapeHtml(c.scope)}</td>
        <td>${c.sno}</td>
        <td>${escapeHtml(c.documentName)}</td>
        <td>${escapeHtml(c.annexureCode)}</td>
        <td>${c.verified ? 'Verified' : 'Pending'}</td>
        <td>${escapeHtml(c.remarks)}</td>
      </tr>`
    )
    .join('');

  const html = `
  <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
    <head>
      <meta charset="UTF-8" />
      <style>
        table { border-collapse: collapse; margin-bottom: 24px; font-family: Arial, sans-serif; font-size: 11px; }
        th, td { border: 1px solid #94a3b8; padding: 5px 8px; }
        th { background: #1e3a5f; color: #ffffff; text-align: left; }
        h2 { font-family: Arial, sans-serif; color: #0f172a; margin: 18px 0 6px; font-size: 14px; }
      </style>
    </head>
    <body>
      <h2>Chemical Consumption Bill Pack — ${escapeHtml(m.billNo)}</h2>
      <table>
        <tr><th>PIU Name</th><td>${escapeHtml(m.piuName)}</td><th>Scheme Name</th><td>${escapeHtml(m.schemeName)}</td></tr>
        <tr><th>Period</th><td>${escapeHtml(m.periodFrom)} to ${escapeHtml(m.periodTo)} (${escapeHtml(m.durationLabel)})</td><th>Financial Year</th><td>${escapeHtml(m.financialYear)}</td></tr>
        <tr><th>O&amp;M Firm</th><td>${escapeHtml(m.firmName)}</td><th>Status</th><td>${escapeHtml(m.status)}</td></tr>
      </table>

      <h2>1. Chemical Consumption Bill Sheet (FIFO Slabs &amp; Deductions)</h2>
      <table>
        <tr>
          <th>Chemical</th><th>Slab / Lot</th><th>Period</th><th>Eligible Qty (Kg)</th>
          <th>Rate Source</th><th>Accepted Rate (Rs/Kg)</th><th>Gross (Rs)</th><th>Deduction (Rs)</th><th>Net Payable (Rs)</th>
        </tr>
        ${chemRows}
        <tr style="font-weight:bold;"><td colspan="6">Gross Amount (Rs)</td><td colspan="3" style="text-align:right;">${summary.totalGrossAmount.toFixed(2)}</td></tr>
        <tr style="font-weight:bold;"><td colspan="6">Excess Raw Water Deduction (${summary.excessRawWaterKl.toFixed(2)} KL / ${summary.emfIntakeKl.toFixed(2)} KL)</td><td colspan="3" style="text-align:right;">${summary.totalDeductionAmount.toFixed(2)}</td></tr>
        <tr style="font-weight:bold;"><td colspan="6">Net Payable Excluding GST (Rs)</td><td colspan="3" style="text-align:right;">${summary.netExclGst.toFixed(2)}</td></tr>
        <tr style="font-weight:bold;"><td colspan="6">Add GST @ ${m.gstPercent}% (Rs)</td><td colspan="3" style="text-align:right;">${summary.gstAmount.toFixed(2)}</td></tr>
        <tr style="font-weight:bold;background:#dbeafe;"><td colspan="6">Net Payable Including GST (Rs)</td><td colspan="3" style="text-align:right;">${summary.netInclGst.toFixed(2)}</td></tr>
      </table>

      <h2>2. Annexure C4 — Rate Comparison Sheet of Chemicals</h2>
      <table>
        <tr>
          <th>Chemical</th><th>Period</th><th>Lot</th><th>DGS&amp;D</th><th>MPLUN</th><th>Firm Invoice</th><th>Accepted Rate</th><th>Valid Stock (Kg)</th>
        </tr>
        ${rateRows}
      </table>

      <h2>3. HO &amp; PIU Document Checklists</h2>
      <table>
        <tr><th>Scope</th><th>S.No.</th><th>Document Name</th><th>Annexure</th><th>Status</th><th>Remarks</th></tr>
        ${checklistRows}
      </table>

      <p style="font-family:Arial,sans-serif;font-size:11px;color:#b91c1c;">
        Note: All documents must be signed by Firm Representative, SQC, and PIU Officials.
      </p>
    </body>
  </html>`;

  triggerDownload(
    html,
    `${safeFilePrefix(m.billNo)}_FullPack.xls`,
    'application/vnd.ms-excel;charset=utf-8;'
  );
}

export function exportJsonSnapshot(state: BillingState, summary: ComputedBillSummary): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    metadata: state.metadata,
    totals: {
      emfIntakeKl: summary.emfIntakeKl,
      ohtSuppliedWithLossesKl: summary.ohtSuppliedWithLossesKl,
      excessRawWaterKl: summary.excessRawWaterKl,
      grossAmount: summary.totalGrossAmount,
      deductionAmount: summary.totalDeductionAmount,
      netExclGst: summary.netExclGst,
      gstAmount: summary.gstAmount,
      netInclGst: summary.netInclGst,
    },
    openingStock: state.openingStock,
    received: state.received,
    checklists: state.checklists,
    signOffs: state.signOffs,
  };
  triggerDownload(
    JSON.stringify(payload, null, 2),
    `${safeFilePrefix(state.metadata.billNo)}_Snapshot.json`,
    'application/json;charset=utf-8;'
  );
}
