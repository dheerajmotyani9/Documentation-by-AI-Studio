import test from 'node:test';
import assert from 'node:assert/strict';
import {
  allocateFifoSlabs,
  calculateChlorineConsumption,
  calculateSingleDosingConsumption,
  computeDailySeries,
  computeExcessRawWater,
  computeReceivedWeightedAverage,
  getAcceptedRate,
} from './calculations';
import type { RateBatchLot } from '../types/billing';

test('single dosing formula matches Col3 * Col4 / 1000', () => {
  // From Alum Annexure C1 Row 1: 5000 KL * 10 PPM / 1000 = 50 Kg
  assert.equal(calculateSingleDosingConsumption(5000, 10), 50);
  // Row 2: 5647 KL * 8 PPM / 1000 = 45.176 Kg
  assert.equal(calculateSingleDosingConsumption(5647, 8), 45.176);
  // Zero dosing or zero water yields 0
  assert.equal(calculateSingleDosingConsumption(5340, 0), 0);
  assert.equal(calculateSingleDosingConsumption(0, 8), 0);
});

test('chlorine pre and post consumption matches Annexure C2 formula', () => {
  // Row 1: Raw 5340 KL @ 1 ppm = 5.34 kg, Clear 5319.93 KL @ 2 ppm = 10.64 kg -> total 15.98 kg
  const res = calculateChlorineConsumption(5340, 1, 5319.93, 2);
  assert.equal(res.preKg, 5.34);
  assert.equal(res.postKg, 10.64);
  assert.equal(res.totalKg, 15.98);
});

test('getAcceptedRate chooses lowest positive rate among DGS&D, MPLUN, Firm Invoice', () => {
  // Opening Alum: DGS&D 10, MPLUN 9, Firm 8 -> Firm 8
  assert.deepEqual(getAcceptedRate(10, 9, 8), { rate: 8, source: 'Firm Invoice' });
  // Opening Chlorine: DGS&D 27, MPLUN 30, Firm 32 -> DGS&D 27
  assert.deepEqual(getAcceptedRate(27, 30, 32), { rate: 27, source: 'DGS&D' });
  // May-26 Alum Batch 2: DGS&D 10, MPLUN 9, Firm 12 -> MPLUN 9
  assert.deepEqual(getAcceptedRate(10, 9, 12), { rate: 9, source: 'MPLUN' });
  // Missing rates ignored
  assert.deepEqual(getAcceptedRate(null, 9, null), { rate: 9, source: 'MPLUN' });
  assert.deepEqual(getAcceptedRate(0, null, 0), { rate: 0, source: 'None' });
});

test('running balance stock series computes exact closing stock', () => {
  const series = computeDailySeries(
    [
      {
        id: 'd1',
        sno: 1,
        date: '1-Apr-26',
        month: 'Apr-26',
        rawWaterKl: 5000,
        dosingPpm: 10,
        stockAddedKg: 100,
        remarks: 'Alum Received',
      },
      {
        id: 'd2',
        sno: 2,
        date: '2-Apr-26',
        month: 'Apr-26',
        rawWaterKl: 5000,
        dosingPpm: 8,
        stockAddedKg: 0,
        remarks: '',
      },
    ],
    200
  );
  assert.equal(series.rows[0].consumedKg, 50);
  assert.equal(series.rows[0].balanceKg, 250);
  assert.equal(series.rows[1].consumedKg, 40);
  assert.equal(series.rows[1].balanceKg, 210);
  assert.equal(series.closingStockKg, 210);
});

test('excess raw water deduction never goes negative', () => {
  assert.deepEqual(computeExcessRawWater(494638, 493838), {
    excessRawWaterKl: 800,
    excessRatio: 800 / 494638,
  });
  assert.deepEqual(computeExcessRawWater(400000, 420000), {
    excessRawWaterKl: 0,
    excessRatio: 0,
  });
});

test('FIFO slab allocation matches spreadsheet Alum slabs and weighted average', () => {
  const alumLots: RateBatchLot[] = [
    {
      id: 'op',
      chemical: 'alum',
      period: 'Apr-26',
      lotLabel: 'Opening Stock',
      isOpeningStock: true,
      dgsdRate: 10,
      mplunRate: 9,
      firmRate: 8,
      validForStockKg: 200,
    },
    {
      id: 'b1',
      chemical: 'alum',
      period: 'Apr-26',
      lotLabel: 'Batch 1',
      isOpeningStock: false,
      dgsdRate: 11,
      mplunRate: 12,
      firmRate: 7.5,
      validForStockKg: 100,
    },
    {
      id: 'b2',
      chemical: 'alum',
      period: 'May-26',
      lotLabel: 'Batch 2',
      isOpeningStock: false,
      dgsdRate: 10,
      mplunRate: 9,
      firmRate: 5.5,
      validForStockKg: 5000,
    },
    {
      id: 'b3',
      chemical: 'alum',
      period: 'May-26',
      lotLabel: 'Batch 3',
      isOpeningStock: false,
      dgsdRate: 10,
      mplunRate: 9,
      firmRate: 12,
      validForStockKg: 30000,
    },
  ];

  // Exact Alum consumption 10,000 kg -> 200@8 + 100@7.5 + 5000@5.5 + 4700@9 = 1600+750+27500+42300 = 72,150
  const result = allocateFifoSlabs(10000, alumLots, 0);
  assert.equal(result.slabs[0].eligibleQtyKg, 200);
  assert.equal(result.slabs[0].rate, 8);
  assert.equal(result.slabs[1].eligibleQtyKg, 100);
  assert.equal(result.slabs[1].rate, 7.5);
  assert.equal(result.slabs[2].eligibleQtyKg, 5000);
  assert.equal(result.slabs[2].rate, 5.5);
  assert.equal(result.slabs[3].eligibleQtyKg, 4700);
  assert.equal(result.slabs[3].rate, 9);
  assert.equal(result.grossAmount, 72150);
  assert.equal(result.weightedAvgRate, 7.22);
  assert.equal(result.unallocatedQtyKg, 0);
});

test('received weighted average rate calculates accurately', () => {
  const avg = computeReceivedWeightedAverage([
    {
      id: '1',
      chemical: 'alum',
      supplierName: 'Firm',
      receivingDate: '01.04.2026',
      month: 'Apr-26',
      invoiceNo: '316',
      qtyKg: 100,
      invoiceRate: 7.5,
      dgsdRate: 11,
      mplunRate: 12,
    },
    {
      id: '2',
      chemical: 'alum',
      supplierName: 'Firm',
      receivingDate: '06.04.2026',
      month: 'Apr-26',
      invoiceNo: 'AA/26-27/0410',
      qtyKg: 5000,
      invoiceRate: 5.5,
      dgsdRate: 10,
      mplunRate: 9,
    },
  ]);
  assert.equal(avg.totalQtyKg, 5100);
  assert.equal(avg.totalValue, 28250);
  assert.equal(avg.weightedAverageRate, 5.54);
});
