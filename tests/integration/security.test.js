const request = require('supertest');
const fs = require('fs');
const app = require('../../app');
const ProdukModel = require('../../models/produkModel');
const { Product } = require('../../models');
const { sampleProducts } = require('../fixtures/products');

describe('Integration Test: Week 12 Security Controls (Validation, Sanitization, Escaping, SQLi & XSS)', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(fs, 'appendFile').mockImplementation((p, d, cb) => cb && cb(null));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('menyertakan HTTP Security Headers (CSP, X-Content-Type-Options, X-Frame-Options)', async () => {
    vi.spyOn(ProdukModel, 'getAll').mockResolvedValueOnce(sampleProducts);
    const res = await request(app).get('/api/produk');

    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(res.headers['content-security-policy']).toContain("default-src 'self'");
  });

  it('Validasi Server-Side menolak angka overflow, field kosong, dan tipe data salah (400)', async () => {
    const resOverflow = await request(app)
      .post('/api/produk')
      .send({ nama: 'Menu Overflow', kategori: 'Nasi Box', harga: 999999999999999, stok: 10 });
    expect(resOverflow.statusCode).toBe(400);
    expect(resOverflow.body.sukses).toBe(false);

    const resWrongType = await request(app)
      .post('/api/produk')
      .send({ nama: 'Menu A', kategori: 'Nasi Box', harga: 'bukan-angka' });
    expect(resWrongType.statusCode).toBe(400);

    const resEmpty = await request(app).post('/api/produk').send({});
    expect(resEmpty.statusCode).toBe(400);
  });

  it('Sanitasi Input membersihkan spasi ekstra dan simbol HTML sebelum disimpan ke database', async () => {
    const createSpy = vi.spyOn(ProdukModel, 'create').mockImplementation(async (data) => ({ id: 99, ...data }));

    const res = await request(app)
      .post('/api/produk')
      .send({ nama: '  <b>Rizki Ramadan</b>  ', kategori: '  Nasi Box ', harga: 25000, stok: 20 });

    expect(res.statusCode).toBe(201);
    expect(createSpy).toHaveBeenCalledWith(expect.objectContaining({
      nama: 'Rizki Ramadan',
      kategori: 'Nasi Box'
    }));
  });

  it('HTML Escaping Lab (/security-demo) menampilkan perbandingan auto-escape vs raw HTML', async () => {
    const res = await request(app).get('/security-demo?input=' + encodeURIComponent('<b>apa gitu</b>'));
    expect(res.statusCode).toBe(200);
    expect(res.text).toContain('&lt;b&gt;apa gitu&lt;/b&gt;');
    expect(res.text).toContain('<b>apa gitu</b>');
  });

  it("SQL Injection payload (' OR '1'='1) diperlakukan sebagai string pencarian biasa", async () => {
    const getAllSpy = vi.spyOn(ProdukModel, 'getAll').mockResolvedValueOnce([]);

    const res = await request(app).get('/api/produk?q=' + encodeURIComponent("' OR '1'='1"));

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual([]);
    expect(getAllSpy).toHaveBeenCalledWith({ kategori: undefined, search: "' OR '1'='1" });
  });

  it('XSS payload pada POST /api/chat ditolak dengan aman oleh Guardrail tanpa mengeksekusi script', async () => {
    vi.spyOn(Product, 'findAll').mockResolvedValue(sampleProducts);

    const res = await request(app)
      .post('/api/chat')
      .send({ message: "<script>alert('XSS dari ' + document.cookie)</script>" });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.reply).not.toContain('<script>');
    expect(res.body.data.reply).toContain('Catering Bu Sumiyati');
  });
});
