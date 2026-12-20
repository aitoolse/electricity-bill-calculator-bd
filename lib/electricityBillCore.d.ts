export interface TariffRates {
  lifeline: number;
  step1: number;
  step2: number;
  step3: number;
  step4: number;
  step5: number;
  step6: number;
}

export interface BillInputs {
  units: number;
  sanctionedLoad: number;
  demandRate: number;
  meterRent: number;
  otherAdjustment: number;
  vatPercent: number;
}

export interface SlabLineItem {
  id: 'lifeline' | 'step1' | 'step2' | 'step3' | 'step4' | 'step5' | 'step6';
  label: string;
  range: string;
  units: number;
  rate: number;
  amount: number;
  sharePercent: number;
  barColor: string;
  dotColor: string;
}

export interface BillBreakdown {
  units: number;
  isLifeline: boolean;
  slabItems: SlabLineItem[];
  energyCharge: number;
  demandCharge: number;
  meterRent: number;
  otherAdjustment: number;
  subtotalBeforeVat: number;
  vatPercent: number;
  vatAmount: number;
  totalBill: number;
  effectiveRatePerUnit: number;
}

export interface WhatIfRow {
  units: number;
  energyCharge: number;
  vatAmount: number;
  totalBill: number;
  effectiveRatePerUnit: number;
  isNearest: boolean;
}

export interface ApiBillResult {
  units: number;
  energyCharge: number;
  demandCharge: number;
  meterRent: number;
  otherCharges: number;
  subtotalBeforeVat: number;
  vatAmount: number;
  vatPercent: number;
  total: number;
  totalFormatted: string;
  effectivePerUnit: number;
  isLifeline: boolean;
  slabBreakdown: Array<{
    slab: string;
    unitsInSlab: number;
    rate: number;
    amount: number;
  }>;
  inputs: {
    units: number;
    sanctionedLoadKw: number;
    demandChargeRate: number;
    meterRent: number;
    vatPercent: number;
    otherCharges: number;
    rates: TariffRates;
  };
  tariffSource: string;
  disclaimer: string;
  deepLinkUrl: string;
}

export const BERC_JUNE_2026_RATES: TariffRates;
export const DEFAULT_SANCTIONED_LOAD_KW: number;
export const DEFAULT_DEMAND_RATE: number;
export const DEFAULT_METER_RENT: number;
export const DEFAULT_VAT_PERCENT: number;
export const DEFAULT_OTHER_CHARGES: number;
export const DEFAULT_BILL_INPUTS: BillInputs;
export const UNIT_PRESETS: readonly [50, 100, 200, 250, 400, 600];
export const WHAT_IF_UNITS: readonly [100, 200, 300, 400, 500, 600];
export const PUBLIC_BASE_URL: string;
export const BPDB_SOURCE_URL: string;
export const TARIFF_SOURCE: string;
export const ESTIMATE_DISCLAIMER: string;

export function roundCurrency(value: number): number;
export function formatTaka(value: number): string;
export function formatNumber(value: number): string;
export function calculateElectricityBill(
  inputs: BillInputs,
  rates?: TariffRates
): BillBreakdown;
export function generateWhatIfScenarios(
  inputs: BillInputs,
  rates?: TariffRates
): WhatIfRow[];
export function formatPlainTextSummary(
  inputs: BillInputs,
  breakdown: BillBreakdown
): string;
export function parseDeepLinkInputs(search: string): BillInputs;
export function computeElectricityBillApi(
  payload: unknown
): { ok: true; data: ApiBillResult } | { ok: false; error: string };
