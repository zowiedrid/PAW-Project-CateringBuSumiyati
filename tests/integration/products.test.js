const request = require('supertest');
const fs = require('fs');
const app = require('../../app');
const ProdukModel = require('../../models/produkModel');
const { sampleProducts, validNewProductPayload, invalidProductPayloads } = require('../fixtures/products');

describe('Integration Test: REST API CRUD Produk (/api/produk)', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(fs, 'appendFile').mockImplementation((p, d, cb) => cb && cb(null));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('GET /api/produk mengembalikan daftar seluruh produk dalam format JSON array', async () => {
    vi.spyOn(ProdukModel, 'getAll').mockResolvedValueOnce(sampleProducts);

    const res = await request(app).get('/api/produk');

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(5);
    expect(res.body[0].nama).toBe('Paket Nasi Box Ayam Bakar Madu');
  });

  it('GET /api/produk?kategori=Nasi+Box&wrap=true mengembalikan objek terbungkus sesuai filter', async () => {
    const nasiBoxOnly = sampleProducts.filter(p => p.kategori === 'Nasi Box');
    vi.spyOn(ProdukModel, 'getAll').mockResolvedValueOnce(nasiBoxOnly);

    const res = await request(app).get('/api/produk?kategori=Nasi%20Box&wrap=true');

    expect(res.statusCode).toBe(200);
    expect(res.body.sukses).toBe(true);
    expect(res.body.kategori).toBe('Nasi Box');
    expect(res.body.total).toBe(2);
    expect(ProdukModel.getAll).toHaveBeenCalledWith({ kategori: 'Nasi Box', search: undefined });
  });

  it('GET /api/produk/:id mengembalikan detail produk (200) atau 404 jika tidak ditemukan', async () => {
    vi.spyOn(ProdukModel, 'getById')
      .mockResolvedValueOnce(sampleProducts[0])
      .mockResolvedValueOnce(null);

    const found = await request(app).get('/api/produk/1');
    expect(found.statusCode).toBe(200);
    expect(found.body.id).toBe(1);

    const notFound = await request(app).get('/api/produk/999');
    expect(notFound.statusCode).toBe(404);
    expect(notFound.body.sukses).toBe(false);
  });

  it('POST /api/produk berhasil membuat produk baru (201) dan menolak input tidak valid (400)', async () => {
    const createdProduct = { id: 10, ...validNewProductPayload };
    vi.spyOn(ProdukModel, 'create').mockResolvedValueOnce(createdProduct);

    const resValid = await request(app)
      .post('/api/produk')
      .send(validNewProductPayload)
      .set('Content-Type', 'application/json');

    expect(resValid.statusCode).toBe(201);
    expect(resValid.body.sukses).toBe(true);
    expect(resValid.body.data.nama).toBe(validNewProductPayload.nama);

    const resInvalid = await request(app)
      .post('/api/produk')
      .send(invalidProductPayloads.negativeHarga)
      .set('Content-Type', 'application/json');

    expect(resInvalid.statusCode).toBe(400);
    expect(resInvalid.body.sukses).toBe(false);
  });

  it('PUT /api/produk/:id berhasil memperbarui produk (200) dan mengembalikan 404 jika ID tidak ada', async () => {
    const updated = { ...sampleProducts[0], harga: 31000 };
    vi.spyOn(ProdukModel, 'getById')
      .mockResolvedValueOnce(sampleProducts[0])
      .mockResolvedValueOnce(null);
    vi.spyOn(ProdukModel, 'update').mockResolvedValueOnce(updated);

    const resUpdate = await request(app)
      .put('/api/produk/1')
      .send({ harga: 31000 })
      .set('Content-Type', 'application/json');

    expect(resUpdate.statusCode).toBe(200);
    expect(resUpdate.body.sukses).toBe(true);
    expect(resUpdate.body.data.harga).toBe(31000);

    const resNotFound = await request(app)
      .put('/api/produk/999')
      .send({ harga: 31000 });

    expect(resNotFound.statusCode).toBe(404);
  });

  it('DELETE /api/produk/:id berhasil menghapus produk (200) dan mengembalikan 404 jika ID tidak ada', async () => {
    vi.spyOn(ProdukModel, 'getById')
      .mockResolvedValueOnce(sampleProducts[0])
      .mockResolvedValueOnce(null);
    vi.spyOn(ProdukModel, 'delete').mockResolvedValueOnce(true);

    const resDel = await request(app).delete('/api/produk/1');
    expect(resDel.statusCode).toBe(200);
    expect(resDel.body.sukses).toBe(true);
    expect(resDel.body.deletedId).toBe(1);

    const resNotFound = await request(app).delete('/api/produk/999');
    expect(resNotFound.statusCode).toBe(404);
  });
});
