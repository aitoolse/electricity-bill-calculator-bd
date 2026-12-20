export const MAX_BODY_BYTES = 16384;

export function applyCorsHeaders(res, allowedMethods = 'POST, OPTIONS') {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', allowedMethods);
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Accept, Mcp-Session-Id'
  );
}

export function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export async function readJsonBody(req, maxBytes = MAX_BODY_BYTES) {
  const headerLength = Number(req.headers?.['content-length']);
  if (Number.isFinite(headerLength) && headerLength > maxBytes) {
    return { ok: false, status: 413, error: 'Payload too large (max 16KB).' };
  }

  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > maxBytes) {
        return { ok: false, status: 413, error: 'Payload too large (max 16KB).' };
      }
      try {
        return { ok: true, body: JSON.parse(req.body) };
      } catch {
        return { ok: false, status: 400, error: 'Invalid JSON payload.' };
      }
    }

    if (Buffer.isBuffer(req.body)) {
      if (req.body.length > maxBytes) {
        return { ok: false, status: 413, error: 'Payload too large (max 16KB).' };
      }
      try {
        return { ok: true, body: JSON.parse(req.body.toString('utf8')) };
      } catch {
        return { ok: false, status: 400, error: 'Invalid JSON payload.' };
      }
    }

    try {
      const serialized = JSON.stringify(req.body);
      if (serialized && Buffer.byteLength(serialized, 'utf8') > maxBytes) {
        return { ok: false, status: 413, error: 'Payload too large (max 16KB).' };
      }
      return { ok: true, body: req.body };
    } catch {
      return { ok: false, status: 400, error: 'Invalid JSON payload.' };
    }
  }

  return new Promise((resolve) => {
    const chunks = [];
    let totalBytes = 0;
    let settled = false;

    req.on('data', (chunk) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > maxBytes) {
        settled = true;
        resolve({
          ok: false,
          status: 413,
          error: 'Payload too large (max 16KB).',
        });
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({ ok: false, status: 400, error: 'Empty request body.' });
        return;
      }
      try {
        resolve({ ok: true, body: JSON.parse(raw) });
      } catch {
        resolve({ ok: false, status: 400, error: 'Invalid JSON payload.' });
      }
    });

    req.on('error', () => {
      if (settled) return;
      settled = true;
      resolve({ ok: false, status: 400, error: 'Unable to read request body.' });
    });
  });
}
