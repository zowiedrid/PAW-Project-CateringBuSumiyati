const { formatRupiah } = require('../../../utils/currency');

describe('Unit Test: utils/currency.js (formatRupiah)', () => {
  it('memformat angka ribuan ke format Rupiah Indonesia dengan benar', () => {
    expect(formatRupiah(28000)).toBe('Rp 28.000');
    expect(formatRupiah(450000)).toBe('Rp 450.000');
    expect(formatRupiah(1250000)).toBe('Rp 1.250.000');
  });

  it('memformat angka 0 dengan benar', () => {
    expect(formatRupiah(0)).toBe('Rp 0');
  });

  it('mengonversi string numerik menjadi format Rupiah yang valid', () => {
    expect(formatRupiah('35000')).toBe('Rp 35.000');
  });

  it('mengembalikan Rp 0 untuk input tidak valid (null, undefined, NaN, teks)', () => {
    expect(formatRupiah(null)).toBe('Rp 0');
    expect(formatRupiah(undefined)).toBe('Rp 0');
    expect(formatRupiah('bukan-angka')).toBe('Rp 0');
  });
});
