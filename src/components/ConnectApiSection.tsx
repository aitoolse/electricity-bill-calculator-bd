import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Play,
  Terminal,
} from 'lucide-react';
import {
  ApiBillResult,
  BPDB_SOURCE_URL,
  ESTIMATE_DISCLAIMER,
  formatNumber,
  formatTaka,
  PUBLIC_BASE_URL,
  TARIFF_SOURCE,
} from '../lib/tariff';

const MCP_URL = `${PUBLIC_BASE_URL}/api/mcp`;
const REST_URL = `${PUBLIC_BASE_URL}/api/v1/calculate`;

const MCP_EXAMPLE = `curl -X POST ${MCP_URL} \\
  -H "Content-Type: application/json" \\
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {
      "name": "calculate_electricity_bill",
      "arguments": { "units": 250 }
    }
  }'`;

const REST_EXAMPLE = `curl -X POST ${REST_URL} \\
  -H "Content-Type: application/json" \\
  -d '{
    "units": 250,
    "sanctionedLoadKw": 2,
    "demandChargeRate": 42,
    "meterRent": 40,
    "vatPercent": 5,
    "otherCharges": 0
  }'`;

interface LiveCheckResult {
  mcpStatus: number;
  mcpData: ApiBillResult | null;
  mcpError: string | null;
  restStatus: number;
  restData: ApiBillResult | null;
  restError: string | null;
}

