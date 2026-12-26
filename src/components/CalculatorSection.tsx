import { useEffect, useId, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Printer,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  BERC_JUNE_2026_RATES,
  BillInputs,
  BPDB_SOURCE_URL,
  calculateElectricityBill,
  DEFAULT_BILL_INPUTS,
  DEFAULT_DEMAND_RATE,
  formatNumber,
  formatPlainTextSummary,
  formatTaka,
  generateWhatIfScenarios,
  parseDeepLinkInputs,
  TariffRates,
  UNIT_PRESETS,
} from '../lib/tariff';

interface NumberFieldProps {
  id: string;
  label: string;
  value: number;
  onChange: (next: number) => void;
  min?: number;
  step?: number;
  allowNegative?: boolean;
  unitLabel?: string;
  hint?: string;
}

function NumberField({
  id,
  label,
  value,
  onChange,
  min = 0,
  step = 1,
  allowNegative = false,
  unitLabel,
  hint,
}: NumberFieldProps) {
  const [draft, setDraft] = useState<string>(String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(String(value));
    }
  }, [value, focused]);

  const handleChange = (raw: string) => {
    setDraft(raw);
    if (raw.trim() === '' || raw === '-' || raw === '.' || raw === '-.') {
      if (raw.trim() === '') {
        onChange(0);
      }
      return;
    }
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      if (!allowNegative && parsed < 0) {
        onChange(0);
      } else {
        onChange(parsed);
      }
    }
  };

  const handleBlur = () => {
    setFocused(false);
    const parsed = Number(draft);
    if (!Number.isFinite(parsed) || draft.trim() === '') {
      onChange(0);
      setDraft('0');
      return;
    }
    const normalized = !allowNegative && parsed < 0 ? 0 : parsed;
    onChange(normalized);
    setDraft(String(normalized));
  };

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-sm font-medium text-slate-800"
      >
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={allowNegative ? undefined : min}
          step={step}
          value={draft}
          onFocus={() => setFocused(true)}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={handleBlur}
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 pr-16 font-mono text-sm font-medium text-slate-900 tabular-nums transition-colors hover:border-slate-300 focus:border-violet-500 focus:ring-3 focus:ring-violet-500/15 focus:outline-none"
        />
        {unitLabel && (
          <span className="pointer-events-none absolute right-3 text-xs font-medium text-slate-500">
            {unitLabel}
          </span>
        )}
      </div>
      {hint && <p className="text-xs leading-relaxed text-slate-500">{hint}</p>}
    </div>
  );
}

const TARIFF_FIELD_META: Array<{
  key: keyof TariffRates;
  label: string;
  range: string;
}> = [
  {
    key: 'lifeline',
    label: 'Lifeline',
    range: '0–50 units (only when total ≤ 50)',
  },
  { key: 'step1', label: 'Step 1', range: 'First 75 units (0–75)' },
  { key: 'step2', label: 'Step 2', range: 'Next 125 units (76–200)' },
  { key: 'step3', label: 'Step 3', range: 'Next 100 units (201–300)' },
  { key: 'step4', label: 'Step 4', range: 'Next 100 units (301–400)' },
  { key: 'step5', label: 'Step 5', range: 'Next 200 units (401–600)' },
  { key: 'step6', label: 'Step 6', range: 'Above 600 units (601+)' },
];

