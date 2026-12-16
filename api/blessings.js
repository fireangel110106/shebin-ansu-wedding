// Secure server-side guestbook API for Vercel.
// Required server-only environment variables:
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
const MAX_NAME = 60;
const MAX_MESSAGE = 500;

function send(res, status, payload) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  return res.status(status).json(payload);
}

function validOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // Same-origin form clients may omit Origin.
  try {
    return new URL(origin).host === req.headers.host;
  } catch (_) {
    return false;
  }
}

function getConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return { url: url.replace(/\/+$/, ''), key };
}

async function supabaseRequest(config, path, options = {}) {
  const response = await fetch(config.url + '/rest/v1/' + path, {
    ...options,
    headers: {
      apikey: config.key,
      Authorization: 'Bearer ' + config.key,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const raw = await response.text();
  let data = null;
  try { data = raw ? JSON.parse(raw) : null; } catch (_) { data = null; }
  if (!response.ok) {
    // Log only a generic marker; never return database details or secrets to visitors.
    console.error('Supabase guestbook request failed with status', response.status);
    const error = new Error('Database request failed');
    error.status = response.status;
    throw error;
  }
  return data;
}

module.exports = async function handler(req, res) {
  if (!['GET', 'POST'].includes(req.method)) {
    res.setHeader('Allow', 'GET, POST');
    return send(res, 405, { error: 'Method not allowed.' });
  }
  if (!validOrigin(req)) return send(res, 403, { error: 'Request origin not allowed.' });

  const config = getConfig();
  if (!config) return send(res, 503, { error: 'Guestbook is temporarily unavailable. Please try again later.' });

  if (req.method === 'GET') {
    try {
      const rows = await supabaseRequest(
        config,
        'blessings?select=id,name,message,created_at&is_approved=eq.true&order=created_at.desc&limit=100',
        { method: 'GET' }
      );
      return send(res, 200, { blessings: Array.isArray(rows) ? rows : [] });
    } catch (_) {
      return send(res, 502, { error: 'We could not load blessings right now. Please refresh and try again.' });
    }
  }

  const contentType = String(req.headers['content-type'] || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    return send(res, 415, { error: 'Please submit the blessing using the website form.' });
  }
  const contentLength = Number(req.headers['content-length'] || 0);
  if (contentLength > 12000) return send(res, 413, { error: 'Your submission is too large.' });

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (_) { return send(res, 400, { error: 'Invalid submission format.' }); }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return send(res, 400, { error: 'Invalid submission format.' });
  }
  const allowed = new Set(['name', 'message', 'website']);
  if (Object.keys(body).some((key) => !allowed.has(key))) {
    return send(res, 400, { error: 'Please check your submission and try again.' });
  }

  // Hidden honeypot: normal visitors never see or fill this field.
  if (typeof body.website === 'string' && body.website.trim()) {
    return send(res, 200, { message: 'Thank you for your submission.' });
  }

  if (typeof body.name !== 'string' || typeof body.message !== 'string') {
    return send(res, 400, { error: 'Please enter your name and blessing.' });
  }
  const name = body.name.trim();
  const message = body.message.trim();
  if (!name || name.length > MAX_NAME) {
    return send(res, 400, { error: 'Your name must be between 1 and 60 characters.' });
  }
  if (message.length < 3 || message.length > MAX_MESSAGE) {
    return send(res, 400, { error: 'Your blessing must be between 3 and 500 characters.' });
  }

  try {
    await supabaseRequest(config, 'blessings', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ name, message, is_approved: false })
    });
    return send(res, 201, {
      message: 'Thank you! Your blessing has been received and is awaiting approval.'
    });
  } catch (_) {
    return send(res, 502, { error: 'We could not save your blessing. Please try again in a moment.' });
  }
};
