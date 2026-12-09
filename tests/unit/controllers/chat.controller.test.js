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

  it('mengembalikan status 200 dengan balasan dan metadata dari geminiService.askGeminiWithMeta()', async () => {
    vi.spyOn(geminiService, 'askGeminiWithMeta').mockResolvedValueOnce({
      reply: 'Halo Kak! Rekomendasi kami adalah Paket Nasi Box Ayam Bakar Madu Rp 28.000.',
      meta: {
        provider: 'Google Gemini',
        model: 'gemini-flash-lite-latest',
        latencyMs: 850,
        usage: { inputTokens: 320, outputTokens: 90, totalTokens: 410 }
      }
    });

    const req = { body: { message: 'Ada paket nasi box apa?' } };
    const res = createMockRes();

    await chatController.chat(req, res);

    expect(geminiService.askGeminiWithMeta).toHaveBeenCalledWith('Ada paket nasi box apa?');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      message: 'Berhasil mendapatkan balasan dari AI Assistant',
      data: {
        reply: 'Halo Kak! Rekomendasi kami adalah Paket Nasi Box Ayam Bakar Madu Rp 28.000.',
        meta: {
          provider: 'Google Gemini',
          model: 'gemini-flash-lite-latest',
          latencyMs: 850,
          usage: { inputTokens: 320, outputTokens: 90, totalTokens: 410 }
        }
      }
    });
  });

  it('mengembalikan status 503 (AI_CONFIG_MISSING) jika API key tidak tersedia tanpa respon palsu', async () => {
    vi.spyOn(geminiService, 'askGeminiWithMeta').mockRejectedValueOnce(
      new geminiService.AIServiceError('AI_CONFIG_MISSING', 503, 'Layanan AI belum dikonfigurasi pada server.')
    );

    const req = { body: { message: 'Halo Bu' } };
    const res = createMockRes();

    await chatController.chat(req, res);

    expect(res.status).toHaveBeenCalledWith(503);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      code: 'AI_CONFIG_MISSING',
      message: 'Layanan AI belum dikonfigurasi pada server.'
    });
  });

  it('mengembalikan status 429 (AI_QUOTA_EXCEEDED) jika kuota API habis', async () => {
    vi.spyOn(geminiService, 'askGeminiWithMeta').mockRejectedValueOnce(
      new geminiService.AIServiceError('AI_QUOTA_EXCEEDED', 429, 'Kuota API AI telah tercapai.')
    );

    const req = { body: { message: 'Halo Bu' } };
    const res = createMockRes();

    await chatController.chat(req, res);

    expect(res.status).toHaveBeenCalledWith(429);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      code: 'AI_QUOTA_EXCEEDED',
      message: 'Kuota API AI telah tercapai.'
    });
  });
});
