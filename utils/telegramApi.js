/**
 * Telegram Bot API Client (Low-Level HTTP Wrapper)
 * PPAW Week 14 — Integrasi Telegram Bot API & Long Polling
 * Menggunakan native fetch Node.js tanpa membocorkan TELEGRAM_BOT_TOKEN pada log/error.
 */

const TELEGRAM_API_BASE = 'https://api.telegram.org';

function getBotToken() {
  return (process.env.TELEGRAM_BOT_TOKEN || '').trim();
}

function getAdminChatId() {
  return (process.env.TELEGRAM_CHAT_ID || '').trim();
}

function isTelegramConfigured() {
  return Boolean(getBotToken());
}

/**
 * Memanggil method Telegram Bot API secara aman
 * @param {string} method Nama method Telegram (misal: 'sendMessage', 'getUpdates', 'getMe')
 * @param {Object} payload Body JSON
 * @param {number} timeoutMs Timeout request
 */
async function callTelegramApi(method, payload = {}, timeoutMs = 15000) {
  const token = getBotToken();
  if (!token) {
    return { ok: false, error: 'TELEGRAM_BOT_TOKEN belum dikonfigurasi pada file .env' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${TELEGRAM_API_BASE}/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    const data = await response.json();
    if (!response.ok || !data.ok) {
      return {
        ok: false,
        status: response.status,
        error: data.description || `Telegram API error (${response.status})`
      };
    }

    return { ok: true, result: data.result };
  } catch (err) {
    return {
      ok: false,
      error: err.name === 'AbortError' ? 'Telegram API timeout' : err.message
    };
  } finally {
    clearTimeout(timer);
  }
}

async function sendMessage(chatId, text, extra = {}) {
  if (!chatId) {
    return { ok: false, error: 'chatId tujuan tidak tersedia' };
  }
  return callTelegramApi('sendMessage', {
    chat_id: String(chatId),
    text: String(text),
    parse_mode: extra.parse_mode || 'HTML',
    ...extra
  });
}

async function getUpdates(offset = 0, timeoutSec = 20) {
  return callTelegramApi(
    'getUpdates',
    {
      offset,
      timeout: timeoutSec,
      allowed_updates: ['message']
    },
    (timeoutSec + 10) * 1000
  );
}

async function getMe() {
  return callTelegramApi('getMe', {}, 8000);
}

module.exports = {
  getBotToken,
  getAdminChatId,
  isTelegramConfigured,
  callTelegramApi,
  sendMessage,
  getUpdates,
  getMe
};
