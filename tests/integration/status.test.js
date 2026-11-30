const request = require('supertest');
const fs = require('fs');
const app = require('../../app');
const ProdukModel = require('../../models/produkModel');
const sequelize = require('../../config/database');
const { sampleProducts } = require('../fixtures/products');

describe('Integration Test: Status, Web Homepage & 404 Handling', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(fs, 'appendFile').mockImplementation((p, d, cb) => cb && cb(null));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('GET /api/status mengembalikan status online, info database, dan info AI Assistant', async () => {
    vi.spyOn(sequelize, 'authenticate').mockResolvedValueOnce();
    vi.spyOn(ProdukModel.ProductEntity, 'count').mockResolvedValueOnce(6);

    const res = await request(app).get('/api/status');

    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.body.status).toBe('online');
    expect(res.body.aplikasi).toBe('Catering Bu Sumiyati');
    expect(res.body.database.status).toBe('terhubung');
    expect(res.body.database.totalTersimpan).toBe(6);
    expect(res.body.aiAssistant.provider).toBe('Google Gemini');
  });

  it('GET / merender halaman beranda HTML EJS dengan data produk', async () => {
    vi.spyOn(ProdukModel, 'getAll').mockResolvedValueOnce(sampleProducts);
    vi.spyOn(ProdukModel, 'getCategories').mockResolvedValueOnce(['Semua', 'Nasi Box', 'Tumpeng']);

    const res = await request(app).get('/');

    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/html/);
    expect(res.text).toContain('Catering Bu Sumiyati');
    expect(res.text).toContain('Paket Nasi Box Ayam Bakar Madu');
  });

  it('GET /api/tidak-ada mengembalikan 404 JSON yang terstandarisasi', async () => {
    const res = await request(app).get('/api/tidak-ada');

    expect(res.statusCode).toBe(404);
    expect(res.body.sukses).toBe(false);
    expect(res.body.pesan).toContain('/api/tidak-ada');
  });

  it('GET /halaman-tidak-ada mengembalikan halaman 404 HTML', async () => {
    const res = await request(app).get('/halaman-tidak-ada');

    expect(res.statusCode).toBe(404);
    expect(res.headers['content-type']).toMatch(/html/);
    expect(res.text).toContain('404');
  });
});
