export type ChemicalType = 'alum' | 'lime' | 'chlorine';

export type RateSource = 'DGS&D' | 'MPLUN' | 'Firm Invoice' | 'None';

export type BillingTab =
  | 'dashboard'
  | 'bill-sheet'
  | 'daily-logs'
  | 'received'
  | 'rate-comparison'
  | 'checklists';

export type BillStatus = 'Draft' | 'Pending Sign-Off' | 'Submitted to HO' | 'Approved';

export type MonthFilter = 'all' | 'Apr-26' | 'May-26' | 'Jun-26';

export interface UploadedAttachment {
  name: string;
  sizeLabel: string;
  uploadedAt: string;
  type: 'jar-test' | 'invoice-pdf' | 'geotag-photo' | 'checklist-doc';
}

export interface BillMetadata {
  piuName: string;
  schemeName: string;
  billNo: string;
  durationLabel: string;
  periodFrom: string;
  periodTo: string;
  financialYear: string;
  firmName: string;
  gstPercent: number;
  allowableLossFactor: number; // default 0.85 (15% allowable losses till Intake)
  // Intake EMF Reading (Col 3) comes from sum of daily raw water drawn (or can be overridden)
  useManualIntakeOverride: boolean;
  manualIntakeEmfKl: number;
  // OHT water supplied including bulk water (before /0.85 division)
  ohtSuppliedRawKl: number;
  // Optional direct Col 4 override in case operator enters post-loss value
  useManualOhtOverride: boolean;
  manualCol4WithLossesKl: number;
  status: BillStatus;
  submittedAt?: string;
}

export interface OpeningStock {
  qtyKg: number;
  ratePerKg: number;
  dgsdRate: number | null;
  mplunRate: number | null;
  firmRate: number | null;
  previousQuarterNote: string;
  taxInvoice?: UploadedAttachment;
}

export interface DailyChemicalEntry {
  id: string;
  sno: number;
  date: string; // e.g., "1-Apr-26"
  month: 'Apr-26' | 'May-26' | 'Jun-26';
  rawWaterKl: number;
  dosingPpm: number;
  stockAddedKg: number;
  remarks: string;
  jarTestReport?: UploadedAttachment;
  purchaseInvoice?: UploadedAttachment;
}

export interface DailyChlorineEntry {
  id: string;
  sno: number;
  date: string;
  month: 'Apr-26' | 'May-26' | 'Jun-26';
  rawWaterKl: number;
  preDosingPpm: number;
  clearWaterKl: number;
  postDosingPpm: number;
  stockAddedKg: number;
  remarks: string;
  geotagPhoto?: UploadedAttachment;
  purchaseInvoice?: UploadedAttachment;
}

export interface ReceivedChemicalEntry {
  id: string;
  chemical: ChemicalType;
  supplierName: string;
  receivingDate: string; // DD.MM.YYYY
  month: 'Apr-26' | 'May-26' | 'Jun-26';
  invoiceNo: string;
  qtyKg: number;
  invoiceRate: number;
  dgsdRate: number | null;
  mplunRate: number | null;
  invoicePdf?: UploadedAttachment;
  remarks?: string;
}

export interface RateBatchLot {
  id: string;
  chemical: ChemicalType;
  period: 'Apr-26' | 'May-26' | 'Jun-26';
  lotLabel: string;
  isOpeningStock: boolean;
  dgsdRate: number | null;
  mplunRate: number | null;
  firmRate: number | null;
  validForStockKg: number;
  invoiceNo?: string;
  receivingDate?: string;
}

export interface ChecklistItem {
  id: string;
  sno: number;
  scope: 'HO' | 'PIU';
  documentName: string;
  annexureCode: string;
  subDetails?: string[];
  required: boolean;
  verified: boolean;
  remarks: string;
  attachment?: UploadedAttachment;
}

export interface SignOffParty {
  role: 'Firm Representative' | 'SQC' | 'PIU Official';
  name: string;
  designation: string;
  signed: boolean;
  signedAt?: string;
}

export interface BillingState {
  metadata: BillMetadata;
  openingStock: Record<ChemicalType, OpeningStock>;
  alumDaily: DailyChemicalEntry[];
  limeDaily: DailyChemicalEntry[];
  chlorineDaily: DailyChlorineEntry[];
  received: ReceivedChemicalEntry[];
  checklists: ChecklistItem[];
  signOffs: SignOffParty[];
}

export interface ComputedDailyRow extends DailyChemicalEntry {
  consumedKg: number;
  balanceKg: number;
}

export interface ComputedChlorineRow extends DailyChlorineEntry {
  preConsumedKg: number;
  postConsumedKg: number;
  totalConsumedKg: number;
  balanceKg: number;
}

export interface ComputedDailySummary {
  rows: ComputedDailyRow[];
  totalRawWaterKl: number;
  totalConsumedKg: number;
  totalStockAddedKg: number;
  closingStockKg: number;
  jarTestUploadedCount: number;
}

export interface ComputedChlorineSummary {
  rows: ComputedChlorineRow[];
  totalRawWaterKl: number;
  totalClearWaterKl: number;
  totalPreConsumedKg: number;
  totalPostConsumedKg: number;
  totalConsumedKg: number;
  totalStockAddedKg: number;
  closingStockKg: number;
  geotagCount: number;
}

export interface AcceptedRateResult {
  rate: number;
  source: RateSource;
}

export interface FifoSlab {
  lotId: string;
  lotLabel: string;
  period: string;
  invoiceNo?: string;
  availableQtyKg: number;
  eligibleQtyKg: number;
  remainingQtyKg: number;
  rate: number;
  rateSource: RateSource;
  grossAmount: number;
  deductionAmount: number;
  netAmount: number;
}

export interface ChemicalBillingBreakdown {
  chemical: ChemicalType;
  label: string;
  openingStockKg: number;
  receivedStockKg: number;
  actualConsumptionKg: number;
  closingStockKg: number;
  slabs: FifoSlab[];
  grossAmount: number;
  deductionAmount: number;
  netAmount: number;
  weightedAvgRate: number;
  unallocatedQtyKg: number;
}

export interface ComputedBillSummary {
  emfIntakeKl: number; // Col 3
  ohtSuppliedWithLossesKl: number; // Col 4
  excessRawWaterKl: number; // Col 5
  excessRatio: number; // Col 5 / Col 3
  alum: ChemicalBillingBreakdown;
  lime: ChemicalBillingBreakdown;
  chlorine: ChemicalBillingBreakdown;
  totalGrossAmount: number;
  totalDeductionAmount: number;
  netExclGst: number;
  gstAmount: number;
  netInclGst: number;
  alumSummary: ComputedDailySummary;
  limeSummary: ComputedDailySummary;
  chlorineSummary: ComputedChlorineSummary;
  rateLots: RateBatchLot[];
  monthlySeries: {
    month: 'Apr-26' | 'May-26' | 'Jun-26';
    label: string;
    rawWaterKl: number;
    alumKg: number;
    limeKg: number;
    chlorineKg: number;
  }[];
  compliance: {
    hoTotal: number;
    hoVerified: number;
    piuTotal: number;
    piuVerified: number;
    signOffsCompleted: number;
    signOffsTotal: number;
    isReadyToSubmit: boolean;
  };
}
