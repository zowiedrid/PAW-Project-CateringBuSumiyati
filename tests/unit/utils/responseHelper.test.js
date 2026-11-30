const responseHelper = require('../../../utils/responseHelper');

function createMockRes() {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('Unit Test: utils/responseHelper.js', () => {
  it('success() mengirim response sukses dengan status default 200 dan pesan default', () => {
    const res = createMockRes();
    const payload = [{ id: 1, nama: 'Nasi Box' }];

    responseHelper.success(res, payload);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      sukses: true,
      pesan: 'Berhasil mengambil data',
      data: payload
    });
  });

  it('success() mendukung custom message dan status code 201', () => {
    const res = createMockRes();
    const payload = { id: 9, nama: 'Tumpeng Mini' };

    responseHelper.success(res, payload, 'Produk berhasil dibuat', 201);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      sukses: true,
      pesan: 'Produk berhasil dibuat',
      data: payload
    });
  });

  it('error() mengirim response error dengan status default 500 dan timestamp ISO', () => {
    const res = createMockRes();

    responseHelper.error(res);

    expect(res.status).toHaveBeenCalledWith(500);
    const body = res.json.mock.calls[0][0];
    expect(body.sukses).toBe(false);
    expect(body.pesan).toBe('Terjadi kesalahan pada server');
    expect(body.waktu).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('error() mendukung custom error message dan status code 404', () => {
    const res = createMockRes();

    responseHelper.error(res, 'Data tidak ditemukan', 404);

    expect(res.status).toHaveBeenCalledWith(404);
    const body = res.json.mock.calls[0][0];
    expect(body.sukses).toBe(false);
    expect(body.pesan).toBe('Data tidak ditemukan');
  });
});
