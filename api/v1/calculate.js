import {
  computeElectricityBillApi,
  ESTIMATE_DISCLAIMER,
  TARIFF_SOURCE,
} from '../../lib/electricityBillCore.js';
import {
  applyCorsHeaders,
  MAX_BODY_BYTES,
  readJsonBody,
  sendJson,
} from '../../lib/httpHelpers.js';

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
      message: 'Send a JSON body via HTTP POST to calculate a Bangladesh electricity bill.',
      allowedMethods: ['POST', 'OPTIONS'],
      tariffSource: TARIFF_SOURCE,
      disclaimer: ESTIMATE_DISCLAIMER,
    });
    return;
  }

  const parsed = await readJsonBody(req, MAX_BODY_BYTES);
  if (!parsed.ok) {
    sendJson(res, parsed.status, {
      error: parsed.status === 413 ? 'Payload Too Large' : 'Bad Request',
      message: parsed.error,
    });
    return;
  }

  const outcome = computeElectricityBillApi(parsed.body);
  if (!outcome.ok) {
    sendJson(res, 400, {
      error: 'Bad Request',
      message: outcome.error,
      tariffSource: TARIFF_SOURCE,
      disclaimer: ESTIMATE_DISCLAIMER,
    });
    return;
  }

  sendJson(res, 200, outcome.data);
}
