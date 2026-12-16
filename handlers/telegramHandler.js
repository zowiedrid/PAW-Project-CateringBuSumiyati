/**
 * Telegram Bot Command Handler (DRY Reuse Logic + Admin Authorization)
 * PPAW Week 14 — Menghubungkan command Telegram ke shared services (produk.service & gemini.service)
 */

const telegramApi = require('../utils/telegramApi');
const produkService = require('../services/produk.service');
const geminiService = require('../services/gemini.service');
const sequelize = require('../config/database');
const { escapeHtml } = require('../utils/sanitize');

/**
 * Memeriksa apakah chatId pengirim adalah Admin yang diizinkan (sesuai TELEGRAM_CHAT_ID di .env)
 */
function isAuthorizedAdmin(chatId) {
  const adminChatId = telegramApi.getAdminChatId();
  if (!adminChatId) return false;
  return String(chatId) === String(adminChatId);
}

/**
 * Memproses pesan/command masuk dari Telegram Long Polling
 * @param {Object} message Objek Telegram Message
 * @returns {Promise<{ command: string, replyText: string, authorized: boolean }>}
 */
async function handleTelegramMessage(message) {
  if (!message || !message.chat || !message.text) {
    return null;
  }

  const chatId = message.chat.id;
  const senderName = message.from?.first_name || 'Pengguna';
  const rawText = String(message.text).trim();
  const [rawCommand, ...argParts] = rawText.split(/\s+/);
  // Bersihkan suffix @BotUsername jika command dipanggil dari grup
  const command = rawCommand.split('@')[0].toLowerCase();
  const argsText = argParts.join(' ').trim();

  let replyText = '';
  let authorized = true;

  if (command === '/start' || command === '/help') {
    replyText =
      `👋 Halo <b>${escapeHtml(senderName)}</b>! Selamat datang di <b>Bot Resmi Catering Bu Sumiyati</b>.\n\n` +
      `🆔 Chat ID Anda: <code>${escapeHtml(chatId)}</code>\n\n` +
      `<b>Daftar Perintah Tersedia:</b>\n` +
      `• <code>/start</code> — Menampilkan panduan penggunaan bot\n` +
      `• <code>/menu</code> — Melihat katalog menu terkini dari PostgreSQL\n` +
      `• <code>/tanya &lt;pertanyaan&gt;</code> — Bertanya ke Bu Sumiyati AI (Google Gemini)\n` +
      `• <code>/stok</code> — <i>(Khusus Admin)</i> Cek laporan stok & peringatan stok menipis\n` +
      `• <code>/status</code> — <i>(Khusus Admin)</i> Cek status server, database & AI`;
  } else if (command === '/menu') {
    // Prinsip DRY: menggunakan ulang produkService.getCatalogSummary()
    const summary = await produkService.getCatalogSummary();
    replyText = produkService.formatCatalogMenuMessage(summary);
  } else if (command === '/stok') {
    // Batasi command administratif hanya untuk Admin (TELEGRAM_CHAT_ID)
    if (!isAuthorizedAdmin(chatId)) {
      authorized = false;
      replyText =
        `⛔ <b>Akses Ditolak</b>\n` +
        `Perintah <code>/stok</code> bersifat administratif dan hanya dapat diakses oleh Admin Catering Bu Sumiyati.`;
    } else {
      const summary = await produkService.getCatalogSummary();
      replyText = produkService.formatStockReportMessage(summary);
    }
  } else if (command === '/status') {
    if (!isAuthorizedAdmin(chatId)) {
      authorized = false;
      replyText =
        `⛔ <b>Akses Ditolak</b>\n` +
        `Perintah <code>/status</code> hanya dapat diakses oleh Admin Catering Bu Sumiyati.`;
    } else {
      let dbStatus = 'terputus';
      try {
        await sequelize.authenticate();
        dbStatus = 'terhubung ✅';
      } catch {
        dbStatus = 'gagal ❌';
      }
      const summary = await produkService.getCatalogSummary().catch(() => ({ totalProduk: 0, totalStok: 0 }));
      replyText =
        `🖥️ <b>STATUS SISTEM CATERING BU SUMIYATI</b>\n\n` +
        `• Server: <b>Online ✅</b> (Uptime: ${Math.round(process.uptime())} detik)\n` +
        `• PostgreSQL: <b>${dbStatus}</b>\n` +
        `• Total Menu: <b>${summary.totalProduk} menu</b> (${summary.totalStok} porsi)\n` +
        `• AI Assistant: <b>${process.env.GEMINI_API_KEY ? 'Aktif ✅' : 'Belum Dikonfigurasi ⚠️'}</b>`;
    }
  } else if (command === '/tanya') {
    if (!argsText) {
      replyText = '💬 Silakan tulis pertanyaan setelah perintah <code>/tanya</code>.\nContoh: <code>/tanya rekomendasi nasi box budget 30 ribu</code>';
    } else {
      // Prinsip DRY: menggunakan ulang geminiService.askGeminiWithMeta()
      try {
        const aiRes = await geminiService.askGeminiWithMeta(argsText);
        replyText = `👩‍🍳 <b>Bu Sumiyati AI:</b>\n\n${escapeHtml(aiRes.reply)}`;
      } catch (err) {
        replyText = `⚠️ Mohon maaf, layanan AI sedang tidak tersedia: ${escapeHtml(err.message)}`;
      }
    }
  } else {
    replyText =
      `❓ Perintah <code>${escapeHtml(command)}</code> tidak dikenali.\n` +
      `Ketik <code>/start</code> untuk melihat daftar perintah yang tersedia.`;
  }

  await telegramApi.sendMessage(chatId, replyText, { parse_mode: 'HTML' });
  return { command, replyText, authorized };
}

module.exports = {
  isAuthorizedAdmin,
  handleTelegramMessage
};
