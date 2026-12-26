import { useState } from 'react';
import { ChevronDown, ExternalLink } from 'lucide-react';
import { BPDB_SOURCE_URL } from '../lib/tariff';

const TARIFF_TABLE_ROWS = [
  {
    slab: 'Lifeline (0–50 units)',
    rule: 'Only when total monthly usage is 50 kWh or less',
    rate: 'BDT 4.63',
    notes: 'Replaces Step 1; all units billed at BDT 4.63',
  },
  {
    slab: 'Step 1 (0–75 units)',
    rule: 'First 75 units when total usage exceeds 50 kWh',
    rate: 'BDT 5.26',
    notes: 'Maximum 75 units in this band (up to BDT 394.50)',
  },
  {
    slab: 'Step 2 (76–200 units)',
    rule: 'Next 125 units',
    rate: 'BDT 8.50',
    notes: 'Maximum 125 units in this band (up to BDT 1,062.50)',
  },
  {
    slab: 'Step 3 (201–300 units)',
    rule: 'Next 100 units',
    rate: 'BDT 9.10',
    notes: 'Maximum 100 units in this band (up to BDT 910.00)',
  },
  {
    slab: 'Step 4 (301–400 units)',
    rule: 'Next 100 units',
    rate: 'BDT 9.62',
    notes: 'Maximum 100 units in this band (up to BDT 962.00)',
  },
  {
    slab: 'Step 5 (401–600 units)',
    rule: 'Next 200 units',
    rate: 'BDT 15.01',
    notes: 'Major rate jump above 400 units (up to BDT 3,002.00)',
  },
  {
    slab: 'Step 6 (Above 600 units)',
    rule: 'All units beyond 600 kWh',
    rate: 'BDT 17.35',
    notes: 'Highest residential LT-A marginal slab rate',
  },
];

const FAQS = [
  {
    q: 'What is the current residential electricity unit price in Bangladesh?',
    a: 'Under the BERC retail tariff order dated 3 June 2026 (with the 4 June 2026 correction), LT-A residential rates start at BDT 4.63/kWh for lifeline users (≤50 units) and progress from BDT 5.26/kWh (first 75 units) up to BDT 17.35/kWh above 600 units.',
  },
  {
    q: 'How is the 5% VAT calculated on my electricity bill?',
    a: 'In Bangladesh, 5% VAT is applied to the subtotal before VAT—which includes your slab-based energy charge, monthly demand charge, meter rent, and applicable adjustments. For example, on a BDT 2,036.00 subtotal, 5% VAT adds BDT 101.80 for a BDT 2,137.80 total.',
  },
  {
    q: 'What is the demand charge and how is it calculated?',
    a: 'The demand charge is a fixed monthly fee based on your connection’s sanctioned load (in kW), regardless of how many units you consume. For LT-A residential consumers, the standard BERC June 2026 rate is BDT 42 per kW per month—so a 2 kW meter carries a BDT 84.00 monthly demand charge.',
  },
  {
    q: 'How does the 50-unit lifeline limit work?',
    a: 'If your total monthly consumption is 50 kWh or lower, every unit is billed at the subsidized lifeline rate of BDT 4.63/kWh. If you consume 51 kWh or more, you lose lifeline eligibility for that cycle and all units from 1 to 75 are billed at the Step 1 rate of BDT 5.26/kWh.',
  },
  {
    q: 'Why might my DESCO, DPDC, BPDB, NESCO, or Palli Bidyut bill differ slightly?',
    a: 'Utilities may apply different meter rents (or zero meter rent on certain single-phase or prepaid connections), arrears, late payment surcharges, minimum bill rules, rebate credits, or fractional cent rounding. You can edit meter rent, demand rate, adjustments, and individual slab rates in the calculator above to match your bill.',
  },
  {
    q: 'Is there a difference between prepaid and postpaid electricity bills?',
    a: 'Yes. Prepaid meters often deduct fixed charges (demand charge and meter rent) on the first recharge of the month and may include a small prepaid rebate (typically 1% on energy charges depending on the utility). You can model rebates using the negative adjustment field and set meter rent to 0 if not charged.',
  },
];

