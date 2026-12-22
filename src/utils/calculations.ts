import type {
  AcceptedRateResult,
  BillingState,
  ChemicalBillingBreakdown,
  ChemicalType,
  ComputedBillSummary,
  ComputedChlorineRow,
  ComputedChlorineSummary,
  ComputedDailyRow,
  ComputedDailySummary,
  DailyChemicalEntry,
  DailyChlorineEntry,
  FifoSlab,
  RateBatchLot,
  RateSource,
  ReceivedChemicalEntry,
} from '../types/billing';

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function round3(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

/**
 * Formula from Annexures C1 & C3:
 * Total Consumed (Kg) = Water Drawn (KL) * Dosing (PPM) / 1000
 */
export function calculateSingleDosingConsumption(
  waterKl: number,
  ppm: number
): number {
  if (!Number.isFinite(waterKl) || !Number.isFinite(ppm) || waterKl <= 0 || ppm <= 0) {
    return 0;
  }
  return round3((waterKl * ppm) / 1000);
}

/**
 * Formula from Annexure C2 (Chlorine Daily Consumption Report):
 * Pre CL2 (Kg) = Raw Water (KL) * Pre Dosing (ppm) / 1000
 * Post CL2 (Kg) = Clear Water (KL) * Post Dosing (ppm) / 1000
 * Total CL2 = Pre + Post
 */
export function calculateChlorineConsumption(
  rawWaterKl: number,
  preDosingPpm: number,
  clearWaterKl: number,
  postDosingPpm: number
): { preKg: number; postKg: number; totalKg: number } {
  const preKg = calculateSingleDosingConsumption(rawWaterKl, preDosingPpm);
  const postKg = calculateSingleDosingConsumption(clearWaterKl, postDosingPpm);
  return {
    preKg,
    postKg,
    totalKg: round3(preKg + postKg),
  };
}

/**
 * Compute running stock balance series for Alum or Lime.
 * Row 1: Opening Stock + Stock Added - Consumed
 * Row N: Previous Balance + Stock Added - Consumed
 */
export function computeDailySeries(
  entries: DailyChemicalEntry[],
  openingStockKg: number
): ComputedDailySummary {
  let balance = openingStockKg;
  let totalRawWaterKl = 0;
  let totalConsumedKg = 0;
  let totalStockAddedKg = 0;
  let jarTestUploadedCount = 0;

  const rows: ComputedDailyRow[] = entries.map((entry) => {
    const consumedKg = calculateSingleDosingConsumption(entry.rawWaterKl, entry.dosingPpm);
    balance = round3(balance + (entry.stockAddedKg || 0) - consumedKg);
    totalRawWaterKl += entry.rawWaterKl || 0;
    totalConsumedKg += consumedKg;
    totalStockAddedKg += entry.stockAddedKg || 0;
    if (entry.jarTestReport) {
      jarTestUploadedCount += 1;
    }
    return {
      ...entry,
      consumedKg,
      balanceKg: balance,
    };
  });

  return {
    rows,
    totalRawWaterKl: round3(totalRawWaterKl),
    totalConsumedKg: round3(totalConsumedKg),
    totalStockAddedKg: round3(totalStockAddedKg),
    closingStockKg: round3(balance),
    jarTestUploadedCount,
  };
}

/**
 * Compute running stock balance series for Chlorine (Pre + Post chlorination).
 */
export function computeChlorineSeries(
  entries: DailyChlorineEntry[],
  openingStockKg: number
): ComputedChlorineSummary {
  let balance = openingStockKg;
  let totalRawWaterKl = 0;
  let totalClearWaterKl = 0;
  let totalPreConsumedKg = 0;
  let totalPostConsumedKg = 0;
  let totalConsumedKg = 0;
  let totalStockAddedKg = 0;
  let geotagCount = 0;

  const rows: ComputedChlorineRow[] = entries.map((entry) => {
    const { preKg, postKg, totalKg } = calculateChlorineConsumption(
      entry.rawWaterKl,
      entry.preDosingPpm,
      entry.clearWaterKl,
      entry.postDosingPpm
    );
    balance = round3(balance + (entry.stockAddedKg || 0) - totalKg);
    totalRawWaterKl += entry.rawWaterKl || 0;
    totalClearWaterKl += entry.clearWaterKl || 0;
    totalPreConsumedKg += preKg;
    totalPostConsumedKg += postKg;
    totalConsumedKg += totalKg;
    totalStockAddedKg += entry.stockAddedKg || 0;
    if (entry.geotagPhoto) {
      geotagCount += 1;
    }
    return {
      ...entry,
      preConsumedKg: preKg,
      postConsumedKg: postKg,
      totalConsumedKg: totalKg,
      balanceKg: balance,
    };
  });

  return {
    rows,
    totalRawWaterKl: round2(totalRawWaterKl),
    totalClearWaterKl: round2(totalClearWaterKl),
    totalPreConsumedKg: round3(totalPreConsumedKg),
    totalPostConsumedKg: round3(totalPostConsumedKg),
    totalConsumedKg: round3(totalConsumedKg),
    totalStockAddedKg: round3(totalStockAddedKg),
    closingStockKg: round3(balance),
    geotagCount,
  };
}

/**
 * Annexure C4 Rate Comparison rule:
 * Recommended / Accepted Rate = Lowest positive rate among DGS&D, MPLUN, and Firm Invoice.
 */
export function getAcceptedRate(
  dgsdRate: number | null,
  mplunRate: number | null,
  firmRate: number | null
): AcceptedRateResult {
  const candidates: Array<{ source: RateSource; rate: number }> = [];
  if (dgsdRate !== null && Number.isFinite(dgsdRate) && dgsdRate > 0) {
    candidates.push({ source: 'DGS&D', rate: dgsdRate });
  }
  if (mplunRate !== null && Number.isFinite(mplunRate) && mplunRate > 0) {
    candidates.push({ source: 'MPLUN', rate: mplunRate });
  }
  if (firmRate !== null && Number.isFinite(firmRate) && firmRate > 0) {
    candidates.push({ source: 'Firm Invoice', rate: firmRate });
  }
  if (candidates.length === 0) {
    return { rate: 0, source: 'None' };
  }
  candidates.sort((a, b) => a.rate - b.rate);
  return candidates[0];
}

/**
 * Calculate weighted average rate for Received Chemical Sheet entries.
 */
export function computeReceivedWeightedAverage(entries: ReceivedChemicalEntry[]): {
  totalQtyKg: number;
  totalValue: number;
  weightedAverageRate: number;
} {
  let totalQtyKg = 0;
  let totalValue = 0;
  for (const e of entries) {
    const qty = Math.max(0, e.qtyKg || 0);
    const rate = Math.max(0, e.invoiceRate || 0);
    totalQtyKg += qty;
    totalValue += qty * rate;
  }
  return {
    totalQtyKg: round2(totalQtyKg),
    totalValue: round2(totalValue),
    weightedAverageRate: totalQtyKg > 0 ? round2(totalValue / totalQtyKg) : 0,
  };
}

/**
 * Formula from Chemical Consumption Bill Sheet:
 * Col 4 = OHT supplied / allowableLossFactor (default 0.85)
 * Col 5 (Excess raw water withdrawn) = Max(0, Col 3 - Col 4)
 */
export function computeExcessRawWater(
  emfIntakeKl: number,
  col4WithLossesKl: number
): { excessRawWaterKl: number; excessRatio: number } {
  const excessRawWaterKl = Math.max(0, round2(emfIntakeKl - col4WithLossesKl));
  const excessRatio = emfIntakeKl > 0 ? excessRawWaterKl / emfIntakeKl : 0;
  return { excessRawWaterKl, excessRatio };
}

/**
 * Build chronological FIFO rate lots for each chemical from Opening Stock + Received invoices.
 */
export function buildRateLots(state: BillingState): RateBatchLot[] {
  const lots: RateBatchLot[] = [];
  const chemicals: ChemicalType[] = ['alum', 'lime', 'chlorine'];

  for (const chem of chemicals) {
    const op = state.openingStock[chem];
    lots.push({
      id: `opening-${chem}`,
      chemical: chem,
      period: 'Apr-26',
      lotLabel: 'Opening Stock (Prev Qtr Closing)',
      isOpeningStock: true,
      dgsdRate: op.dgsdRate,
      mplunRate: op.mplunRate,
      firmRate: op.firmRate,
      validForStockKg: op.qtyKg,
    });

    const receipts = state.received.filter((r) => r.chemical === chem);
    receipts.forEach((r, idx) => {
      lots.push({
        id: r.id,
        chemical: chem,
        period: r.month,
        lotLabel: `Batch ${idx + 1} (${r.invoiceNo})`,
        isOpeningStock: false,
        dgsdRate: r.dgsdRate,
        mplunRate: r.mplunRate,
        firmRate: r.invoiceRate,
        validForStockKg: r.qtyKg,
        invoiceNo: r.invoiceNo,
        receivingDate: r.receivingDate,
      });
    });
  }

  return lots;
}

/**
 * Allocate total chemical consumption across FIFO stock lots, computing slab gross,
 * excess-water deduction ((Col 5 / Col 3) * Gross), net payable, and weighted avg rate.
 */
export function allocateFifoSlabs(
  actualConsumptionKg: number,
  lots: RateBatchLot[],
  excessRatio: number
): {
  slabs: FifoSlab[];
  grossAmount: number;
  deductionAmount: number;
  netAmount: number;
  weightedAvgRate: number;
  unallocatedQtyKg: number;
} {
  let remainingToAllocate = Math.max(0, round3(actualConsumptionKg));
  const slabs: FifoSlab[] = [];
  let totalGross = 0;
  let totalDeduction = 0;
  let totalNet = 0;
  let totalAllocatedQty = 0;

  for (const lot of lots) {
    const accepted = getAcceptedRate(lot.dgsdRate, lot.mplunRate, lot.firmRate);
    const availableQtyKg = Math.max(0, lot.validForStockKg || 0);
    const eligibleQtyKg = round2(Math.min(remainingToAllocate, availableQtyKg));
    remainingToAllocate = round3(Math.max(0, remainingToAllocate - eligibleQtyKg));
    const remainingQtyKg = round2(Math.max(0, availableQtyKg - eligibleQtyKg));

    const grossAmount = round2(eligibleQtyKg * accepted.rate);
    const deductionAmount = round2(excessRatio * grossAmount);
    const netAmount = round2(grossAmount - deductionAmount);

    totalAllocatedQty += eligibleQtyKg;
    totalGross += grossAmount;
    totalDeduction += deductionAmount;
    totalNet += netAmount;

    slabs.push({
      lotId: lot.id,
      lotLabel: lot.lotLabel,
      period: lot.period,
      invoiceNo: lot.invoiceNo,
      availableQtyKg: round2(availableQtyKg),
      eligibleQtyKg,
      remainingQtyKg,
      rate: accepted.rate,
      rateSource: accepted.source,
      grossAmount,
      deductionAmount,
      netAmount,
    });
  }

  return {
    slabs,
    grossAmount: round2(totalGross),
    deductionAmount: round2(totalDeduction),
    netAmount: round2(totalNet),
    weightedAvgRate: totalAllocatedQty > 0 ? round2(totalGross / totalAllocatedQty) : 0,
    unallocatedQtyKg: round2(remainingToAllocate),
  };
}

/**
 * Master reactive computation for the entire Chemical Billing Module.
 */
export function computeBillSummary(state: BillingState): ComputedBillSummary {
  const alumSummary = computeDailySeries(state.alumDaily, state.openingStock.alum.qtyKg);
  const limeSummary = computeDailySeries(state.limeDaily, state.openingStock.lime.qtyKg);
  const chlorineSummary = computeChlorineSeries(
    state.chlorineDaily,
    state.openingStock.chlorine.qtyKg
  );

  // Col 3: Actual water supplied from intake as per EMF reading (in KL)
  const emfIntakeKl = state.metadata.useManualIntakeOverride
    ? round2(state.metadata.manualIntakeEmfKl)
    : round2(chlorineSummary.totalRawWaterKl);

  // Col 4: Water supplied to all OHTs including allowable losses till Intake (Raw / 0.85)
  const lossFactor =
    state.metadata.allowableLossFactor > 0 && state.metadata.allowableLossFactor <= 1
      ? state.metadata.allowableLossFactor
      : 0.85;
  const ohtSuppliedWithLossesKl = state.metadata.useManualOhtOverride
    ? round2(state.metadata.manualCol4WithLossesKl)
    : round2(state.metadata.ohtSuppliedRawKl / lossFactor);

  // Col 5: Excess raw water withdrawn = Max(0, Col 3 - Col 4)
  const { excessRawWaterKl, excessRatio } = computeExcessRawWater(
    emfIntakeKl,
    ohtSuppliedWithLossesKl
  );

  const rateLots = buildRateLots(state);

  const buildBreakdown = (
    chem: ChemicalType,
    label: string,
    actualConsumptionKg: number,
    receivedStockKg: number,
    closingStockKg: number
  ): ChemicalBillingBreakdown => {
    const chemLots = rateLots.filter((l) => l.chemical === chem);
    const allocated = allocateFifoSlabs(actualConsumptionKg, chemLots, excessRatio);
    return {
      chemical: chem,
      label,
      openingStockKg: round2(state.openingStock[chem].qtyKg),
      receivedStockKg: round2(receivedStockKg),
      actualConsumptionKg: round2(actualConsumptionKg),
      closingStockKg: round2(closingStockKg),
      ...allocated,
    };
  };

  const alum = buildBreakdown(
    'alum',
    'Alum',
    alumSummary.totalConsumedKg,
    alumSummary.totalStockAddedKg,
    alumSummary.closingStockKg
  );
  const lime = buildBreakdown(
    'lime',
    'Lime',
    limeSummary.totalConsumedKg,
    limeSummary.totalStockAddedKg,
    limeSummary.closingStockKg
  );
  const chlorine = buildBreakdown(
    'chlorine',
    'Chlorine',
    chlorineSummary.totalConsumedKg,
    chlorineSummary.totalStockAddedKg,
    chlorineSummary.closingStockKg
  );

  const totalGrossAmount = round2(alum.grossAmount + lime.grossAmount + chlorine.grossAmount);
  const totalDeductionAmount = round2(
    alum.deductionAmount + lime.deductionAmount + chlorine.deductionAmount
  );
  const netExclGst = round2(totalGrossAmount - totalDeductionAmount);
  const gstAmount = round2((netExclGst * Math.max(0, state.metadata.gstPercent)) / 100);
  const netInclGst = round2(netExclGst + gstAmount);

  const months: Array<'Apr-26' | 'May-26' | 'Jun-26'> = ['Apr-26', 'May-26', 'Jun-26'];
  const monthLabels: Record<'Apr-26' | 'May-26' | 'Jun-26', string> = {
    'Apr-26': 'April 2026',
    'May-26': 'May 2026',
    'Jun-26': 'June 2026',
  };

  const monthlySeries = months.map((m) => ({
    month: m,
    label: monthLabels[m],
    rawWaterKl: round2(
      alumSummary.rows.filter((r) => r.month === m).reduce((s, r) => s + r.rawWaterKl, 0)
    ),
    alumKg: round2(
      alumSummary.rows.filter((r) => r.month === m).reduce((s, r) => s + r.consumedKg, 0)
    ),
    limeKg: round2(
      limeSummary.rows.filter((r) => r.month === m).reduce((s, r) => s + r.consumedKg, 0)
    ),
    chlorineKg: round2(
      chlorineSummary.rows.filter((r) => r.month === m).reduce((s, r) => s + r.totalConsumedKg, 0)
    ),
  }));

  const hoItems = state.checklists.filter((c) => c.scope === 'HO');
  const piuItems = state.checklists.filter((c) => c.scope === 'PIU');
  const hoVerified = hoItems.filter((c) => c.verified).length;
  const piuVerified = piuItems.filter((c) => c.verified).length;
  const signOffsCompleted = state.signOffs.filter((s) => s.signed).length;

  return {
    emfIntakeKl,
    ohtSuppliedWithLossesKl,
    excessRawWaterKl,
    excessRatio,
    alum,
    lime,
    chlorine,
    totalGrossAmount,
    totalDeductionAmount,
    netExclGst,
    gstAmount,
    netInclGst,
    alumSummary,
    limeSummary,
    chlorineSummary,
    rateLots,
    monthlySeries,
    compliance: {
      hoTotal: hoItems.length,
      hoVerified,
      piuTotal: piuItems.length,
      piuVerified,
      signOffsCompleted,
      signOffsTotal: state.signOffs.length,
      isReadyToSubmit:
        hoVerified === hoItems.length && signOffsCompleted === state.signOffs.length,
    },
  };
}

export function formatINR(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatNumber(value: number, decimals = 2): string {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}
