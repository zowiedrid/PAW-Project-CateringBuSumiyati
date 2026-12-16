/**
 * Telegram Notification & Long Polling Service
 * PPAW Week 14 — Notifikasi Bisnis Otomatis & Manajemen Single-Instance Long Polling
 */

const telegramApi = require('../utils/telegramApi');
const { formatRupiah } = require('../utils/currency');
const { escapeHtml } = require('../utils/sanitize');

// State singleton untuk memastikan hanya 1 proses polling aktif per token
let pollingActive = false;
let pollingOffset = 0;
let pollingLoopPromise = null;

/**
 * Mengirim notifikasi ke Admin Telegram secara aman (non-blocking & fault-tolerant).
 * Kegagalan pengiriman Telegram TIDAK PERNAH membatalkan atau menggagalkan proses bisnis web.
 */
async function notifyAdmin(htmlMessage) {
  const adminChatId = telegramApi.getAdminChatId();
  if (!telegramApi.isTelegramConfigured() || !adminChatId) {
    return { ok: false, skipped: true, reason: 'Telegram belum dikonfigurasi (TOKEN / CHAT_ID kosong)' };
  }

  try {
    const res = await telegramApi.sendMessage(adminChatId, htmlMessage, { parse_mode: 'HTML' });
    if (!res.ok) {
      console.warn(`⚠️  [TELEGRAM NOTIFY WARN]: Gagal mengirim notifikasi (${res.error})`);
    }
    return res;
  } catch (err) {
    console.warn(`⚠️  [TELEGRAM NOTIFY ERROR]: ${err.message}`);
    return { ok: false, error: err.message };
  }
}

/**
 * Format & kirim notifikasi ketika Admin menambah menu baru via Web/API (POST /api/produk)
 */
async function notifyProductCreated(product) {
  const msg =
    `🆕 <b>MENU BARU DITAMBAHKAN</b>\n\n` +
    `ID Menu: <code>#${escapeHtml(product.id)}</code>\n` +
    `Nama Menu: <b>${escapeHtml(product.nama)}</b>\n` +
    `Kategori: ${escapeHtml(product.kategori)}\n` +
    `Harga: <b>${formatRupiah(product.harga)}</b>\n` +
    `Stok Awal: <b>${escapeHtml(product.stok)} porsi</b>\n\n` +
    `Status: ✅ Berhasil disimpan ke PostgreSQL\n` +
    `Waktu: ${new Date().toLocaleString('id-ID')}`;
  return notifyAdmin(msg);
}

/**
 * Format & kirim notifikasi ketika Admin memperbarui menu via Web/API (PUT /api/produk/:id)
 */
async function notifyProductUpdated(product) {
  const msg =
    `✏️ <b>MENU DIPERBARUI</b>\n\n` +
    `ID Menu: <code>#${escapeHtml(product.id)}</code>\n` +
    `Nama Menu: <b>${escapeHtml(product.nama)}</b>\n` +
    `Kategori: ${escapeHtml(product.kategori)}\n` +
    `Harga Terbaru: <b>${formatRupiah(product.harga)}</b>\n` +
    `Stok Terbaru: <b>${escapeHtml(product.stok)} porsi</b>\n\n` +
    `Status: ✅ Berhasil diperbarui di PostgreSQL\n` +
    `Waktu: ${new Date().toLocaleString('id-ID')}`;
  return notifyAdmin(msg);
}

/**
 * Format & kirim notifikasi ketika Admin menghapus menu via Web/API (DELETE /api/produk/:id)
 */
async function notifyProductDeleted(product) {
  const msg =
    `🗑️ <b>MENU DIHAPUS</b>\n\n` +
    `ID Menu: <code>#${escapeHtml(product.id)}</code>\n` +
    `Nama Menu: <b>${escapeHtml(product.nama)}</b>\n` +
    `Kategori: ${escapeHtml(product.kategori)}\n\n` +
    `Status: ✅ Berhasil dihapus dari PostgreSQL\n` +
    `Waktu: ${new Date().toLocaleString('id-ID')}`;
  return notifyAdmin(msg);
}

/**
 * Memulai loop Long Polling Telegram Bot (hanya 1 instance aktif untuk 1 token)
 * @param {Function} onMessageHandler Handler untuk setiap objek message Telegram
 */
function startPolling(onMessageHandler) {
  if (process.env.NODE_ENV === 'test') {
    return false;
  }
  if (!telegramApi.isTelegramConfigured()) {
    console.log('ℹ️  [TELEGRAM BOT]: TELEGRAM_BOT_TOKEN belum diset. Long Polling dilewati.');
    return false;
  }
  if (pollingActive) {
    console.warn('⚠️  [TELEGRAM BOT]: Long Polling sudah aktif. Mencegah duplikasi polling.');
    return false;
  }

  pollingActive = true;
  console.log('🤖 [TELEGRAM BOT]: Long Polling aktif menunggu perintah dari Telegram...');

  const loop = async () => {
    while (pollingActive) {
      try {
        const res = await telegramApi.getUpdates(pollingOffset, 20);
        if (res.ok && Array.isArray(res.result)) {
          for (const update of res.result) {
            pollingOffset = update.update_id + 1;
            if (update.message && typeof onMessageHandler === 'function') {
              await onMessageHandler(update.message).catch(err => {
                console.error('❌ [TELEGRAM HANDLER ERROR]:', err.message);
              });
            }
          }
        } else if (!res.ok) {
          console.warn(`⚠️  [TELEGRAM POLLING WARN]: ${res.error}`);
          await new Promise(r => setTimeout(r, 3000));
        }
      } catch (err) {
        console.error('❌ [TELEGRAM POLLING ERROR]:', err.message);
        await new Promise(r => setTimeout(r, 3000));
      }
    }
  };

  pollingLoopPromise = loop();
  return true;
}

function stopPolling() {
  pollingActive = false;
  pollingLoopPromise = null;
}

function getPollingStatus() {
  return {
    configured: telegramApi.isTelegramConfigured(),
    adminChatConfigured: Boolean(telegramApi.getAdminChatId()),
    pollingActive,
    offset: pollingOffset
  };
}

module.exports = {
  notifyAdmin,
  notifyProductCreated,
  notifyProductUpdated,
  notifyProductDeleted,
  startPolling,
  stopPolling,
  getPollingStatus
};