function CopyButton({
  text,
  label = 'Copy',
}: {
  text: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-violet-300 hover:bg-violet-50/60 hover:text-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          <span className="text-emerald-700">Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}

export function ConnectApiSection() {
  const [activeExample, setActiveExample] = useState<'mcp' | 'rest'>('mcp');
  const [testing, setTesting] = useState(false);
  const [liveResult, setLiveResult] = useState<LiveCheckResult | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  const runLiveTest = async () => {
    setTesting(true);
    setTestError(null);

    try {
      const origin =
        typeof window !== 'undefined' ? window.location.origin : '';

      const [mcpRes, restRes] = await Promise.all([
        fetch(`${origin}/api/mcp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'tools/call',
            params: {
              name: 'calculate_electricity_bill',
              arguments: { units: 250 },
            },
          }),
        }),
        fetch(`${origin}/api/v1/calculate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ units: 250 }),
        }),
      ]);

      let mcpData: ApiBillResult | null = null;
      let mcpError: string | null = null;
      try {
        const mcpJson = await mcpRes.json();
        if (!mcpRes.ok) {
          mcpError =
            mcpJson?.error?.message || `MCP HTTP ${mcpRes.status} error`;
        } else if (mcpJson?.error) {
          mcpError = mcpJson.error.message || 'JSON-RPC error';
        } else if (mcpJson?.result?.isError) {
          mcpError =
            mcpJson.result?.content?.[0]?.text || 'Tool returned isError: true';
        } else if (mcpJson?.result?.structuredContent) {
          mcpData = mcpJson.result.structuredContent as ApiBillResult;
        } else {
          mcpError = 'Unexpected MCP response shape.';
        }
      } catch (err) {
        mcpError =
          err instanceof Error ? err.message : 'Invalid MCP JSON response.';
      }

      let restData: ApiBillResult | null = null;
      let restError: string | null = null;
      try {
        const restJson = await restRes.json();
        if (!restRes.ok) {
          restError =
            restJson?.message || `REST HTTP ${restRes.status} error`;
        } else {
          restData = restJson as ApiBillResult;
        }
      } catch (err) {
        restError =
          err instanceof Error ? err.message : 'Invalid REST JSON response.';
      }

      setLiveResult({
        mcpStatus: mcpRes.status,
        mcpData,
        mcpError,
        restStatus: restRes.status,
        restData,
        restError,
      });
    } catch (err) {
      setLiveResult(null);
      setTestError(
        err instanceof Error
          ? err.message
          : 'Unable to reach /api/mcp or /api/v1/calculate on this origin.'
      );
    } finally {
      setTesting(false);
    }
  };

  const activeCode = activeExample === 'mcp' ? MCP_EXAMPLE : REST_EXAMPLE;

  return (
    <section
      id="connect-api"
      aria-labelledby="connect-api-heading"
      className="no-print mx-auto max-w-6xl px-4 pb-8 sm:px-6 lg:px-8"
    >
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="connect-api-heading"
              className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl"
            >
              Connect via MCP &amp; REST API
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Stateless endpoints powered by the exact same BERC June 2026
              calculation core—free, no API key required.
            </p>
          </div>

          <button
            type="button"
            onClick={runLiveTest}
            disabled={testing}
            className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-violet-600/20 transition-all hover:from-violet-700 hover:to-blue-700 disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
          >
            {testing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Testing endpoints...</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Test connection (250 units)</span>
              </>
            )}
          </button>
        </div>

        {/* Endpoint URLs */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800">
                MCP Endpoint (Streamable HTTP · JSON-RPC 2.0)
              </span>
              <CopyButton text={MCP_URL} label="Copy URL" />
            </div>
            <p className="mt-2 break-all font-mono text-xs font-medium text-violet-800">
              {MCP_URL}
            </p>
            <p className="mt-1.5 text-[11px] text-slate-500">
              Tool: <code className="font-mono text-slate-700">calculate_electricity_bill</code> · Methods:{' '}
              <code className="font-mono text-slate-700">initialize</code>,{' '}
              <code className="font-mono text-slate-700">server/discover</code>,{' '}
              <code className="font-mono text-slate-700">tools/list</code>,{' '}
              <code className="font-mono text-slate-700">tools/call</code>,{' '}
              <code className="font-mono text-slate-700">ping</code>
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800">
                REST Endpoint (POST JSON)
              </span>
              <CopyButton text={REST_URL} label="Copy URL" />
            </div>
            <p className="mt-2 break-all font-mono text-xs font-medium text-blue-800">
              {REST_URL}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
              <span>Discovery:</span>
              <a
                href="/mcp.json"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 font-mono font-medium text-violet-700 hover:underline"
              >
                <span>/mcp.json</span>
                <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
              </a>
              <a
                href="/openapi.json"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 font-mono font-medium text-violet-700 hover:underline"
              >
                <span>/openapi.json</span>
                <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
              </a>
              <a
                href="/llms.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 font-mono font-medium text-violet-700 hover:underline"
              >
                <span>/llms.txt</span>
                <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Live Connection Test Output */}
        {(testError || liveResult) && (
          <div
            aria-live="polite"
            className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
              <div className="flex items-center gap-2">
                <Terminal
                  className="h-4 w-4 text-violet-600"
                  aria-hidden="true"
                />
                <span className="text-xs font-bold text-slate-900">
                  Live Endpoint Verification (Current Origin · 250 Units)
                </span>
              </div>
              {liveResult && (
                <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] tabular-nums">
                  <span
                    className={
                      liveResult.mcpData
                        ? 'font-semibold text-emerald-700'
                        : 'font-semibold text-rose-700'
                    }
                  >
                    /api/mcp: HTTP {liveResult.mcpStatus}{' '}
                    {liveResult.mcpData ? 'OK' : 'Error'}
                  </span>
                  <span
                    className={
                      liveResult.restData
                        ? 'font-semibold text-emerald-700'
                        : 'font-semibold text-rose-700'
                    }
                  >
                    /api/v1/calculate: HTTP {liveResult.restStatus}{' '}
                    {liveResult.restData ? 'OK' : 'Error'}
                  </span>
                </div>
              )}
            </div>

            {testError && (
              <p className="mt-3 text-xs font-medium text-rose-700">
                Connection error: {testError}
              </p>
            )}

            {liveResult && (
              <div className="mt-3 space-y-3">
                {(liveResult.mcpError || liveResult.restError) && (
                  <div className="space-y-1 text-xs text-rose-700">
                    {liveResult.mcpError && (
                      <p>MCP error: {liveResult.mcpError}</p>
                    )}
                    {liveResult.restError && (
                      <p>REST error: {liveResult.restError}</p>
                    )}
                  </div>
                )}

                {(liveResult.mcpData || liveResult.restData) && (() => {
                  const data = (liveResult.mcpData || liveResult.restData)!;
                  return (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                      <div className="space-y-1.5 text-xs lg:col-span-5">
                        <p className="text-slate-500">Live returned total</p>
                        <p className="font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                          {data.totalFormatted}
                        </p>
                        <dl className="mt-2 space-y-1 font-mono text-[11px] text-slate-700 tabular-nums">
                          <div className="flex justify-between">
                            <dt>Energy charge</dt>
                            <dd>{formatTaka(data.energyCharge)}</dd>
                          </div>
                          <div className="flex justify-between">
                            <dt>Demand charge</dt>
                            <dd>{formatTaka(data.demandCharge)}</dd>
                          </div>
                          <div className="flex justify-between">
                            <dt>Meter rent</dt>
                            <dd>{formatTaka(data.meterRent)}</dd>
                          </div>
                          <div className="flex justify-between font-semibold text-slate-900">
                            <dt>Subtotal before VAT</dt>
                            <dd>{formatTaka(data.subtotalBeforeVat)}</dd>
                          </div>
                          <div className="flex justify-between">
                            <dt>VAT ({formatNumber(data.vatPercent)}%)</dt>
                            <dd>{formatTaka(data.vatAmount)}</dd>
                          </div>
                        </dl>
                      </div>

                      <div className="overflow-x-auto lg:col-span-7">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                              <th className="py-1.5 pr-2">Slab</th>
                              <th className="px-2 py-1.5 text-right">Units</th>
                              <th className="px-2 py-1.5 text-right">Rate</th>
                              <th className="py-1.5 pl-2 text-right">Amount</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200/70 font-mono tabular-nums">
                            {data.slabBreakdown.map((item) => (
                              <tr key={item.slab}>
                                <td className="py-1.5 pr-2 font-sans font-medium text-slate-800">
                                  {item.slab}
                                </td>
                                <td className="px-2 py-1.5 text-right text-slate-700">
                                  {formatNumber(item.unitsInSlab)}
                                </td>
                                <td className="px-2 py-1.5 text-right text-slate-700">
                                  {formatTaka(item.rate)}
                                </td>
                                <td className="py-1.5 pl-2 text-right font-semibold text-slate-900">
                                  {formatTaka(item.amount)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {/* Request Examples & Parameter Notes */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className="inline-flex rounded-lg bg-slate-100 p-1"
                role="tablist"
                aria-label="API request examples"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeExample === 'mcp'}
                  onClick={() => setActiveExample('mcp')}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                    activeExample === 'mcp'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  MCP JSON-RPC Example
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeExample === 'rest'}
                  onClick={() => setActiveExample('rest')}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                    activeExample === 'rest'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  REST POST Example
                </button>
              </div>
              <CopyButton text={activeCode} label="Copy example" />
            </div>

            <pre className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
              <code>{activeCode}</code>
            </pre>
          </div>

          <div className="space-y-3 text-xs leading-relaxed text-slate-600 lg:col-span-5">
            <h3 className="text-sm font-bold text-slate-900">
              Parameters &amp; Default Values
            </h3>
            <ul className="space-y-1.5 font-mono text-[11px] text-slate-700">
              <li>
                <span className="font-semibold text-slate-900">units</span>{' '}
                (required, ≥ 0): Monthly consumption in kWh.
              </li>
              <li>
                <span className="font-semibold text-slate-900">
                  sanctionedLoadKw
                </span>{' '}
                (default 2),{' '}
                <span className="font-semibold text-slate-900">
                  demandChargeRate
                </span>{' '}
                (default 42 BDT/kW).
              </li>
              <li>
                <span className="font-semibold text-slate-900">meterRent</span>{' '}
                (default 40 BDT),{' '}
                <span className="font-semibold text-slate-900">vatPercent</span>{' '}
                (default 5%).
              </li>
              <li>
                <span className="font-semibold text-slate-900">
                  otherCharges
                </span>{' '}
                (default 0, may be negative for rebate).
              </li>
              <li>
                <span className="font-semibold text-slate-900">rates</span>{' '}
                (optional object): Override{' '}
                <code className="text-violet-700">
                  lifeline (4.63), step1 (5.26), step2 (8.50), step3 (9.10),
                  step4 (9.62), step5 (15.01), step6 (17.35)
                </code>
                .
              </li>
            </ul>

            <p className="border-t border-slate-100 pt-2.5 text-xs text-slate-600">
              <strong className="font-semibold text-slate-800">Source:</strong>{' '}
              {TARIFF_SOURCE}.{' '}
              <a
                href={BPDB_SOURCE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-violet-700 underline decoration-violet-300 underline-offset-2 hover:text-violet-900"
              >
                BPDB tariff page
              </a>
              . {ESTIMATE_DISCLAIMER}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
