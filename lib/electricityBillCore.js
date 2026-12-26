export const BERC_JUNE_2026_RATES = Object.freeze({
  lifeline: 4.63,
  step1: 5.26,
  step2: 8.5,
  step3: 9.1,
  step4: 9.62,
  step5: 15.01,
  step6: 17.35,
});

export const DEFAULT_SANCTIONED_LOAD_KW = 2;
export const DEFAULT_DEMAND_RATE = 42;
export const DEFAULT_METER_RENT = 40;
export const DEFAULT_VAT_PERCENT = 5;
export const DEFAULT_OTHER_CHARGES = 0;

export const DEFAULT_BILL_INPUTS = Object.freeze({
  units: 250,
  sanctionedLoad: DEFAULT_SANCTIONED_LOAD_KW,
  demandRate: DEFAULT_DEMAND_RATE,
  meterRent: DEFAULT_METER_RENT,
  otherAdjustment: DEFAULT_OTHER_CHARGES,
  vatPercent: DEFAULT_VAT_PERCENT,
});

export const UNIT_PRESETS = Object.freeze([50, 100, 200, 250, 400, 600]);
export const WHAT_IF_UNITS = Object.freeze([100, 200, 300, 400, 500, 600]);

export const PUBLIC_BASE_URL = 'https://electricitybill.aitoolse.com';
export const BPDB_SOURCE_URL =
  'https://bpdb.gov.bd/pages/static-pages/6922df14933eb65569e1fb91';

export const TARIFF_SOURCE =
  'BERC retail tariff order dated 3 June 2026 (4 June 2026 correction), LT-A residential';

export const ESTIMATE_DISCLAIMER =
  'Estimate only, not an official utility bill. Actual DESCO, DPDC, NESCO, BPDB, or Palli Bidyut bills can differ due to meter rent, prepaid rebate, arrears, late fees, sanctioned load, and rounding—check your distributor bill and edit the rates if yours differ.';

const PROGRESSIVE_SLABS = [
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

const RATE_KEYS = [
  'lifeline',
  'step1',
  'step2',
  'step3',
  'step4',
  'step5',
  'step6',
];

function sanitizeNonNegative(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return 0;
  }
  return value;
}

function sanitizeNumber(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 0;
  }
  return value;
}

