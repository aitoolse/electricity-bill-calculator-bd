import {
  BERC_JUNE_2026_RATES,
  computeElectricityBillApi,
  DEFAULT_DEMAND_RATE,
  DEFAULT_METER_RENT,
  DEFAULT_OTHER_CHARGES,
  DEFAULT_SANCTIONED_LOAD_KW,
  DEFAULT_VAT_PERCENT,
  ESTIMATE_DISCLAIMER,
  PUBLIC_BASE_URL,
  TARIFF_SOURCE,
} from '../lib/electricityBillCore.js';
import {
  applyCorsHeaders,
  MAX_BODY_BYTES,
  readJsonBody,
  sendJson,
} from '../lib/httpHelpers.js';

const SERVER_INFO = {
  name: 'aitoolse-electricity-bill-bd',
  version: '1.0.0',
};

const CALCULATE_TOOL = {
  name: 'calculate_electricity_bill',
  title: 'Calculate Bangladesh Electricity Bill (BERC June 2026)',
  description:
    'Calculate an estimated Bangladesh LT-A residential electricity bill in BDT (৳) using the BERC retail tariff order dated 3 June 2026 (4 June 2026 correction), including progressive slab charges (or ≤50 kWh lifeline rate), demand charge, meter rent, adjustments, and 5% VAT. Estimate only, not an official utility bill.',
  inputSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['units'],
    properties: {
      units: {
        type: 'number',
        minimum: 0,
        description: 'Monthly electricity consumption in kWh (required, >= 0).',
      },
      sanctionedLoadKw: {
        type: 'number',
        minimum: 0,
        default: DEFAULT_SANCTIONED_LOAD_KW,
        description: 'Sanctioned meter load in kW (default: 2).',
      },
      demandChargeRate: {
        type: 'number',
        minimum: 0,
        default: DEFAULT_DEMAND_RATE,
        description: 'Demand charge rate in Tk/kW/month (default: 42).',
      },
      meterRent: {
        type: 'number',
        minimum: 0,
        default: DEFAULT_METER_RENT,
        description: 'Monthly meter rent in Tk (default: 40). Set 0 if waived/prepaid.',
      },
      vatPercent: {
        type: 'number',
        minimum: 0,
        default: DEFAULT_VAT_PERCENT,
        description: 'VAT percentage applied to subtotal before VAT (default: 5).',
      },
      otherCharges: {
        type: 'number',
        default: DEFAULT_OTHER_CHARGES,
        description:
          'Other charges or adjustments in Tk (default: 0). May be negative for a rebate.',
      },
      rates: {
        type: 'object',
        additionalProperties: false,
        description:
          'Optional slab rate overrides in Tk/kWh (defaults: BERC June 2026 LT-A residential).',
        properties: {
          lifeline: { type: 'number', minimum: 0, default: BERC_JUNE_2026_RATES.lifeline },
          step1: { type: 'number', minimum: 0, default: BERC_JUNE_2026_RATES.step1 },
          step2: { type: 'number', minimum: 0, default: BERC_JUNE_2026_RATES.step2 },
          step3: { type: 'number', minimum: 0, default: BERC_JUNE_2026_RATES.step3 },
          step4: { type: 'number', minimum: 0, default: BERC_JUNE_2026_RATES.step4 },
          step5: { type: 'number', minimum: 0, default: BERC_JUNE_2026_RATES.step5 },
          step6: { type: 'number', minimum: 0, default: BERC_JUNE_2026_RATES.step6 },
        },
      },
    },
  },
  outputSchema: {
    type: 'object',
    required: [
      'units',
      'energyCharge',
      'demandCharge',
      'meterRent',
      'otherCharges',
      'subtotalBeforeVat',
      'vatAmount',
      'vatPercent',
      'total',
      'totalFormatted',
      'effectivePerUnit',
      'slabBreakdown',
      'inputs',
      'tariffSource',
      'disclaimer',
      'deepLinkUrl',
    ],
    properties: {
      units: { type: 'number' },
      energyCharge: { type: 'number' },
      demandCharge: { type: 'number' },
      meterRent: { type: 'number' },
      otherCharges: { type: 'number' },
      subtotalBeforeVat: { type: 'number' },
      vatAmount: { type: 'number' },
      vatPercent: { type: 'number' },
      total: { type: 'number' },
      totalFormatted: { type: 'string' },
      effectivePerUnit: { type: 'number' },
      isLifeline: { type: 'boolean' },
      slabBreakdown: {
        type: 'array',
        items: {
          type: 'object',
          required: ['slab', 'unitsInSlab', 'rate', 'amount'],
          properties: {
            slab: { type: 'string' },
            unitsInSlab: { type: 'number' },
            rate: { type: 'number' },
            amount: { type: 'number' },
          },
        },
      },
      inputs: { type: 'object' },
      tariffSource: { type: 'string' },
      disclaimer: { type: 'string' },
      deepLinkUrl: { type: 'string' },
    },
  },
};

