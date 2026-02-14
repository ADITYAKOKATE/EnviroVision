function getClient() {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token) return null;
  try {
    // Lazy require to avoid crashing when module not installed in dev
    // and to allow boot without credentials
    const twilio = require('twilio');
    return twilio(sid, token);
  } catch {
    return null;
  }
}

function onlyDigits(n) {
  return String(n || '').replace(/\D/g, '');
}

function normalizeE164(n) {
  const input = String(n || '').trim();
  if (!input) return '';
  if (input.startsWith('+')) return input;
  const cc = (process.env.TWILIO_DEFAULT_COUNTRY_CODE || '').trim(); // e.g. "+91" or "+1"
  if (cc && cc.startsWith('+')) return cc + onlyDigits(input);
  return `+${onlyDigits(input)}`; // fallback best-effort
}

async function sendSms(to, body) {
  const client = getClient();
  const fromRaw = process.env.TWILIO_FROM_NUMBER;
  const from = normalizeE164(fromRaw);
  const dest = normalizeE164(to);
  // Prevent self-send (Twilio rejects when to==from)
  if (onlyDigits(dest) && onlyDigits(from) && onlyDigits(dest) === onlyDigits(from)) {
    console.warn('[SMS] Skipped sending: to_equals_from', { to: dest, from });
    return { ok: false, skipped: true, reason: 'to_equals_from' };
  }
  if (!client || !from || !to || !body) {
    console.warn('[SMS] Skipped sending:', {
      reason: !client ? 'no_twilio_client' : (!from ? 'no_from_number' : (!to ? 'no_recipient' : (!body ? 'no_body' : 'unknown'))),
      to: dest || to,
      hasClient: !!client,
      hasFrom: !!from
    });
    return { ok: false, skipped: true };
  }
  try {
    console.log(`[SMS] Sending to ${dest} from ${from}: ${String(body).slice(0, 100)}${String(body).length > 100 ? '…' : ''}`);
    const res = await client.messages.create({ to: dest, from, body });
    console.log(`[SMS] Sent OK to ${dest} (sid=${res.sid})`);
    return { ok: true, sid: res.sid };
  } catch (e) {
    console.error(`[SMS] Failed to ${dest}: ${e?.message || 'send failed'}`);
    return { ok: false, error: e?.message || 'send failed' };
  }
}

module.exports = { sendSms };