export function roundCurrency(value) {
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

export function formatTaka(value) {
  const rounded = roundCurrency(value);
  if (rounded < 0) {
    return `-BDT ${takaNumberFormatter.format(Math.abs(rounded))}`;
  }
  return `BDT ${takaNumberFormatter.format(rounded)}`;
}

export function formatNumber(value) {
  return integerFormatter.format(value);
}

export function calculateElectricityBill(inputs, rates = BERC_JUNE_2026_RATES) {
  const units = sanitizeNonNegative(inputs.units);
  const sanctionedLoad = sanitizeNonNegative(inputs.sanctionedLoad);
  const demandRate = sanitizeNonNegative(inputs.demandRate);
  const meterRent = sanitizeNonNegative(inputs.meterRent);
  const otherAdjustment = sanitizeNumber(inputs.otherAdjustment);
  const vatPercent = sanitizeNonNegative(inputs.vatPercent);

  const slabItemsRaw = [];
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

  const slabItems = slabItemsRaw.map((item) => ({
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

export function generateWhatIfScenarios(inputs, rates = BERC_JUNE_2026_RATES) {
  const currentUnits = sanitizeNonNegative(inputs.units);

  let nearestUnits = WHAT_IF_UNITS[0];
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

export function formatPlainTextSummary(inputs, breakdown) {
  const lines = [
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

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

export function validateApiPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      ok: false,
      error: 'Request body must be a JSON object with a numeric "units" field.',
    };
  }

  if (payload.units === undefined || payload.units === null) {
    return {
      ok: false,
      error: 'Missing required field "units" (number >= 0 in kWh).',
    };
  }

  if (!isFiniteNumber(payload.units) || payload.units < 0) {
    return {
      ok: false,
      error: 'Field "units" must be a finite number >= 0.',
    };
  }

  const nonNegOptionalFields = [
    ['sanctionedLoadKw', DEFAULT_SANCTIONED_LOAD_KW],
    ['demandChargeRate', DEFAULT_DEMAND_RATE],
    ['meterRent', DEFAULT_METER_RENT],
    ['vatPercent', DEFAULT_VAT_PERCENT],
  ];

  const normalized = {
    units: payload.units,
    sanctionedLoadKw: DEFAULT_SANCTIONED_LOAD_KW,
    demandChargeRate: DEFAULT_DEMAND_RATE,
    meterRent: DEFAULT_METER_RENT,
    vatPercent: DEFAULT_VAT_PERCENT,
    otherCharges: DEFAULT_OTHER_CHARGES,
    rates: { ...BERC_JUNE_2026_RATES },
  };

  for (const [key, fallback] of nonNegOptionalFields) {
    const raw = payload[key];
    if (raw === undefined) {
      normalized[key] = fallback;
      continue;
    }
    if (!isFiniteNumber(raw) || raw < 0) {
      return {
        ok: false,
        error: `Field "${key}" must be a finite number >= 0.`,
      };
    }
    normalized[key] = raw;
  }

  if (payload.otherCharges !== undefined) {
    if (!isFiniteNumber(payload.otherCharges)) {
      return {
        ok: false,
        error: 'Field "otherCharges" must be a finite number (may be negative for rebate).',
      };
    }
    normalized.otherCharges = payload.otherCharges;
  }

  if (payload.rates !== undefined) {
    if (
      !payload.rates ||
      typeof payload.rates !== 'object' ||
      Array.isArray(payload.rates)
    ) {
      return {
        ok: false,
        error: 'Field "rates" must be an object with slab rate overrides.',
      };
    }
    for (const [rateKey, rateVal] of Object.entries(payload.rates)) {
      if (!RATE_KEYS.includes(rateKey)) {
        return {
          ok: false,
          error: `Unknown tariff rate key "${rateKey}". Allowed keys: ${RATE_KEYS.join(', ')}.`,
        };
      }
      if (!isFiniteNumber(rateVal) || rateVal < 0) {
        return {
          ok: false,
          error: `Tariff rate "${rateKey}" must be a finite number >= 0.`,
        };
      }
      normalized.rates[rateKey] = rateVal;
    }
  }

  return { ok: true, value: normalized };
}

export function buildDeepLinkUrl(normalizedInputs) {
  const params = new URLSearchParams({
    units: String(normalizedInputs.units),
    load: String(normalizedInputs.sanctionedLoadKw),
    demandRate: String(normalizedInputs.demandChargeRate),
    meterRent: String(normalizedInputs.meterRent),
    vat: String(normalizedInputs.vatPercent),
    other: String(normalizedInputs.otherCharges),
  });
  return `${PUBLIC_BASE_URL}/?${params.toString()}`;
}

export function computeElectricityBillApi(payload) {
  const validated = validateApiPayload(payload);
  if (!validated.ok) {
    return validated;
  }

  const v = validated.value;
  const breakdown = calculateElectricityBill(
    {
      units: v.units,
      sanctionedLoad: v.sanctionedLoadKw,
      demandRate: v.demandChargeRate,
      meterRent: v.meterRent,
      otherAdjustment: v.otherCharges,
      vatPercent: v.vatPercent,
    },
    v.rates
  );

  const data = {
    units: breakdown.units,
    energyCharge: roundCurrency(breakdown.energyCharge),
    demandCharge: roundCurrency(breakdown.demandCharge),
    meterRent: roundCurrency(breakdown.meterRent),
    otherCharges: roundCurrency(breakdown.otherAdjustment),
    subtotalBeforeVat: roundCurrency(breakdown.subtotalBeforeVat),
    vatAmount: roundCurrency(breakdown.vatAmount),
    vatPercent: breakdown.vatPercent,
    total: roundCurrency(breakdown.totalBill),
    totalFormatted: formatTaka(breakdown.totalBill),
    effectivePerUnit: roundCurrency(breakdown.effectiveRatePerUnit),
    isLifeline: breakdown.isLifeline,
    slabBreakdown: breakdown.slabItems.map((item) => ({
      slab: item.label,
      unitsInSlab: item.units,
      rate: item.rate,
      amount: roundCurrency(item.amount),
    })),
    inputs: {
      units: v.units,
      sanctionedLoadKw: v.sanctionedLoadKw,
      demandChargeRate: v.demandChargeRate,
      meterRent: v.meterRent,
      vatPercent: v.vatPercent,
      otherCharges: v.otherCharges,
      rates: v.rates,
    },
    tariffSource: TARIFF_SOURCE,
    disclaimer: ESTIMATE_DISCLAIMER,
    deepLinkUrl: buildDeepLinkUrl(v),
  };

  return { ok: true, data };
}

export function parseDeepLinkInputs(search) {
  if (!search || typeof search !== 'string') {
    return { ...DEFAULT_BILL_INPUTS };
  }

  const params = new URLSearchParams(search);
  const parseNonNeg = (key, fallback) => {
    const raw = params.get(key);
    if (raw === null || raw.trim() === '') return fallback;
    const num = Number(raw);
    return Number.isFinite(num) && num >= 0 ? num : fallback;
  };

  const parseAnyFinite = (key, fallback) => {
    const raw = params.get(key);
    if (raw === null || raw.trim() === '') return fallback;
    const num = Number(raw);
    return Number.isFinite(num) ? num : fallback;
  };

  return {
    units: parseNonNeg('units', DEFAULT_BILL_INPUTS.units),
    sanctionedLoad: parseNonNeg('load', DEFAULT_BILL_INPUTS.sanctionedLoad),
    demandRate: parseNonNeg('demandRate', DEFAULT_BILL_INPUTS.demandRate),
    meterRent: parseNonNeg('meterRent', DEFAULT_BILL_INPUTS.meterRent),
    vatPercent: parseNonNeg('vat', DEFAULT_BILL_INPUTS.vatPercent),
    otherAdjustment: parseAnyFinite('other', DEFAULT_BILL_INPUTS.otherAdjustment),
  };
}