export function CalculatorSection() {
  const [inputs, setInputs] = useState<BillInputs>(() =>
    parseDeepLinkInputs(
      typeof window !== 'undefined' ? window.location.search : ''
    )
  );
  const [rates, setRates] = useState<TariffRates>(BERC_JUNE_2026_RATES);
  const [tariffOpen, setTariffOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const unitsInputId = useId();
  const unitsSliderId = useId();
  const loadId = useId();
  const demandRateId = useId();
  const meterRentId = useId();
  const adjustmentId = useId();
  const vatId = useId();
  const tariffPanelId = useId();

  const breakdown = useMemo(
    () => calculateElectricityBill(inputs, rates),
    [inputs, rates]
  );

  const whatIfRows = useMemo(
    () => generateWhatIfScenarios(inputs, rates),
    [inputs, rates]
  );

  const isRatesDefault = useMemo(() => {
    const tariffMatches = (
      Object.keys(BERC_JUNE_2026_RATES) as Array<keyof TariffRates>
    ).every((k) => Math.abs(rates[k] - BERC_JUNE_2026_RATES[k]) < 0.0001);
    return tariffMatches && Math.abs(inputs.demandRate - DEFAULT_DEMAND_RATE) < 0.0001;
  }, [rates, inputs.demandRate]);

  const sliderValue = Math.min(Math.max(inputs.units, 0), 1000);
  const sliderPercent = (sliderValue / 1000) * 100;

  const updateInput = <K extends keyof BillInputs>(
    key: K,
    value: BillInputs[K]
  ) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  };

  const updateRate = <K extends keyof TariffRates>(key: K, value: number) => {
    setRates((prev) => ({ ...prev, [key]: Math.max(0, value) }));
  };

  const resetRatesToDefaults = () => {
    setRates({ ...BERC_JUNE_2026_RATES });
    setInputs((prev) => ({ ...prev, demandRate: DEFAULT_DEMAND_RATE }));
  };

  const handleCopySummary = async () => {
    const summary = formatPlainTextSummary(inputs, breakdown);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(summary);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = summary;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <section
      id="calculator"
      aria-labelledby="calculator-heading"
      className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 lg:px-8"
    >
      <h2 id="calculator-heading" className="sr-only">
        Bangladesh Electricity Bill Calculator
      </h2>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
        {/* LEFT COLUMN: INPUTS & EDITABLE TARIFF */}
        <div className="no-print space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Meter &amp; Connection Details
                </h3>
                <p className="text-xs text-slate-500">
                  Changes update your bill estimate immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setInputs({ ...DEFAULT_BILL_INPUTS });
                  setRates({ ...BERC_JUNE_2026_RATES });
                }}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset inputs</span>
              </button>
            </div>

            <div className="space-y-5">
              {/* Monthly Units + Slider + Presets */}
              <div className="space-y-3">
                <div className="flex items-end justify-between gap-4">
                  <label
                    htmlFor={unitsInputId}
                    className="text-sm font-semibold text-slate-800"
                  >
                    Monthly units used (kWh)
                  </label>
                  <div className="w-36">
                    <div className="relative flex items-center">
                      <input
                        id={unitsInputId}
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step={1}
                        value={inputs.units}
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (raw === '') {
                            updateInput('units', 0);
                            return;
                          }
                          const val = Number(raw);
                          if (Number.isFinite(val)) {
                            updateInput('units', Math.max(0, val));
                          }
                        }}
                        aria-label="Monthly units used in kilowatt-hours"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 pr-12 text-right font-mono text-base font-bold text-slate-900 tabular-nums transition-colors hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:ring-3 focus:ring-violet-500/15 focus:outline-none"
                      />
                      <span className="pointer-events-none absolute right-3 text-xs font-medium text-slate-500">
                        kWh
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor={unitsSliderId} className="sr-only">
                    Monthly units slider from 0 to 1000 kWh
                  </label>
                  <input
                    id={unitsSliderId}
                    type="range"
                    min={0}
                    max={1000}
                    step={5}
                    value={sliderValue}
                    onChange={(e) => updateInput('units', Number(e.target.value))}
                    style={{
                      background: `linear-gradient(to right, #7c3aed 0%, #2563eb ${sliderPercent}%, #e2e8f0 ${sliderPercent}%, #e2e8f0 100%)`,
                    }}
                    className="bill-slider w-full"
                  />
                  <div className="mt-1.5 flex justify-between font-mono text-[11px] text-slate-400 tabular-nums">
                    <span>0</span>
                    <span>250</span>
                    <span>500</span>
                    <span>750</span>
                    <span>1,000+ kWh</span>
                  </div>
                </div>

                {/* Preset Buttons */}
                <div
                  className="flex flex-wrap items-center gap-1.5"
                  role="group"
                  aria-label="Quick unit presets"
                >
                  {UNIT_PRESETS.map((preset) => {
                    const active = inputs.units === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => updateInput('units', preset)}
                        aria-pressed={active}
                        className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 ${
                          active
                            ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-xs'
                            : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-violet-300 hover:bg-violet-50/60 hover:text-violet-800'
                        }`}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                <NumberField
                  id={loadId}
                  label="Sanctioned load"
                  value={inputs.sanctionedLoad}
                  onChange={(v) => updateInput('sanctionedLoad', v)}
                  min={0}
                  step={0.5}
                  unitLabel="kW"
                />
                <NumberField
                  id={demandRateId}
                  label="Demand charge rate"
                  value={inputs.demandRate}
                  onChange={(v) => updateInput('demandRate', v)}
                  min={0}
                  step={0.5}
                  unitLabel="BDT/kW"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <NumberField
                  id={meterRentId}
                  label="Meter rent"
                  value={inputs.meterRent}
                  onChange={(v) => updateInput('meterRent', v)}
                  min={0}
                  step={1}
                  unitLabel="BDT/mo"
                  hint="Set 0 if your distributor does not charge it / prepaid differs."
                />
                <NumberField
                  id={vatId}
                  label="VAT"
                  value={inputs.vatPercent}
                  onChange={(v) => updateInput('vatPercent', v)}
                  min={0}
                  step={0.5}
                  unitLabel="%"
                  hint="Standard Bangladesh electricity VAT is 5%."
                />
              </div>

              <NumberField
                id={adjustmentId}
                label="Other charges / adjustment"
                value={inputs.otherAdjustment}
                onChange={(v) => updateInput('otherAdjustment', v)}
                allowNegative
                step={1}
                unitLabel="BDT"
                hint="Arrears, late fee, or enter a negative amount for a rebate."
              />
            </div>

            {/* Collapsible Editable Tariff Panel */}
            <div className="mt-6 border-t border-slate-100 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setTariffOpen((prev) => !prev)}
                  aria-expanded={tariffOpen}
                  aria-controls={tariffPanelId}
                  className="inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-slate-800 transition-colors hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
                >
                  <SlidersHorizontal
                    className="h-4 w-4 text-violet-600"
                    aria-hidden="true"
                  />
                  <span>Edit Tariff Slab Rates (BDT/kWh)</span>
                  {tariffOpen ? (
                    <ChevronUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  )}
                </button>

                {!isRatesDefault && (
                  <button
                    type="button"
                    onClick={resetRatesToDefaults}
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700 transition-colors hover:bg-violet-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Reset to BERC June 2026 defaults</span>
                  </button>
                )}
              </div>

              {!tariffOpen && (
                <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                  {isRatesDefault
                    ? 'Using BERC June 2026 defaults: Lifeline BDT 4.63 · Step 1 BDT 5.26 · Step 2 BDT 8.50 · Step 3 BDT 9.10 · Step 4 BDT 9.62 · Step 5 BDT 15.01 · Step 6 BDT 17.35'
                    : 'Custom tariff rates active. Expand to view or edit all 7 slabs.'}
                </p>
              )}

              {tariffOpen && (
                <div id={tariffPanelId} className="mt-4 space-y-3">
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/50">
                    {TARIFF_FIELD_META.map((item) => {
                      const fieldId = `tariff-rate-${item.key}`;
                      return (
                        <div
                          key={item.key}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                        >
                          <label htmlFor={fieldId} className="min-w-0 flex-1">
                            <span className="block text-xs font-semibold text-slate-800">
                              {item.label}
                            </span>
                            <span className="block text-[11px] text-slate-500">
                              {item.range}
                            </span>
                          </label>
                          <div className="relative w-28 shrink-0">
                            <input
                              id={fieldId}
                              type="number"
                              inputMode="decimal"
                              min={0}
                              step={0.01}
                              value={rates[item.key]}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                updateRate(
                                  item.key,
                                  Number.isFinite(val) ? val : 0
                                );
                              }}
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 pr-11 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15 focus:outline-none"
                            />
                            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-slate-400">
                              BDT
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={resetRatesToDefaults}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-violet-300 hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reset to BERC June 2026 defaults</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Source & Honesty Note */}
          <div className="rounded-2xl border border-slate-200/80 bg-white/85 p-4 text-xs leading-relaxed text-slate-600 shadow-xs sm:p-5">
            <p>
              <strong className="font-semibold text-slate-800">
                Default rates:
              </strong>{' '}
              Bangladesh Energy Regulatory Commission (BERC) retail tariff order
              dated 3 June 2026, effective from the June 2026 billing cycle, with
              the 4 June 2026 correction keeping lifeline (BDT 4.63) and first step
              (BDT 5.26) unchanged. Demand charge LT-A residential BDT 42/kW/month.
              Source:{' '}
              <a
                href={BPDB_SOURCE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 font-medium text-violet-700 underline decoration-violet-300 underline-offset-2 hover:text-violet-900"
              >
                <span>Bangladesh Power Development Board tariff page</span>
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              </a>
              .
            </p>
            <p className="mt-2 text-slate-500">
              Disclaimer: Estimate only, not an official utility bill. Actual
              DESCO, DPDC, NESCO, BPDB, or Palli Bidyut bills can differ due to
              meter rent, prepaid rebate, arrears, late fees, sanctioned load,
              and rounding—check your distributor bill and edit the rates above
              if yours differ.
            </p>
          </div>
        </div>

        {/* RIGHT COLUMN: STICKY RESULT PANEL + SLAB BREAKDOWN + WHAT-IF */}
        <div className="space-y-6 lg:sticky lg:top-20 lg:col-span-7">
          {/* Main Result Card */}
          <div className="print-only-full rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold tracking-wide text-slate-500">
                  Estimated Monthly Electricity Bill
                </p>
                <p
                  className="mt-1 font-mono text-4xl font-extrabold tracking-tight text-slate-900 tabular-nums sm:text-[2.65rem]"
                  aria-live="polite"
                >
                  {formatTaka(breakdown.totalBill)}
                </p>
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  {formatNumber(breakdown.units)} kWh usage ·{' '}
                  {breakdown.isLifeline
                    ? 'Lifeline rate applied (≤ 50 units)'
                    : breakdown.units === 0
                    ? 'Fixed charges only'
                    : 'Progressive residential slabs'}
                </p>
              </div>

              <div className="no-print flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-violet-300 hover:bg-violet-50/60 hover:text-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
                >
                  {copied ? (
                    <>
                      <Check
                        className="h-3.5 w-3.5 text-emerald-600"
                        aria-hidden="true"
                      />
                      <span className="text-emerald-700">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy summary</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Print</span>
                </button>
              </div>
            </div>

            {/* Lifeline Info Notice */}
            {breakdown.isLifeline && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900">
                <strong className="font-semibold">Lifeline Tariff Active:</strong>{' '}
                Because total usage is {formatNumber(breakdown.units)} kWh (≤ 50
                units), all units are billed at {formatTaka(rates.lifeline)}/kWh
                without applying Step 1.
              </div>
            )}

            {/* Itemized Cost Rows */}
            <dl className="mt-5 divide-y divide-slate-100 text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600">Energy charge</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatTaka(breakdown.energyCharge)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600">
                  Demand charge{' '}
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    ({formatNumber(inputs.sanctionedLoad)} kW ×{' '}
                    {formatTaka(inputs.demandRate)})
                  </span>
                </dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatTaka(breakdown.demandCharge)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600">Meter rent</dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatTaka(breakdown.meterRent)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600">Other adjustment</dt>
                <dd
                  className={`font-mono font-semibold tabular-nums ${
                    breakdown.otherAdjustment < 0
                      ? 'text-emerald-700'
                      : 'text-slate-900'
                  }`}
                >
                  {formatTaka(breakdown.otherAdjustment)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="font-medium text-slate-800">
                  Subtotal before VAT
                </dt>
                <dd className="font-mono font-bold text-slate-900 tabular-nums">
                  {formatTaka(breakdown.subtotalBeforeVat)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600">
                  VAT{' '}
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    ({formatNumber(breakdown.vatPercent)}%)
                  </span>
                </dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatTaka(breakdown.vatAmount)}
                </dd>
              </div>
              <div className="flex items-center justify-between pt-3 pb-1">
                <dt className="text-slate-600">Effective cost per unit</dt>
                <dd className="font-mono font-semibold text-violet-700 tabular-nums">
                  {breakdown.units > 0
                    ? `${formatTaka(breakdown.effectiveRatePerUnit)} / kWh`
                    : '—'}
                </dd>
              </div>
            </dl>

            {/* Slab Breakdown Table & Horizontal Share Bar */}
            <div className="mt-6 border-t border-slate-100 pt-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Slab-by-Slab Breakdown
                </h3>
                {breakdown.slabItems.length > 0 && (
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {breakdown.slabItems.length}{' '}
                    {breakdown.slabItems.length === 1 ? 'band' : 'bands'} used
                  </span>
                )}
              </div>

              {breakdown.slabItems.length > 0 ? (
                <>
                  {/* Horizontal Stacked Share Bar */}
                  <div
                    className="mb-3 flex h-3 w-full overflow-hidden rounded-full bg-slate-100"
                    role="img"
                    aria-label="Proportion of energy cost across tariff slabs"
                  >
                    {breakdown.slabItems.map((slab) => (
                      <div
                        key={slab.id}
                        style={{ width: `${Math.max(slab.sharePercent, 2)}%` }}
                        className={`${slab.barColor} transition-all duration-200 first:rounded-l-full last:rounded-r-full`}
                        title={`${slab.label}: ${slab.sharePercent.toFixed(1)}% (${formatTaka(slab.amount)})`}
                      />
                    ))}
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                          <th className="py-2 pr-3 font-semibold">Slab</th>
                          <th className="px-3 py-2 text-right font-semibold">
                            Units in slab
                          </th>
                          <th className="px-3 py-2 text-right font-semibold">
                            Rate (BDT/kWh)
                          </th>
                          <th className="py-2 pl-3 text-right font-semibold">
                            Amount (BDT)
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {breakdown.slabItems.map((slab) => (
                          <tr key={slab.id} className="hover:bg-slate-50/70">
                            <td className="py-2.5 pr-3">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`h-2.5 w-2.5 shrink-0 rounded-xs ${slab.dotColor}`}
                                  aria-hidden="true"
                                />
                                <div>
                                  <span className="font-medium text-slate-800">
                                    {slab.label}
                                  </span>
                                  <span className="ml-1.5 hidden text-xs text-slate-400 sm:inline">
                                    {slab.sharePercent.toFixed(0)}%
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-slate-700 tabular-nums">
                              {formatNumber(slab.units)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-slate-700 tabular-nums">
                              {formatTaka(slab.rate)}
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                              {formatTaka(slab.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t border-slate-200 bg-slate-50/60">
                          <td className="py-2.5 pr-3 font-semibold text-slate-800">
                            Total Energy Charge
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono font-semibold text-slate-800 tabular-nums">
                            {formatNumber(breakdown.units)}
                          </td>
                          <td className="px-3 py-2.5 text-right text-slate-400">
                            —
                          </td>
                          <td className="py-2.5 pl-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                            {formatTaka(breakdown.energyCharge)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-5 text-center text-xs text-slate-500">
                  Enter monthly units above 0 kWh to view the slab-by-slab energy
                  breakdown. With 0 units used, only demand charge, meter rent,
                  and adjustments apply.
                </div>
              )}
            </div>
          </div>

          {/* What-If Comparison Table */}
          <div className="no-print rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  What-If Usage Comparison
                </h3>
                <p className="text-xs text-slate-500">
                  Estimated total at common monthly levels using your current
                  load, fees, and rates. Click any row to test it.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-2 pr-3 font-semibold">Units</th>
                    <th className="px-3 py-2 text-right font-semibold">
                      Energy
                    </th>
                    <th className="px-3 py-2 text-right font-semibold">VAT</th>
                    <th className="px-3 py-2 text-right font-semibold">
                      Total Bill
                    </th>
                    <th className="py-2 pl-3 text-right font-semibold">
                      BDT/kWh
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {whatIfRows.map((row) => (
                    <tr
                      key={row.units}
                      onClick={() => updateInput('units', row.units)}
                      className={`cursor-pointer transition-colors ${
                        row.isNearest
                          ? 'bg-violet-50/80 font-medium text-violet-950 hover:bg-violet-100/70'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 pr-3 font-mono tabular-nums">
                        <span className="font-semibold">
                          {row.units} kWh
                        </span>
                        {row.isNearest && (
                          <span className="ml-2 text-[11px] font-sans font-semibold text-violet-700">
                            · Nearest
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-700 tabular-nums">
                        {formatTaka(row.energyCharge)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-600 tabular-nums">
                        {formatTaka(row.vatAmount)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900 tabular-nums">
                        {formatTaka(row.totalBill)}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono text-slate-600 tabular-nums">
                        {formatTaka(row.effectiveRatePerUnit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