export function SeoContentSection() {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 pt-4 pb-16 sm:px-6 lg:px-8">
      {/* SECTION: FULL TARIFF SLAB TABLE */}
      <section
        id="tariff"
        aria-labelledby="tariff-heading"
        className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="max-w-3xl">
          <h2
            id="tariff-heading"
            className="text-2xl font-bold tracking-tight text-slate-900"
          >
            Bangladesh Residential Electricity Tariff Slabs (BERC June 2026)
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
            Residential (LT-A) consumers in Bangladesh are billed progressively:
            instead of paying one flat rate for your entire meter reading, each
            portion of your consumption is priced within its corresponding slab.
          </p>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-3 pr-4 font-semibold">Tariff Slab</th>
                <th className="px-4 py-3 font-semibold">Unit Band Rule</th>
                <th className="px-4 py-3 text-right font-semibold">
                  Rate (BDT/kWh)
                </th>
                <th className="py-3 pl-4 font-semibold">Billing Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {TARIFF_TABLE_ROWS.map((row) => (
                <tr key={row.slab} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                    {row.slab}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{row.rule}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-violet-700 tabular-nums whitespace-nowrap">
                    {row.rate}
                  </td>
                  <td className="py-3 pl-4 text-slate-600">{row.notes}</td>
                </tr>
              ))}
              <tr className="bg-slate-50/70">
                <td className="py-3 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                  Demand Charge (LT-A)
                </td>
                <td className="px-4 py-3 text-slate-600">
                  Monthly fixed fee per kW of sanctioned load
                </td>
                <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                  BDT 42.00 / kW
                </td>
                <td className="py-3 pl-4 text-slate-600">
                  Charged monthly regardless of kWh used
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-slate-500">
          Default rates: Bangladesh Energy Regulatory Commission (BERC) retail
          tariff order dated 3 June 2026, effective from the June 2026 billing
          cycle, with the 4 June 2026 correction keeping lifeline (BDT 4.63) and
          first step (BDT 5.26) unchanged. Demand charge LT-A residential
          BDT 42/kW/month. Source:{' '}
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
      </section>

      {/* SECTION: HOW IT WORKS + WORKED 250-UNIT EXAMPLE */}
      <section
        id="how-it-works"
        aria-labelledby="how-it-works-heading"
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8 lg:col-span-6">
          <h2
            id="how-it-works-heading"
            className="text-2xl font-bold tracking-tight text-slate-900"
          >
            How Electricity Bill Calculation Works
          </h2>
          <ol className="mt-5 space-y-4 text-sm leading-relaxed text-slate-600">
            <li>
              <strong className="font-semibold text-slate-900">
                1. Check Lifeline Eligibility (≤ 50 kWh):
              </strong>{' '}
              If monthly usage is 50 units or fewer, multiply all units by the
              lifeline rate (BDT 4.63/kWh). Do not split into Step 1.
            </li>
            <li>
              <strong className="font-semibold text-slate-900">
                2. Apply Progressive Slabs (&gt; 50 kWh):
              </strong>{' '}
              Distribute total units across cumulative bands—first 75 at Step 1
              (BDT 5.26), next 125 at Step 2 (BDT 8.50), next 100 at Step 3 (BDT 9.10),
              next 100 at Step 4 (BDT 9.62), next 200 at Step 5 (BDT 15.01), and any
              remaining units at Step 6 (BDT 17.35).
            </li>
            <li>
              <strong className="font-semibold text-slate-900">
                3. Add Fixed &amp; Account Charges:
              </strong>{' '}
              Calculate{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
                Demand Charge = Sanctioned Load (kW) × BDT 42
              </code>
              , then add Meter Rent and any arrears or rebates.
            </li>
            <li>
              <strong className="font-semibold text-slate-900">
                4. Add 5% VAT for Final Total:
              </strong>{' '}
              Sum Energy Charge + Demand Charge + Meter Rent + Adjustments to
              get the Subtotal before VAT. Multiply by 5% to get VAT, then add
              VAT to reach the Total Payable Bill.
            </li>
          </ol>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8 lg:col-span-6">
          <h3 className="text-lg font-bold text-slate-900">
            Worked Example: 250 Units (2 kW Load, BDT 40 Meter Rent, 5% VAT)
          </h3>
          <p className="mt-1.5 text-sm text-slate-600">
            Step-by-step math matching the calculator defaults:
          </p>
          <dl className="mt-4 divide-y divide-slate-100 text-sm">
            <div className="flex items-center justify-between py-2">
              <dt className="text-slate-600">Step 1: 75 kWh × BDT 5.26</dt>
              <dd className="font-mono font-medium text-slate-900 tabular-nums">
                BDT 394.50
              </dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="text-slate-600">Step 2: 125 kWh × BDT 8.50</dt>
              <dd className="font-mono font-medium text-slate-900 tabular-nums">
                BDT 1,062.50
              </dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="text-slate-600">Step 3: 50 kWh × BDT 9.10</dt>
              <dd className="font-mono font-medium text-slate-900 tabular-nums">
                BDT 455.00
              </dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="font-semibold text-slate-800">Energy Charge</dt>
              <dd className="font-mono font-bold text-slate-900 tabular-nums">
                BDT 1,912.00
              </dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="text-slate-600">Demand Charge (2 kW × BDT 42)</dt>
              <dd className="font-mono font-medium text-slate-900 tabular-nums">
                BDT 84.00
              </dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="text-slate-600">Meter Rent</dt>
              <dd className="font-mono font-medium text-slate-900 tabular-nums">
                BDT 40.00
              </dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="font-semibold text-slate-800">
                Subtotal Before VAT
              </dt>
              <dd className="font-mono font-bold text-slate-900 tabular-nums">
                BDT 2,036.00
              </dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="text-slate-600">VAT (5% of BDT 2,036.00)</dt>
              <dd className="font-mono font-medium text-slate-900 tabular-nums">
                BDT 101.80
              </dd>
            </div>
            <div className="flex items-center justify-between pt-3">
              <dt className="font-bold text-slate-900">Final Estimated Bill</dt>
              <dd className="font-mono text-base font-extrabold text-violet-700 tabular-nums">
                BDT 2,137.80
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* SECTION: KEY CONCEPTS (DEMAND CHARGE, 400-UNIT JUMP, LIFELINE, TIPS) */}
      <section
        aria-label="Understanding Bangladesh electricity charges"
        className="grid grid-cols-1 gap-6 md:grid-cols-2"
      >
        <article className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900">
            What Is Demand Charge?
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Your demand charge pays for the grid capacity reserved for your
            meter’s sanctioned load (measured in kW). Even if your apartment is
            vacant for a month and uses 0 kWh, your utility bills BDT 42 per kW
            of sanctioned load. Checking your sanctioned load on your meter
            paper or bill ensures you are not paying for more kW capacity than
            your household needs.
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900">
            Why Does the Bill Jump After 400 Units?
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Up to 400 kWh, the marginal unit rate increases gradually—from
            BDT 8.50 (Step 2) to BDT 9.10 (Step 3) and BDT 9.62 (Step 4). Crossing
            400 kWh pushes additional units into Step 5 at{' '}
            <strong className="font-semibold text-slate-900">
              BDT 15.01/kWh
            </strong>
            —a 56% jump per unit—and above 600 kWh rises further to BDT
            17.35/kWh. Running multiple air conditioners in summer often pushes
            households into Step 5 and Step 6.
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900">
            Lifeline Explained (≤ 50 Units)
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            The lifeline slab (BDT 4.63/kWh) supports low-consumption
            households. If your monthly reading is 50 units, energy costs BDT
            231.50 (total BDT 373.28 with 2 kW load, BDT 40 meter rent, and 5%
            VAT). However, at 51 units, the entire consumption moves to Step 1
            (BDT 5.26/kWh), so staying at or under 50 units keeps bills
            noticeably lower.
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900">
            Practical Tips to Stay in a Lower Slab
          </h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-slate-600">
            <li>
              Keep inverter ACs at 25–26°C with clean filters to prevent crossing
              the 400-unit threshold.
            </li>
            <li>
              Use a timer or fan mode overnight—saving just 3 kWh per day trims
              about 90 kWh per billing cycle.
            </li>
            <li>
              Check meter readings mid-month so you know before entering Step 5
              (401+ kWh) or Step 6 (601+ kWh).
            </li>
          </ul>
        </article>
      </section>

      {/* SECTION: FAQ ACCORDION */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8"
      >
        <h2
          id="faq-heading"
          className="text-2xl font-bold tracking-tight text-slate-900"
        >
          Frequently Asked Questions
        </h2>

        <div className="mt-5 divide-y divide-slate-200">
          {FAQS.map((item, idx) => {
            const isOpen = openFaqIndex === idx;
            const panelId = `faq-panel-${idx}`;
            return (
              <div key={item.q} className="py-1">
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className="flex w-full items-center justify-between gap-4 py-3.5 text-left text-sm font-semibold text-slate-900 transition-colors hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 sm:text-base"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-violet-600' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div
                    id={panelId}
                    className="pb-4 text-sm leading-relaxed text-slate-600"
                  >
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
