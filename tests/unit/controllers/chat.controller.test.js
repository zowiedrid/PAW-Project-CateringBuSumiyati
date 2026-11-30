const chatController = require('../../../controllers/chat.controller');
const geminiService = require('../../../services/gemini.service');

function createMockRes() {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('Unit Test: controllers/chat.controller.js', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mengembalikan status 200 dengan balasan dari geminiService.askGemini()', async () => {
    vi.spyOn(geminiService, 'askGemini').mockResolvedValueOnce(
      'Halo Kak! Rekomendasi kami adalah Paket Nasi Box Ayam Bakar Madu Rp 28.000.'
    );

    const req = { body: { message: 'Ada paket nasi box apa?' } };
    const res = createMockRes();

    await chatController.chat(req, res);

    expect(geminiService.askGemini).toHaveBeenCalledWith('Ada paket nasi box apa?');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      message: 'Berhasil mendapatkan balasan dari AI Assistant',
      data: {
        reply: 'Halo Kak! Rekomendasi kami adalah Paket Nasi Box Ayam Bakar Madu Rp 28.000.'
      }
    });
  });

  it('mengembalikan respon fallback ramah (200) jika geminiService melempar error', async () => {
    vi.spyOn(geminiService, 'askGemini').mockRejectedValueOnce(new Error('Unexpected API failure'));

    const req = { body: { message: 'Halo Bu' } };
    const res = createMockRes();

    await chatController.chat(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    const body = res.json.mock.calls[0][0];
    expect(body.success).toBe(true);
    expect(body.message).toBe('Respon fallback asisten katering');
    expect(body.data.reply).toContain('Catering Bu Sumiyati');
  });
});
