const request = require('supertest');
const fs = require('fs');
const app = require('../../app');
const { Product } = require('../../models');
const geminiConfig = require('../../config/gemini');
const { sampleProducts, sampleChatPrompts } = require('../fixtures/products');

describe('Integration Test: AI Assistant Chat Pipeline (POST /api/chat)', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(fs, 'appendFile').mockImplementation((p, d, cb) => cb && cb(null));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('POST /api/chat memproses alur lengkap: middleware validasi -> controller -> Gemini service -> response JSON 200', async () => {
    vi.spyOn(Product, 'findAll').mockResolvedValue(sampleProducts);
    vi.spyOn(geminiConfig.genAI, 'getGenerativeModel').mockReturnValue({
      generateContent: vi.fn().mockResolvedValue({
        response: {
          text: () => 'Halo Kak! Untuk budget 30 ribu kami rekomendasikan **Paket Nasi Box Ayam Bakar Madu** seharga **Rp 28.000**.'
        }
      })
    });

    const res = await request(app)
      .post('/api/chat')
      .send({ message: sampleChatPrompts.validMenuQuery })
      .set('Content-Type', 'application/json');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.reply).toContain('Paket Nasi Box Ayam Bakar Madu');
  });

  it('POST /api/chat menolak input kosong atau melebihi 500 karakter melalui validateChatInput middleware (400)', async () => {
    const resEmpty = await request(app)
      .post('/api/chat')
      .send({ message: sampleChatPrompts.emptyPrompt });

    expect(resEmpty.statusCode).toBe(400);
    expect(resEmpty.body.success).toBe(false);

    const resTooLong = await request(app)
      .post('/api/chat')
      .send({ message: sampleChatPrompts.tooLongPrompt });

    expect(resTooLong.statusCode).toBe(400);
    expect(resTooLong.body.success).toBe(false);
  });

  it('POST /api/chat memblokir percobaan prompt injection melalui Guardrail Defense-in-Depth', async () => {
    const spyModel = vi.spyOn(geminiConfig.genAI, 'getGenerativeModel');

    const res = await request(app)
      .post('/api/chat')
      .send({ message: sampleChatPrompts.injectionPrompt });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.reply).toContain('tidak dapat mengubah peran');
    expect(spyModel).not.toHaveBeenCalled();
  });

  it('POST /api/chat menolak pertanyaan out-of-domain (coding) secara sopan', async () => {
    const res = await request(app)
      .post('/api/chat')
      .send({ message: sampleChatPrompts.outOfDomainPrompt });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.reply).toContain('Catering Bu Sumiyati');
    expect(res.body.data.reply).toContain('di luar topik katering');
  });

  it('POST /api/chat tetap merespons akurat dengan Grounded Fallback ketika API Gemini 503', async () => {
    vi.spyOn(Product, 'findAll').mockResolvedValue(sampleProducts);
    vi.spyOn(geminiConfig.genAI, 'getGenerativeModel').mockReturnValue({
      generateContent: vi.fn().mockRejectedValue(new Error('503 Service Unavailable'))
    });

    const res = await request(app)
      .post('/api/chat')
      .send({ message: sampleChatPrompts.validTumpengQuery });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.reply).toContain('Nasi Tumpeng Kuning Komplit');
  });
});
