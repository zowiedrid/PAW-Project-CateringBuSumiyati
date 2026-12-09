/**
 * Utilitas Validasi & Sanitasi Input Server-Side
 * PPAW Week 12 — Web Security (Input Validation, Sanitization & HTML Escaping)
 */

const MAX_HARGA = 100000000; // Maksimal Rp 100.000.000
const MAX_STOK = 100000;     // Maksimal 100.000 porsi
const MAX_NAMA_LEN = 150;
const MAX_KATEGORI_LEN = 60;
const MAX_TEXT_LEN = 1000;

/**
 * Meng-escape karakter khusus HTML agar aman saat ditampilkan di browser
 * @param {any} input
 * @returns {string}
 */
function escapeHtml(input) {
  if (input === null || input === undefined) return '';
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Menghapus tag HTML/script berbahaya serta merapikan spasi berlebih
 * Contoh: "  Rizki Ramadan  " -> "Rizki Ramadan"
 * Contoh: "<b>tes</b>" -> "tes"
 * @param {any} input
 * @param {number} maxLength
 * @returns {string}
 */
function sanitizeText(input, maxLength = MAX_TEXT_LEN) {
  if (input === null || input === undefined) return '';
  const str = String(input)
    // Hapus blok <script>...</script> dan <style>...</style> beserta isinya
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    // Hapus seluruh tag HTML lainnya seperti <b>, <img>, <iframe>
    .replace(/<\/?[^>]+(>|$)/g, '')
    // Normalisasi spasi berlebih dan trim depan/belakang
    .replace(/\s+/g, ' ')
    .trim();

  return str.length > maxLength ? str.slice(0, maxLength) : str;
}

/**
 * Validasi & sanitasi payload produk pada server-side (POST & PUT /api/produk)
 * @param {Object} body
 * @param {Object} options { isUpdate: boolean }
 * @returns {{ valid: boolean, error?: string, sanitized?: Object }}
 */
function validateAndSanitizeProduct(body, { isUpdate = false } = {}) {
  const { nama, kategori, harga, stok, deskripsi, keunggulan, rating, gambar, terjual } = body || {};

  // 1. Validasi Nama
  if (!isUpdate || nama !== undefined) {
    if (typeof nama !== 'string') {
      return { valid: false, error: 'Nama produk wajib diisi dan harus berupa teks (string).' };
    }
    const cleanNama = sanitizeText(nama, MAX_NAMA_LEN);
    if (cleanNama.length === 0) {
      return { valid: false, error: 'Nama produk wajib diisi dan tidak boleh kosong.' };
    }
  }

  // 2. Validasi Kategori
  if (!isUpdate || kategori !== undefined) {
    if (typeof kategori !== 'string') {
      return { valid: false, error: 'Kategori produk wajib diisi dan harus berupa teks (string).' };
    }
    const cleanKategori = sanitizeText(kategori, MAX_KATEGORI_LEN);
    if (cleanKategori.length === 0) {
      return { valid: false, error: 'Kategori produk wajib diisi.' };
    }
  }

  // 3. Validasi Harga (cegah tipe data salah, negatif, dan integer overflow PostgreSQL)
  if (!isUpdate || harga !== undefined) {
    if (harga === undefined || harga === null || harga === '' || typeof harga === 'boolean' || typeof harga === 'object') {
      return { valid: false, error: 'Harga produk wajib diisi dan harus berupa angka valid.' };
    }
    const numHarga = Number(harga);
    if (!Number.isFinite(numHarga) || !Number.isInteger(numHarga) || numHarga < 0) {
      return { valid: false, error: 'Harga produk harus berupa bilangan bulat valid dan tidak boleh negatif.' };
    }
    if (numHarga > MAX_HARGA) {
      return { valid: false, error: `Harga produk melebihi batas maksimal yang diizinkan (maksimal Rp ${MAX_HARGA.toLocaleString('id-ID')}).` };
    }
  }

  // 4. Validasi Stok
  if (stok !== undefined && stok !== null && stok !== '') {
    if (typeof stok === 'boolean' || typeof stok === 'object') {
      return { valid: false, error: 'Stok produk harus berupa angka valid.' };
    }
    const numStok = Number(stok);
    if (!Number.isFinite(numStok) || !Number.isInteger(numStok) || numStok < 0) {
      return { valid: false, error: 'Stok produk harus berupa bilangan bulat valid dan tidak boleh negatif.' };
    }
    if (numStok > MAX_STOK) {
      return { valid: false, error: `Stok produk melebihi batas maksimal yang diizinkan (maksimal ${MAX_STOK.toLocaleString('id-ID')} porsi).` };
    }
  }

  // 5. Validasi Rating
  if (rating !== undefined && rating !== null && rating !== '') {
    const numRating = Number(rating);
    if (!Number.isFinite(numRating) || numRating < 0 || numRating > 5) {
      return { valid: false, error: 'Rating produk harus berupa angka antara 0 hingga 5.' };
    }
  }

  const sanitized = {};
  if (nama !== undefined) sanitized.nama = sanitizeText(nama, MAX_NAMA_LEN);
  if (kategori !== undefined) sanitized.kategori = sanitizeText(kategori, MAX_KATEGORI_LEN);
  if (harga !== undefined) sanitized.harga = Number(harga);
  if (stok !== undefined && stok !== '') sanitized.stok = Number(stok);
  else if (!isUpdate) sanitized.stok = 0;

  if (deskripsi !== undefined) sanitized.deskripsi = deskripsi ? sanitizeText(deskripsi, MAX_TEXT_LEN) : null;
  else if (!isUpdate) sanitized.deskripsi = null;

  if (keunggulan !== undefined) sanitized.keunggulan = keunggulan ? sanitizeText(keunggulan, 300) : 'Higienis, lezat, dan terpercaya.';
  else if (!isUpdate) sanitized.keunggulan = 'Higienis, lezat, dan terpercaya.';

  if (rating !== undefined && rating !== '') sanitized.rating = Number(rating);
  else if (!isUpdate) sanitized.rating = 5.0;

  if (terjual !== undefined && terjual !== '') sanitized.terjual = Number(terjual);
  if (gambar !== undefined) sanitized.gambar = sanitizeText(gambar, 255) || '/images/default-menu.jpg';
  else if (!isUpdate) sanitized.gambar = '/images/default-menu.jpg';

  return { valid: true, sanitized };
}

module.exports = {
  escapeHtml,
  sanitizeText,
  validateAndSanitizeProduct,
  MAX_HARGA,
  MAX_STOK
};
