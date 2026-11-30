const homeController = require('../../../controllers/homeController');
const ProdukModel = require('../../../models/produkModel');
const { sampleProducts, validNewProductPayload } = require('../../fixtures/products');

function createMockRes() {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.render = vi.fn().mockReturnValue(res);
  res.redirect = vi.fn().mockReturnValue(res);
  return res;
}

describe('Unit Test: controllers/homeController.js', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('index()', () => {
    it('merender view index dengan data produk dan statistik yang benar', async () => {
      vi.spyOn(ProdukModel, 'getAll').mockResolvedValueOnce(sampleProducts);
      vi.spyOn(ProdukModel, 'getCategories').mockResolvedValueOnce(['Semua', 'Nasi Box', 'Prasmanan', 'Snack Box', 'Tumpeng']);

      const req = { query: {} };
      const res = createMockRes();

      await homeController.index(req, res);

      expect(res.render).toHaveBeenCalledTimes(1);
      const [viewName, locals] = res.render.mock.calls[0];
      expect(viewName).toBe('index');
      expect(locals.stats.totalProduk).toBe(5);
      expect(locals.stats.totalStok).toBe(150 + 85 + 25 + 200 + 12);
      expect(locals.kategoriAktif).toBe('Semua');
    });

    it('merender halaman index dengan status 500 dan pesan error jika database gagal', async () => {
      vi.spyOn(ProdukModel, 'getAll').mockRejectedValueOnce(new Error('DB connection lost'));

      const req = { query: {} };
      const res = createMockRes();

      await homeController.index(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.render).toHaveBeenCalledTimes(1);
      const [, locals] = res.render.mock.calls[0];
      expect(locals.produk).toEqual([]);
      expect(locals.pesanError).toContain('DB connection lost');
    });
  });

  describe('handleCreate()', () => {
    it('redirect dengan pesan error jika input wajib kosong', async () => {
      const req = { body: { nama: '' } };
      const res = createMockRes();

      await homeController.handleCreate(req, res);

      expect(res.redirect).toHaveBeenCalledWith(expect.stringContaining('/?error='));
    });

    it('menambah produk lalu redirect dengan pesan sukses', async () => {
      vi.spyOn(ProdukModel, 'create').mockResolvedValueOnce({ id: 7, ...validNewProductPayload });
      const req = { body: validNewProductPayload };
      const res = createMockRes();

      await homeController.handleCreate(req, res);

      expect(ProdukModel.create).toHaveBeenCalledTimes(1);
      expect(res.redirect).toHaveBeenCalledWith(expect.stringContaining('/?success='));
    });

    it('redirect dengan pesan error jika ProdukModel.create gagal', async () => {
      vi.spyOn(ProdukModel, 'create').mockRejectedValueOnce(new Error('Insert gagal'));
      const req = { body: validNewProductPayload };
      const res = createMockRes();

      await homeController.handleCreate(req, res);

      expect(res.redirect).toHaveBeenCalledWith(expect.stringContaining('/?error=Insert'));
    });
  });

  describe('handleUpdate() & handleDelete()', () => {
    it('handleUpdate() memperbarui produk lalu redirect sukses', async () => {
      vi.spyOn(ProdukModel, 'update').mockResolvedValueOnce(sampleProducts[0]);
      const req = { params: { id: '1' }, body: { nama: 'Menu Updated' } };
      const res = createMockRes();

      await homeController.handleUpdate(req, res);

      expect(ProdukModel.update).toHaveBeenCalledTimes(1);
      expect(res.redirect).toHaveBeenCalledWith(expect.stringContaining('/?success='));
    });

    it('handleUpdate() redirect error jika update gagal', async () => {
      vi.spyOn(ProdukModel, 'update').mockRejectedValueOnce(new Error('Update error'));
      const res = createMockRes();

      await homeController.handleUpdate({ params: { id: '1' }, body: {} }, res);

      expect(res.redirect).toHaveBeenCalledWith(expect.stringContaining('/?error=Update'));
    });

    it('handleDelete() menghapus produk lalu redirect sukses', async () => {
      vi.spyOn(ProdukModel, 'delete').mockResolvedValueOnce(true);
      const res = createMockRes();

      await homeController.handleDelete({ params: { id: '1' } }, res);

      expect(ProdukModel.delete).toHaveBeenCalledWith('1');
      expect(res.redirect).toHaveBeenCalledWith(expect.stringContaining('/?success='));
    });

    it('handleDelete() redirect error jika delete gagal', async () => {
      vi.spyOn(ProdukModel, 'delete').mockRejectedValueOnce(new Error('Delete error'));
      const res = createMockRes();

      await homeController.handleDelete({ params: { id: '1' } }, res);

      expect(res.redirect).toHaveBeenCalledWith(expect.stringContaining('/?error=Delete'));
    });
  });
});
