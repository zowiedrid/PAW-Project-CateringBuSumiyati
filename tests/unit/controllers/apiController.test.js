const apiController = require('../../../controllers/apiController');
const ProdukModel = require('../../../models/produkModel');
const sequelize = require('../../../config/database');
const { sampleProducts, validNewProductPayload, invalidProductPayloads } = require('../../fixtures/products');

function createMockRes() {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('Unit Test: controllers/apiController.js', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getStatus()', () => {
    it('mengembalikan status 200 dengan informasi database terhubung', async () => {
      vi.spyOn(sequelize, 'authenticate').mockResolvedValueOnce();
      vi.spyOn(ProdukModel.ProductEntity, 'count').mockResolvedValueOnce(6);

      const req = {};
      const res = createMockRes();

      await apiController.getStatus(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      const body = res.json.mock.calls[0][0];
      expect(body.status).toBe('online');
      expect(body.database.status).toBe('terhubung');
      expect(body.database.totalTersimpan).toBe(6);
    });

    it('tetap mengembalikan status 200 dengan keterangan gagal ketika koneksi DB bermasalah', async () => {
      vi.spyOn(sequelize, 'authenticate').mockRejectedValueOnce(new Error('Connection refused'));
      vi.spyOn(ProdukModel.ProductEntity, 'count').mockRejectedValueOnce(new Error('DB error'));

      const req = {};
      const res = createMockRes();

      await apiController.getStatus(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      const body = res.json.mock.calls[0][0];
      expect(body.database.status).toContain('gagal');
      expect(body.database.totalTersimpan).toBe(0);
    });
  });

  describe('getProduk()', () => {
    it('mengembalikan array JSON produk secara default', async () => {
      vi.spyOn(ProdukModel, 'getAll').mockResolvedValueOnce(sampleProducts);
      const req = { query: {} };
      const res = createMockRes();

      await apiController.getProduk(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(sampleProducts);
    });

    it('membungkus response ke objek { sukses, total, data } jika wrap=true', async () => {
      vi.spyOn(ProdukModel, 'getAll').mockResolvedValueOnce(sampleProducts.slice(0, 2));
      const req = { query: { kategori: 'Nasi Box', wrap: 'true' } };
      const res = createMockRes();

      await apiController.getProduk(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        sukses: true,
        total: 2,
        kategori: 'Nasi Box',
        data: sampleProducts.slice(0, 2)
      });
    });

    it('mengembalikan 500 jika ProdukModel.getAll() gagal', async () => {
      vi.spyOn(ProdukModel, 'getAll').mockRejectedValueOnce(new Error('Query error'));
      const req = { query: {} };
      const res = createMockRes();

      await apiController.getProduk(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json.mock.calls[0][0].sukses).toBe(false);
    });
  });

  describe('getProdukById()', () => {
    it('mengembalikan detail produk (200) jika ditemukan', async () => {
      vi.spyOn(ProdukModel, 'getById').mockResolvedValueOnce(sampleProducts[0]);
      const req = { params: { id: '1' } };
      const res = createMockRes();

      await apiController.getProdukById(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(sampleProducts[0]);
    });

    it('mengembalikan 404 jika produk tidak ditemukan', async () => {
      vi.spyOn(ProdukModel, 'getById').mockResolvedValueOnce(null);
      const req = { params: { id: '999' } };
      const res = createMockRes();

      await apiController.getProdukById(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json.mock.calls[0][0].sukses).toBe(false);
    });

    it('mengembalikan 500 jika terjadi kesalahan database', async () => {
      vi.spyOn(ProdukModel, 'getById').mockRejectedValueOnce(new Error('DB crash'));
      const req = { params: { id: '1' } };
      const res = createMockRes();

      await apiController.getProdukById(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('createProduk()', () => {
    it('berhasil menambahkan produk baru dan mengembalikan status 201', async () => {
      const created = { id: 10, ...validNewProductPayload };
      vi.spyOn(ProdukModel, 'create').mockResolvedValueOnce(created);
      const req = { body: validNewProductPayload };
      const res = createMockRes();

      await apiController.createProduk(req, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json.mock.calls[0][0].sukses).toBe(true);
      expect(res.json.mock.calls[0][0].data).toEqual(created);
    });

    it('mengembalikan 400 jika nama, kategori, atau harga tidak valid', async () => {
      for (const payload of Object.values(invalidProductPayloads)) {
        const req = { body: payload };
        const res = createMockRes();

        await apiController.createProduk(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json.mock.calls[0][0].sukses).toBe(false);
      }
    });

    it('mengembalikan 500 jika ProdukModel.create() melempar error', async () => {
      vi.spyOn(ProdukModel, 'create').mockRejectedValueOnce(new Error('Insert failed'));
      const req = { body: validNewProductPayload };
      const res = createMockRes();

      await apiController.createProduk(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('updateProduk()', () => {
    it('berhasil memperbarui produk yang ada dan mengembalikan status 200', async () => {
      const updated = { ...sampleProducts[0], harga: 32000, stok: 100 };
      vi.spyOn(ProdukModel, 'getById').mockResolvedValueOnce(sampleProducts[0]);
      vi.spyOn(ProdukModel, 'update').mockResolvedValueOnce(updated);

      const req = { params: { id: '1' }, body: { harga: 32000, stok: 100 } };
      const res = createMockRes();

      await apiController.updateProduk(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json.mock.calls[0][0].data.harga).toBe(32000);
    });

    it('mengembalikan 404 jika produk yang akan diperbarui tidak ditemukan', async () => {
      vi.spyOn(ProdukModel, 'getById').mockResolvedValueOnce(null);
      const req = { params: { id: '999' }, body: { harga: 30000 } };
      const res = createMockRes();

      await apiController.updateProduk(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('mengembalikan 400 jika harga atau stok bernilai negatif', async () => {
      vi.spyOn(ProdukModel, 'getById').mockResolvedValue(sampleProducts[0]);

      const res1 = createMockRes();
      await apiController.updateProduk({ params: { id: '1' }, body: { harga: -100 } }, res1);
      expect(res1.status).toHaveBeenCalledWith(400);

      const res2 = createMockRes();
      await apiController.updateProduk({ params: { id: '1' }, body: { stok: -5 } }, res2);
      expect(res2.status).toHaveBeenCalledWith(400);
    });

    it('mengembalikan 500 jika terjadi error saat update', async () => {
      vi.spyOn(ProdukModel, 'getById').mockResolvedValueOnce(sampleProducts[0]);
      vi.spyOn(ProdukModel, 'update').mockRejectedValueOnce(new Error('Update failed'));

      const res = createMockRes();
      await apiController.updateProduk({ params: { id: '1' }, body: { nama: 'Baru' } }, res);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('deleteProduk()', () => {
    it('berhasil menghapus produk dan mengembalikan status 200', async () => {
      vi.spyOn(ProdukModel, 'getById').mockResolvedValueOnce(sampleProducts[0]);
      vi.spyOn(ProdukModel, 'delete').mockResolvedValueOnce(true);

      const req = { params: { id: '1' } };
      const res = createMockRes();

      await apiController.deleteProduk(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json.mock.calls[0][0].sukses).toBe(true);
      expect(res.json.mock.calls[0][0].deletedId).toBe(1);
    });

    it('mengembalikan 404 jika produk tidak ditemukan saat akan dihapus', async () => {
      vi.spyOn(ProdukModel, 'getById').mockResolvedValueOnce(null);

      const res = createMockRes();
      await apiController.deleteProduk({ params: { id: '999' } }, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('mengembalikan 500 jika terjadi error saat delete', async () => {
      vi.spyOn(ProdukModel, 'getById').mockResolvedValueOnce(sampleProducts[0]);
      vi.spyOn(ProdukModel, 'delete').mockRejectedValueOnce(new Error('Delete failed'));

      const res = createMockRes();
      await apiController.deleteProduk({ params: { id: '1' } }, res);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });
});
