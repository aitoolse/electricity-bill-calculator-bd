/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Header } from './components/Header';
import { CalculatorSection } from './components/CalculatorSection';
import { ConnectApiSection } from './components/ConnectApiSection';
import { SeoContentSection } from './components/SeoContentSection';
import { Footer } from './components/Footer';

export default function App() {
  return (
    <div className="flex min-h-screen flex-col text-slate-900">
      <Header />

      <main className="flex-1">
        {/* Compact Above-the-Fold Hero */}
        <section
          aria-labelledby="hero-title"
          className="no-print mx-auto max-w-6xl px-4 pt-6 pb-5 sm:px-6 sm:pt-8 sm:pb-6 lg:px-8"
        >
          <div className="flex flex-col gap-2.5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <h1
                id="hero-title"
                className="text-2xl font-extrabold tracking-tight text-slate-900 [text-wrap:balance] sm:text-3xl lg:text-[2.15rem]"
              >
                Electricity Bill Calculator{' '}
                <span className="bg-gradient-to-r from-violet-600 to-blue-600 bg-clip-text text-transparent">
                  Bangladesh
                </span>
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                Convert monthly kWh units into an accurate residential bill
                estimate with progressive slab breakdown, 5% VAT, and demand
                charge.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-slate-600 md:justify-end">
              <span className="whitespace-nowrap text-violet-700">
                BERC June 2026 tariff
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="whitespace-nowrap">Editable rates</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="whitespace-nowrap">Free • No signup</span>
            </div>
          </div>
        </section>

        <CalculatorSection />
        <ConnectApiSection />
        <SeoContentSection />
      </main>

      <Footer />
    </div>
  );
}
