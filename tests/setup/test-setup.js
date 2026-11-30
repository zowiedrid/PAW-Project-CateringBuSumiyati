/**
 * Konfigurasi Setup Awal Sebelum Pengujian Vitest Dijalankan
 * PPAW Week 11 - Unit Testing & Integration Testing
 */

process.env.NODE_ENV = 'test';
process.env.PORT = '0';
process.env.STORE_NAME = 'Catering Bu Sumiyati';
if (!process.env.GEMINI_API_KEY) {
  process.env.GEMINI_API_KEY = 'test-mock-gemini-key';
}
