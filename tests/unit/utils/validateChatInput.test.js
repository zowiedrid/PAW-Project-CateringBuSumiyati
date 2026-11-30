const validateChatInput = require('../../../middlewares/validateChatInput');
const { sampleChatPrompts } = require('../../fixtures/products');

function createMockRes() {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('Unit Test: middlewares/validateChatInput.js', () => {
  it('meneruskan request dan melakukan trim pada pesan valid', () => {
    const req = { body: { message: '  Halo Bu Sumiyati, ada menu apa?  ' } };
    const res = createMockRes();
    const next = vi.fn();

    validateChatInput(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.body.message).toBe('Halo Bu Sumiyati, ada menu apa?');
    expect(res.status).not.toHaveBeenCalled();
  });

  it('menolak request dengan status 400 jika message tidak dikirim atau bukan string', () => {
    const invalidInputs = [undefined, null, 12345, { text: 'halo' }, ['halo']];

    for (const invalid of invalidInputs) {
      const req = { body: { message: invalid } };
      const res = createMockRes();
      const next = vi.fn();

      validateChatInput(req, res, next);

      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Parameter "message" wajib diisi dalam format string.'
      });
    }
  });

  it('menolak request dengan status 400 jika message kosong atau hanya spasi', () => {
    const req = { body: { message: sampleChatPrompts.emptyPrompt } };
    const res = createMockRes();
    const next = vi.fn();

    validateChatInput(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Pesan chat tidak boleh kosong.'
    });
  });

  it('menolak request dengan status 400 jika panjang pesan melebihi 500 karakter', () => {
    const req = { body: { message: sampleChatPrompts.tooLongPrompt } };
    const res = createMockRes();
    const next = vi.fn();

    validateChatInput(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json.mock.calls[0][0].success).toBe(false);
    expect(res.json.mock.calls[0][0].message).toContain('Pesan terlalu panjang');
  });

  it('menerima pesan dengan panjang tepat 500 karakter', () => {
    const req = { body: { message: 'a'.repeat(500) } };
    const res = createMockRes();
    const next = vi.fn();

    validateChatInput(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });
});
