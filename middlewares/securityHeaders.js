/**
 * Middleware HTTP Security Headers (Defense-in-Depth)
 * PPAW Week 12 — Melindungi aplikasi dari XSS, Clickjacking, dan MIME Sniffing
 */

function securityHeaders(req, res, next) {
  // Mencegah MIME-type sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // Mencegah Clickjacking (hanya izinkan framing dari origin yang sama)
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');

  // Mengaktifkan proteksi XSS bawaan browser lama
  res.setHeader('X-XSS-Protection', '1; mode=block');

  // Membatasi informasi Referrer ke domain eksternal
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Content Security Policy (CSP) — izinkan Tailwind CDN & Google Fonts, blokir object/base-uri
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com; " +
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.tailwindcss.com; " +
    "font-src 'self' https://fonts.gstatic.com; " +
    "img-src 'self' data: https:; " +
    "connect-src 'self'; " +
    "object-src 'none'; " +
    "base-uri 'self';"
  );

  next();
}

module.exports = securityHeaders;
