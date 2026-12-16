const telegramApi = require('../../../utils/telegramApi');
const produkService = require('../../../services/produk.service');
const telegramService = require('../../../services/telegram.service');
const geminiService = require('../../../services/gemini.service');
const { handleTelegramMessage, isAuthorizedAdmin } = require('../../../handlers/telegramHandler');
const ProdukModel = require('../../../models/produkModel');
const sequelize = require('../../../config/database');
const { sampleProducts } = require('../../fixtures/products');

describe('Unit Test: Week 14 Telegram Bot, DRY Service & Admin Commands', () => {
  const origToken = process.env.TELEGRAM_BOT_TOKEN;
  const origChatId = process.env.TELEGRAM_CHAT_ID;

  beforeEach(() => {
    process.env.TELEGRAM_BOT_TOKEN = 'test-bot-token-123';
    process.env.TELEGRAM_CHAT_ID = '987654321';
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(telegramApi, 'sendMessage').mockResolvedValue({ ok: true, result: { message_id: 1 } });
  });

  afterEach(() => {
    process.env.TELEGRAM_BOT_TOKEN = origToken || '';
    process.env.TELEGRAM_CHAT_ID = origChatId || '';
    vi.restoreAllMocks();
  });

  it('isAuthorizedAdmin() hanya mengizinkan TELEGRAM_CHAT_ID yang terdaftar di .env', () => {
    expect(isAuthorizedAdmin('987654321')).toBe(true);
    expect(isAuthorizedAdmin(987654321)).toBe(true);
    expect(isAuthorizedAdmin('111222333')).toBe(false);
  });

  it('command /start menampilkan panduan penggunaan dan Chat ID pengirim', async () => {
    const res = await handleTelegramMessage({
      chat: { id: 987654321 },
      from: { first_name: 'Ilham' },
      text: '/start'
    });

    expect(res.command).toBe('/start');
    expect(res.replyText).toContain('Bot Resmi Catering Bu Sumiyati');
    expect(res.replyText).toContain('987654321');
    expect(telegramApi.sendMessage).toHaveBeenCalledTimes(1);
  });

  it('command /menu menggunakan ulang produkService (DRY) untuk menampilkan katalog dari DB', async () => {
    vi.spyOn(ProdukModel, 'getAll').mockResolvedValueOnce(sampleProducts);

    const res = await handleTelegramMessage({
      chat: { id: 111222333 },
      from: { first_name: 'Pelanggan' },
      text: '/menu'
    });

    expect(res.replyText).toContain('KATALOG MENU RESMI');
    expect(res.replyText).toContain('Paket Nasi Box Ayam Bakar Madu');
    expect(res.replyText).toContain('Rp 28.000');
  });

  it('command /stok menampilkan laporan stok & peringatan stok menipis untuk Admin yang sah', async () => {
    vi.spyOn(ProdukModel, 'getAll').mockResolvedValueOnce(sampleProducts);

    const res = await handleTelegramMessage({
      chat: { id: 987654321 },
      from: { first_name: 'Admin' },
      text: '/stok'
    });

    expect(res.authorized).toBe(true);
    expect(res.replyText).toContain('LAPORAN STOK MENU');
    expect(res.replyText).toContain('Stok Menipis');
    expect(res.replyText).toContain('Nasi Tumpeng Kuning Komplit');
  });

  it('command /stok menolak akses pengguna non-admin (otorisasi admin)', async () => {
    const res = await handleTelegramMessage({
      chat: { id: 555666777 },
      from: { first_name: 'Orang Asing' },
      text: '/stok'
    });

    expect(res.authorized).toBe(false);
    expect(res.replyText).toContain('Akses Ditolak');
  });

  it('command /status menampilkan status server & database untuk Admin', async () => {
    vi.spyOn(sequelize, 'authenticate').mockResolvedValueOnce();
    vi.spyOn(ProdukModel, 'getAll').mockResolvedValueOnce(sampleProducts);

    const res = await handleTelegramMessage({
      chat: { id: 987654321 },
      from: { first_name: 'Admin' },
      text: '/status'
    });

    expect(res.authorized).toBe(true);
    expect(res.replyText).toContain('STATUS SISTEM CATERING BU SUMIYATI');
    expect(res.replyText).toContain('terhubung');
  });

  it('command /tanya menggunakan ulang geminiService (DRY) untuk menjawab pertanyaan pelanggan', async () => {
    vi.spyOn(geminiService, 'askGeminiWithMeta').mockResolvedValueOnce({
      reply: 'Rekomendasi kami adalah Paket Nasi Box Ayam Bakar Madu Rp 28.000.',
      meta: { provider: 'Google Gemini' }
    });

    const res = await handleTelegramMessage({
      chat: { id: 111222333 },
      from: { first_name: 'Dewi' },
      text: '/tanya rekomendasi nasi box 30 ribu'
    });

    expect(geminiService.askGeminiWithMeta).toHaveBeenCalledWith('rekomendasi nasi box 30 ribu');
    expect(res.replyText).toContain('Bu Sumiyati AI');
    expect(res.replyText).toContain('Paket Nasi Box Ayam Bakar Madu');
  });

  it('notifyProductCreated() mengirim notifikasi terformat rapi ke Admin Chat ID', async () => {
    const res = await telegramService.notifyProductCreated(sampleProducts[0]);

    expect(res.ok).toBe(true);
    expect(telegramApi.sendMessage).toHaveBeenCalledWith(
      '987654321',
      expect.stringContaining('MENU BARU DITAMBAHKAN'),
      { parse_mode: 'HTML' }
    );
  });

  it('produkService.getCatalogSummary() menghitung total produk, stok, dan item stok menipis', async () => {
    vi.spyOn(ProdukModel, 'getAll').mockResolvedValueOnce(sampleProducts);

    const summary = await produkService.getCatalogSummary();
    expect(summary.totalProduk).toBe(5);
    expect(summary.totalStok).toBe(472);
    expect(summary.lowStockItems.length).toBe(2); // Prasmanan (25) & Tumpeng (12)
  });
});
