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

export const BERC_JUNE_2026_RATES: TariffRates = {
  lifeline: 4.63,
  step1: 5.26,
  step2: 8.50,
  step3: 9.10,
  step4: 9.62,
  step5: 15.01,
  step6: 17.35,
};

export const DEFAULT_DEMAND_RATE = 42;

export const DEFAULT_BILL_INPUTS: BillInputs = {
  units: 250,
  sanctionedLoad: 2,
  demandRate: DEFAULT_DEMAND_RATE,
  meterRent: 40,
  otherAdjustment: 0,
  vatPercent: 5,
};

export const UNIT_PRESETS = [50, 100, 200, 250, 400, 600] as const;
export const WHAT_IF_UNITS = [100, 200, 300, 400, 500, 600] as const;

export const BPDB_SOURCE_URL =
  'https://bpdb.gov.bd/pages/static-pages/6922df14933eb65569e1fb91';

interface SlabDefinition {
  id: 'step1' | 'step2' | 'step3' | 'step4' | 'step5' | 'step6';
  label: string;
  range: string;
  capacity: number;
  rateKey: keyof Omit<TariffRates, 'lifeline'>;
  barColor: string;
  dotColor: string;
}

const PROGRESSIVE_SLABS: SlabDefinition[] = [
  {
    id: 'step1',
    label: 'Step 1 (0–75)',
    range: 'First 75 units',
    capacity: 75,
    rateKey: 'step1',
    barColor: 'bg-violet-500',
    dotColor: 'bg-violet-500',
  },
  {
    id: 'step2',
    label: 'Step 2 (76–200)',
    range: 'Next 125 units',
    capacity: 125,
    rateKey: 'step2',
    barColor: 'bg-indigo-500',
    dotColor: 'bg-indigo-500',
  },
  {
    id: 'step3',
    label: 'Step 3 (201–300)',
    range: 'Next 100 units',
    capacity: 100,
    rateKey: 'step3',
    barColor: 'bg-blue-500',
    dotColor: 'bg-blue-500',
  },
  {
    id: 'step4',
    label: 'Step 4 (301–400)',
    range: 'Next 100 units',
    capacity: 100,
    rateKey: 'step4',
    barColor: 'bg-cyan-500',
    dotColor: 'bg-cyan-500',
  },
  {
    id: 'step5',
    label: 'Step 5 (401–600)',
    range: 'Next 200 units',
    capacity: 200,
    rateKey: 'step5',
    barColor: 'bg-amber-500',
    dotColor: 'bg-amber-500',
  },
  {
    id: 'step6',
    label: 'Step 6 (601+)',
    range: 'Above 600 units',
    capacity: Infinity,
    rateKey: 'step6',
    barColor: 'bg-rose-500',
    dotColor: 'bg-rose-500',
  },
];

function sanitizeNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

function sanitizeNumber(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return value;
}

export function roundCurrency(value: number): number {
  const sign = value < 0 ? -1 : 1;
  const abs = Math.abs(value);
  const rounded = Math.round((abs + 1e-9) * 100) / 100;
  return rounded === 0 ? 0 : sign * rounded;
}

const takaNumberFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const integerFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 2,
});

export function formatTaka(value: number): string {
  const rounded = roundCurrency(value);
  if (rounded < 0) {
    return `-৳${takaNumberFormatter.format(Math.abs(rounded))}`;
  }
  return `৳${takaNumberFormatter.format(rounded)}`;
}

export function formatNumber(value: number): string {
  return integerFormatter.format(value);
}

