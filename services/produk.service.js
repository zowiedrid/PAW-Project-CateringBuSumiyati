/**
 * Shared Business Logic Service — Produk Katering (Prinsip DRY)
 * PPAW Week 14 — Digunakan ulang (reused) oleh REST API Controller DAN Telegram Bot Handler
 * agar tidak terjadi duplikasi query database maupun logika bisnis.
 */

const ProdukModel = require('../models/produkModel');
const { formatRupiah } = require('../utils/currency');

const LOW_STOCK_THRESHOLD = 30;

/**
 * Mengambil ringkasan katalog & stok terkini dari PostgreSQL
 * Dipakai bersama oleh Telegram Command (/stok, /menu) dan REST API.
 */
async function getCatalogSummary(filter = {}) {
  const products = await ProdukModel.getAll(filter);
  const totalProduk = products.length;
  const totalStok = products.reduce((sum, p) => sum + (Number(p.stok) || 0), 0);
  const lowStockItems = products.filter(p => (Number(p.stok) || 0) <= LOW_STOCK_THRESHOLD);

  return {
    products,
    totalProduk,
    totalStok,
    lowStockItems,
    lowStockThreshold: LOW_STOCK_THRESHOLD
  };
}

/**
 * Memformat daftar stok untuk pesan Telegram (/stok)
 */
function formatStockReportMessage(summary) {
  if (!summary.products || summary.products.length === 0) {
    return '📦 <b>LAPORAN STOK CATERING BU SUMIYATI</b>\n\nBelum ada data menu di database.';
  }

  const lines = summary.products.map((p, idx) => {
    const isLow = (Number(p.stok) || 0) <= summary.lowStockThreshold;
    const statusIcon = isLow ? '⚠️' : '✅';
    return `${idx + 1}. ${statusIcon} <b>${p.nama}</b>\n   Kategori: ${p.kategori} | Harga: ${formatRupiah(p.harga)}\n   Stok: <b>${p.stok} porsi</b>${isLow ? ' <i>(Stok Menipis)</i>' : ''}`;
  });

  return (
    `📦 <b>LAPORAN STOK MENU — CATERING BU SUMIYATI</b>\n` +
    `Total Menu: <b>${summary.totalProduk}</b> | Total Stok: <b>${summary.totalStok} porsi</b>\n` +
    `Stok Menipis (≤${summary.lowStockThreshold}): <b>${summary.lowStockItems.length} menu</b>\n\n` +
    lines.join('\n\n')
  );
}

/**
 * Memformat daftar menu ringkas untuk pesan Telegram (/menu)
 */
function formatCatalogMenuMessage(summary) {
  if (!summary.products || summary.products.length === 0) {
    return '🍱 <b>KATALOG MENU CATERING BU SUMIYATI</b>\n\nBelum ada menu tersedia saat ini.';
  }

  const lines = summary.products.map((p, idx) =>
    `${idx + 1}. <b>${p.nama}</b> (${p.kategori})\n   💰 ${formatRupiah(p.harga)} · Stok: ${p.stok} porsi · ⭐ ${p.rating || 5.0}`
  );

  return (
    `🍱 <b>KATALOG MENU RESMI — CATERING BU SUMIYATI</b>\n\n` +
    lines.join('\n\n') +
    `\n\n💬 Gunakan <code>/tanya &lt;pertanyaan&gt;</code> untuk berkonsultasi dengan Bu Sumiyati AI.`
  );
}

module.exports = {
  LOW_STOCK_THRESHOLD,
  getCatalogSummary,
  formatStockReportMessage,
  formatCatalogMenuMessage
};
