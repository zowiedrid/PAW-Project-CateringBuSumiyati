const { escapeHtml, sanitizeText, validateAndSanitizeProduct } = require('../../../utils/sanitize');

describe('Unit Test: utils/sanitize.js (Week 12 Security)', () => {
  describe('escapeHtml()', () => {
    it('meng-escape karakter berbahaya HTML (<, >, &, ", \')', () => {
      expect(escapeHtml('<b>apa gitu</b>')).toBe('&lt;b&gt;apa gitu&lt;/b&gt;');
      expect(escapeHtml('<img src=x onerror=alert(1)>')).toBe('&lt;img src=x onerror=alert(1)&gt;');
      expect(escapeHtml("<script>alert('XSS')</script>")).toBe('&lt;script&gt;alert(&#39;XSS&#39;)&lt;/script&gt;');
    });
  });

  describe('sanitizeText()', () => {
    it('menghilangkan spasi berlebih di awal, akhir, dan tengah teks', () => {
      expect(sanitizeText('   Rizki   Ramadan   ')).toBe('Rizki Ramadan');
    });

    it('menghapus tag HTML dan blok <script> tanpa merusak teks valid', () => {
      expect(sanitizeText('<b>tes</b>')).toBe('tes');
      expect(sanitizeText("Menu <script>alert('XSS')</script>Spesial")).toBe('Menu Spesial');
    });
  });

  describe('validateAndSanitizeProduct()', () => {
    it('menolak harga terlalu besar (integer overflow > Rp 100.000.000)', () => {
      const res = validateAndSanitizeProduct({
        nama: 'Nasi Box',
        kategori: 'Nasi Box',
        harga: 999999999999999,
        stok: 10
      });
      expect(res.valid).toBe(false);
      expect(res.error).toContain('melebihi batas maksimal');
    });

    it('menolak tipe data tidak sesuai (harga berupa string teks atau nama berupa angka)', () => {
      const badHarga = validateAndSanitizeProduct({ nama: 'Menu A', kategori: 'Nasi Box', harga: 'mahal' });
      expect(badHarga.valid).toBe(false);

      const badNama = validateAndSanitizeProduct({ nama: 12345, kategori: 'Nasi Box', harga: 25000 });
      expect(badNama.valid).toBe(false);
    });

    it('mensanitasi spasi ekstra dan tag HTML pada input valid', () => {
      const res = validateAndSanitizeProduct({
        nama: '   <b>Rizki Ramadan</b>   ',
        kategori: '  Nasi Box  ',
        harga: 25000,
        stok: 50
      });
      expect(res.valid).toBe(true);
      expect(res.sanitized.nama).toBe('Rizki Ramadan');
      expect(res.sanitized.kategori).toBe('Nasi Box');
    });
  });
});
