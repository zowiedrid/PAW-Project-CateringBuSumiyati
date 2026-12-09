/**
 * Controller Chat AI Assistant (Google Gemini)
 * PPAW Week 9 & 13 - Generative AI, Error Handling & Evaluation Telemetry
 * Menerima request pesan dari klien/frontend, memanggil service Gemini berkonteks,
 * menangani kegagalan API secara informatif (503 Config Missing / 429 Quota Exceeded),
 * serta mengembalikan respon standar JSON beserta metadata evaluasi (latency & token usage).
 */

const geminiService = require('../services/gemini.service');

/**
 * Handle POST /api/chat
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
async function chat(req, res) {
  try {
    const { message } = req.body;

    // Panggil service Gemini yang telah ter-grounding dengan data PostgreSQL
    const result = geminiService.askGeminiWithMeta
      ? await geminiService.askGeminiWithMeta(message)
      : { reply: await geminiService.askGemini(message), meta: null };

    return res.status(200).json({
      success: true,
      message: 'Berhasil mendapatkan balasan dari AI Assistant',
      data: {
        reply: result.reply,
        meta: result.meta || undefined
      }
    });
  } catch (error) {
    console.error('❌ [CHAT CONTROLLER ERROR]:', error.message);

    // Penanganan error terstruktur (Missing API Key -> 503, Quota Exceeded -> 429)
    // Tidak membocorkan API key dan tidak menampilkan respons AI palsu
    const statusCode = error.statusCode || 503;
    const errorCode = error.code || 'AI_SERVICE_ERROR';
    const safeMessage =
      error.statusCode
        ? error.message
        : 'Layanan AI sedang tidak dapat dihubungi saat ini. Silakan coba beberapa saat lagi.';

    return res.status(statusCode).json({
      success: false,
      code: errorCode,
      message: safeMessage
    });
  }
}

module.exports = {
  chat
};