function jsonRpcError(id, code, message, data) {
  return {
    jsonrpc: '2.0',
    id: id ?? null,
    error: data !== undefined ? { code, message, data } : { code, message },
  };
}

export default async function handler(req, res) {
  applyCorsHeaders(res, 'POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    sendJson(res, 405, {
      error: 'Method Not Allowed',
      message:
        'This stateless MCP Streamable HTTP endpoint accepts JSON-RPC 2.0 requests via HTTP POST.',
      endpoint: `${PUBLIC_BASE_URL}/api/mcp`,
      transport: 'streamable-http',
      methods: ['initialize', 'ping', 'server/discover', 'tools/list', 'tools/call'],
      tools: [CALCULATE_TOOL.name],
      tariffSource: TARIFF_SOURCE,
      disclaimer: ESTIMATE_DISCLAIMER,
    });
    return;
  }

  const parsed = await readJsonBody(req, MAX_BODY_BYTES);
  if (!parsed.ok) {
    if (parsed.status === 413) {
      sendJson(res, 413, jsonRpcError(null, -32600, parsed.error));
    } else {
      sendJson(res, 400, jsonRpcError(null, -32700, `Parse error: ${parsed.error}`));
    }
    return;
  }

  const msg = parsed.body;
  if (
    !msg ||
    typeof msg !== 'object' ||
    Array.isArray(msg) ||
    msg.jsonrpc !== '2.0' ||
    typeof msg.method !== 'string' ||
    !msg.method.trim()
  ) {
    sendJson(
      res,
      400,
      jsonRpcError(msg?.id ?? null, -32600, 'Invalid JSON-RPC 2.0 request.')
    );
    return;
  }

  const isNotification =
    !Object.prototype.hasOwnProperty.call(msg, 'id') || msg.id === undefined;

  if (isNotification || msg.method.startsWith('notifications/')) {
    res.statusCode = 202;
    res.end();
    return;
  }

  const { id, method, params } = msg;

  switch (method) {
    case 'initialize': {
      sendJson(res, 200, {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2025-03-26',
          capabilities: {
            tools: {},
          },
          serverInfo: SERVER_INFO,
          instructions: `${TARIFF_SOURCE}. ${ESTIMATE_DISCLAIMER}`,
        },
      });
      return;
    }

    case 'ping': {
      sendJson(res, 200, {
        jsonrpc: '2.0',
        id,
        result: {},
      });
      return;
    }

    case 'server/discover': {
      sendJson(res, 200, {
        jsonrpc: '2.0',
        id,
        result: {
          ...SERVER_INFO,
          transport: 'streamable-http',
          endpoint: `${PUBLIC_BASE_URL}/api/mcp`,
          tools: [CALCULATE_TOOL],
          tariffSource: TARIFF_SOURCE,
          disclaimer: ESTIMATE_DISCLAIMER,
        },
      });
      return;
    }

    case 'tools/list': {
      sendJson(res, 200, {
        jsonrpc: '2.0',
        id,
        result: {
          tools: [CALCULATE_TOOL],
        },
      });
      return;
    }

    case 'tools/call': {
      if (!params || typeof params !== 'object' || Array.isArray(params)) {
        sendJson(
          res,
          200,
          jsonRpcError(id, -32602, 'Invalid params: expected object with "name" and "arguments".')
        );
        return;
      }

      if (params.name !== CALCULATE_TOOL.name) {
        sendJson(
          res,
          200,
          jsonRpcError(id, -32602, `Unknown tool "${String(params.name)}".`)
        );
        return;
      }

      const outcome = computeElectricityBillApi(params.arguments);
      if (!outcome.ok) {
        sendJson(res, 200, {
          jsonrpc: '2.0',
          id,
          result: {
            isError: true,
            content: [
              {
                type: 'text',
                text: JSON.stringify(
                  {
                    error: outcome.error,
                    tariffSource: TARIFF_SOURCE,
                    disclaimer: ESTIMATE_DISCLAIMER,
                  },
                  null,
                  2
                ),
              },
            ],
          },
        });
        return;
      }

      sendJson(res, 200, {
        jsonrpc: '2.0',
        id,
        result: {
          content: [
            {
              type: 'text',
              text: JSON.stringify(outcome.data, null, 2),
            },
          ],
          structuredContent: outcome.data,
        },
      });
      return;
    }

    default: {
      sendJson(
        res,
        200,
        jsonRpcError(id, -32601, `Method not found: ${method}`)
      );
    }
  }
}