export function calculateElectricityBill(
  inputs: BillInputs,
  rates: TariffRates
): BillBreakdown {
  const units = sanitizeNonNegative(inputs.units);
  const sanctionedLoad = sanitizeNonNegative(inputs.sanctionedLoad);
  const demandRate = sanitizeNonNegative(inputs.demandRate);
  const meterRent = sanitizeNonNegative(inputs.meterRent);
  const otherAdjustment = sanitizeNumber(inputs.otherAdjustment);
  const vatPercent = sanitizeNonNegative(inputs.vatPercent);

  const slabItemsRaw: Omit<SlabLineItem, 'sharePercent'>[] = [];
  let energyCharge = 0;
  let isLifeline = false;

  if (units > 0 && units <= 50) {
    isLifeline = true;
    const rate = sanitizeNonNegative(rates.lifeline);
    const amount = units * rate;
    energyCharge = amount;
    slabItemsRaw.push({
      id: 'lifeline',
      label: 'Lifeline (0–50)',
      range: '0–50 kWh',
      units,
      rate,
      amount,
      barColor: 'bg-emerald-500',
      dotColor: 'bg-emerald-500',
    });
  } else if (units > 50) {
    let remaining = units;
    for (const slab of PROGRESSIVE_SLABS) {
      if (remaining <= 0) break;
      const unitsInSlab = Math.min(remaining, slab.capacity);
      const rate = sanitizeNonNegative(rates[slab.rateKey]);
      const amount = unitsInSlab * rate;
      energyCharge += amount;
      slabItemsRaw.push({
        id: slab.id,
        label: slab.label,
        range: slab.range,
        units: unitsInSlab,
        rate,
        amount,
        barColor: slab.barColor,
        dotColor: slab.dotColor,
      });
      remaining -= unitsInSlab;
    }
  }

  const slabItems: SlabLineItem[] = slabItemsRaw.map((item) => ({
    ...item,
    sharePercent: energyCharge > 0 ? (item.amount / energyCharge) * 100 : 0,
  }));

  const demandCharge = sanctionedLoad * demandRate;
  const subtotalBeforeVat =
    energyCharge + demandCharge + meterRent + otherAdjustment;
  const vatAmount =
    subtotalBeforeVat > 0 ? subtotalBeforeVat * (vatPercent / 100) : 0;
  const totalBill = subtotalBeforeVat + vatAmount;
  const effectiveRatePerUnit = units > 0 ? totalBill / units : 0;

  return {
    units,
    isLifeline,
    slabItems,
    energyCharge,
    demandCharge,
    meterRent,
    otherAdjustment,
    subtotalBeforeVat,
    vatPercent,
    vatAmount,
    totalBill,
    effectiveRatePerUnit,
  };
}

export function generateWhatIfScenarios(
  inputs: BillInputs,
  rates: TariffRates
): WhatIfRow[] {
  const currentUnits = sanitizeNonNegative(inputs.units);

  let nearestUnits: number = WHAT_IF_UNITS[0];
  let minDistance = Math.abs(currentUnits - nearestUnits);

  for (const candidate of WHAT_IF_UNITS) {
    const distance = Math.abs(currentUnits - candidate);
    if (distance < minDistance) {
      minDistance = distance;
      nearestUnits = candidate;
    }
  }

  return WHAT_IF_UNITS.map((scenarioUnits) => {
    const result = calculateElectricityBill(
      { ...inputs, units: scenarioUnits },
      rates
    );
    return {
      units: scenarioUnits,
      energyCharge: result.energyCharge,
      vatAmount: result.vatAmount,
      totalBill: result.totalBill,
      effectiveRatePerUnit: result.effectiveRatePerUnit,
      isNearest: scenarioUnits === nearestUnits,
    };
  });
}

export function formatPlainTextSummary(
  inputs: BillInputs,
  breakdown: BillBreakdown
): string {
  const lines: string[] = [
    'Bangladesh Electricity Bill Estimate (BERC June 2026 Tariff)',
    '------------------------------------------------------------',
    `Monthly Usage: ${formatNumber(breakdown.units)} kWh${
      breakdown.isLifeline ? ' (Lifeline Rate Applied)' : ''
    }`,
    `Sanctioned Load: ${formatNumber(inputs.sanctionedLoad)} kW @ ${formatTaka(
      inputs.demandRate
    )}/kW`,
    '',
  ];

  if (breakdown.slabItems.length > 0) {
    lines.push('Slab Breakdown:');
    for (const slab of breakdown.slabItems) {
      lines.push(
        `  - ${slab.label}: ${formatNumber(slab.units)} kWh x ${formatTaka(
          slab.rate
        )} = ${formatTaka(slab.amount)}`
      );
    }
    lines.push('');
  }

  lines.push(`Energy Charge:       ${formatTaka(breakdown.energyCharge)}`);
  lines.push(
    `Demand Charge:       ${formatTaka(breakdown.demandCharge)} (${formatNumber(
      inputs.sanctionedLoad
    )} kW x ${formatTaka(inputs.demandRate)})`
  );
  lines.push(`Meter Rent:          ${formatTaka(breakdown.meterRent)}`);
  if (breakdown.otherAdjustment !== 0) {
    lines.push(`Other Adjustment:    ${formatTaka(breakdown.otherAdjustment)}`);
  }
  lines.push(`Subtotal Before VAT: ${formatTaka(breakdown.subtotalBeforeVat)}`);
  lines.push(
    `VAT (${formatNumber(breakdown.vatPercent)}%):           ${formatTaka(
      breakdown.vatAmount
    )}`
  );
  lines.push('------------------------------------------------------------');
  lines.push(`ESTIMATED TOTAL:     ${formatTaka(breakdown.totalBill)}`);
  lines.push(
    `Effective Cost:      ${formatTaka(breakdown.effectiveRatePerUnit)} / kWh`
  );
  lines.push('');
  lines.push(
    'Note: Estimate only via electricitybill.aitoolse.com. Actual distributor bills may vary.'
  );

  return lines.join('\n');
}
