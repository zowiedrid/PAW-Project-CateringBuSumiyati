const request = require('supertest');
const fs = require('fs');
const app = require('../../app');
const ProdukModel = require('../../models/produkModel');
const telegramService = require('../../services/telegram.service');
const sequelize = require('../../config/database');
const { validNewProductPayload } = require('../fixtures/products');

describe('Integration Test: Week 14 Web Business Process <-> Telegram Notification', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(fs, 'appendFile').mockImplementation((p, d, cb) => cb && cb(null));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('POST /api/produk memicu notifikasi Telegram setelah data berhasil disimpan ke DB', async () => {
    const created = { id: 15, ...validNewProductPayload };
    vi.spyOn(ProdukModel, 'create').mockResolvedValueOnce(created);
    const notifySpy = vi.spyOn(telegramService, 'notifyProductCreated').mockResolvedValueOnce({ ok: true });

    const res = await request(app)
      .post('/api/produk')
      .send(validNewProductPayload)
      .set('Content-Type', 'application/json');

    expect(res.statusCode).toBe(201);
    expect(res.body.sukses).toBe(true);
    expect(notifySpy).toHaveBeenCalledWith(created);
  });

  it('POST /api/produk tetap berhasil (201 Created) meskipun pengiriman notifikasi Telegram gagal', async () => {
    const created = { id: 16, ...validNewProductPayload };
    vi.spyOn(ProdukModel, 'create').mockResolvedValueOnce(created);
    vi.spyOn(telegramService, 'notifyProductCreated').mockRejectedValueOnce(new Error('Telegram network down'));

    const res = await request(app)
      .post('/api/produk')
      .send(validNewProductPayload)
      .set('Content-Type', 'application/json');

    expect(res.statusCode).toBe(201);
    expect(res.body.sukses).toBe(true);
    expect(res.body.data.id).toBe(16);
  });

  it('GET /api/status menampilkan status telegramBot tanpa membocorkan TELEGRAM_BOT_TOKEN', async () => {
    vi.spyOn(sequelize, 'authenticate').mockResolvedValueOnce();
    vi.spyOn(ProdukModel.ProductEntity, 'count').mockResolvedValueOnce(6);

    const res = await request(app).get('/api/status');

    expect(res.statusCode).toBe(200);
    expect(res.body.telegramBot).toBeDefined();
    expect(res.body.telegramBot.commands).toContain('/stok');
    expect(JSON.stringify(res.body)).not.toContain('TELEGRAM_BOT_TOKEN');
  });
});
