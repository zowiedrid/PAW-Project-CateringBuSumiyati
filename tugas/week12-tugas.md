# Tugas Praktikum 12 — Implementasi dan Pengujian Keamanan Aplikasi Web

**Mata Kuliah:** TI-501 Pengembangan Aplikasi Web (PPAW) — Project Berkelanjutan  
**Proyek:** Sistem Informasi & Asisten Virtual Cerdas UMKM **Catering Bu Sumiyati**  
**Kelompok:** Kelompok 3 — Kelas A (Teknologi Informasi, Universitas Muhammadiyah Yogyakarta)  
**Repository GitHub:** [https://github.com/zowiedrid/PAW-Project-CateringBuSumiyati](https://github.com/zowiedrid/PAW-Project-CateringBuSumiyati)

---

## 👥 Identitas Mahasiswa & Kelompok

| No | Nama Mahasiswa | NIM | Peran Pengujian Keamanan |
|:---:|:---|:---:|:---|
| 1 | **Ilham Fadhilah** | `20200140100` | Implementasi `utils/sanitize.js`, `middlewares/securityHeaders.js` & Validasi Server-Side |
| 2 | **Danar Rohman Rozaqi** | `20240140233` | Pengujian & Analisis SQL Injection (Sequelize Parameterized Query) |
| 3 | **M.Ikhlasul** | `20240140234` | Pengujian HTML Escaping (`<%= %>` vs `<%- %>`) & Perbaikan DOM XSS pada EJS |
| 4 | **Anandya Arlys F** | `20240140002` | Pengujian XSS pada Fitur Chat AI & Guardrail Layer 1/Layer 2 |
| 5 | **Muhammad Rendra Ananditya** | `20240140212` | Automated Security Testing (`Vitest` + `Supertest`) & Dokumentasi Laporan |

---

## 🔍 Ringkasan Audit Keamanan (Sebelum vs Sesudah Perbaikan)

Sebelum pengujian final, dilakukan audit keamanan terhadap codebase proyek dan ditemukan 3 potensi kerentanan yang langsung diperbaiki:

| Aspek | Kondisi Sebelum Perbaikan (Rentan) | Perbaikan yang Diimplementasikan | Status Akhir |
|:---|:---|:---|:---:|
| **Validasi Numerik** | `apiController.js` hanya mengecek `harga < 0`; angka `999999999999999` memicu PostgreSQL `INTEGER` overflow (HTTP 500). | Menambahkan batas aman (`MAX_HARGA = 100.000.000`, `MAX_STOK = 100.000`) dan `Number.isInteger()` di `utils/sanitize.js` → ditolak bersih dengan **HTTP 400**. | **AMAN** |
| **Sanitasi Markup HTML** | Input `<b>tes</b>` hanya di-`trim()`, sehingga tag HTML mentah tersimpan ke database. | Membuat `sanitizeText()` yang menghapus blok `<script>`/`<style>`, strip tag HTML, dan merapikan spasi ganda sebelum disimpan ke DB. | **AMAN** |
| **DOM XSS & Headers** | `showToast()` dan `appendErrorMessage()` di `views/index.ejs` memakai `innerHTML` serta belum ada CSP header. | Mengganti sink DOM ke `textContent` & `addEventListener`, serta memasang `middlewares/securityHeaders.js` (CSP, `X-Content-Type-Options`, `X-Frame-Options`). | **AMAN** |

---

## 1. Pengujian Validasi Input Server-Side

**Target:** Endpoint `POST /api/produk` (mengirim request HTTP langsung via `curl` untuk melewati validasi HTML frontend seperti `required` dan `min`).

**Payload & Skenario yang Diuji:**
1. **Angka sangat besar (Integer Overflow):** `{"nama":"Menu Overflow","kategori":"Nasi Box","harga":999999999999999}`
2. **Satu field wajib tidak diisi (`kategori` kosong):** `{"nama":"Menu Tanpa Kategori","harga":25000,"stok":10}`
3. **Tipe data tidak sesuai (`harga` berupa string):** `{"nama":"Menu Salah Tipe","kategori":"Nasi Box","harga":"mahal"}`
4. **Input kosong langsung:** `{}`

![Screenshot 1 — Validasi Input Server-Side](./images/week12-1-validasi-server.png)

### Analisis Hasil
- **Hasil Pengamatan:** Seluruh 4 skenario input tidak valid **berhasil ditolak oleh backend** dengan status **`HTTP 400 Bad Request`** dan pesan kesalahan yang jelas dan spesifik (misalnya: *"Harga produk melebihi batas maksimal yang diizinkan (maksimal Rp 100.000.000)"* dan *"Kategori produk wajib diisi"*). Tidak ada satu pun data tidak valid yang tersimpan ke database PostgreSQL.
- **Status Keamanan:** **AMAN** — Validasi tetap berjalan ketat di sisi server (`validateAndSanitizeProduct`) meskipun validasi frontend dilewati sepenuhnya.

---

## 2. Pengujian Sanitasi Input (Input Sanitization)

**Target:** Endpoint `POST /api/produk` menggunakan fungsi `sanitizeText()` pada `utils/sanitize.js`.

**Perbandingan Data Sebelum & Sesudah Sanitasi:**

| Field | Input Mentah (Sebelum Sanitasi) | Data Tersimpan (Sesudah Sanitasi) | Perubahan yang Terjadi |
|:---|:---|:---|:---|
| `nama` (Uji 1) | `"   Rizki Ramadan   "` | `"Rizki Ramadan"` | Spasi berlebih di awal dan akhir teks dihilangkan. |
| `kategori` (Uji 1) | `"  Nasi Box  "` | `"Nasi Box"` | Spasi di depan/belakang dirapikan. |
| `nama` (Uji 2) | `"<b>tes</b>"` | `"tes"` | Tag markup HTML `<b>` dan `</b>` dibersihkan tanpa mengubah isi teks valid (`tes`). |

![Screenshot 2 — Sanitasi Input](./images/week12-2-sanitasi-input.png)

### Analisis Hasil
- **Hasil Pengamatan:** Backend menerima input yang valid secara struktur, namun secara otomatis membersihkan spasi berlebih dan membuang tag HTML (`<b>...</b>`) sebelum menulis ke tabel `products` di PostgreSQL.
- **Status Keamanan:** **AMAN** — Data yang disimpan ke database menjadi bersih, seragam, tidak mengandung markup HTML berbahaya, dan tetap mempertahankan makna teks asli pengguna.

---

## 3. Pengujian HTML Escaping (`<%= %>` vs `<%- %>`)

**Target:** Halaman lab pengujian lokal `GET /security-demo` (`views/security-demo.ejs`) yang membandingkan secara langsung output auto-escape EJS (`<%= rawInput %>`) dan output raw HTML (`<%- rawInput %>`).

### 3.1 Payload 1: `<b>apa gitu</b>`

![Screenshot 3a — HTML Escaping Payload Bold](./images/week12-3-html-escaping.png)

### 3.2 Payload 2: `<img src=x onerror=alert(1)>`

![Screenshot 3b — HTML Escaping Payload Img Onerror](./images/week12-3b-html-escaping-img.png)

### Analisis Perbandingan `<%= %>` vs `<%- %>`

| Jenis Output EJS | Hasil pada `<b>apa gitu</b>` | Hasil pada `<img src=x onerror=alert(1)>` | Status Keamanan |
|:---|:---|:---|:---:|
| **Auto-Escape `<%= input %>`** | Ditampilkan literal sebagai teks `<b>apa gitu</b>` (tidak tebal). | Ditampilkan literal sebagai teks `<img src=x onerror=alert(1)>`; browser **tidak** membuat elemen gambar dan **tidak** mengeksekusi `alert(1)`. | **AMAN** |
| **Raw HTML `<%- input %>`** | Diproses sebagai elemen HTML sehingga tulisan menjadi **tebal (bold)**. | Diproses sebagai elemen `<img>` rusak (terlihat ikon broken image) dan memicu event handler `onerror=alert(1)`! | **RENTAN XSS** |

- **Kesimpulan:** Output dari input pengguna pada halaman utama produksi (`views/index.ejs`) wajib selalu menggunakan **auto-escape (`<%= %>`)** secara default karena secara otomatis mengonversi `<`, `>`, `&`, `"`, dan `'` menjadi entitas HTML yang tidak dapat dieksekusi oleh browser.

---

## 4. Pengujian SQL Injection

**Target:** Fitur pencarian menu pada halaman beranda (`GET /?q=' OR '1'='1`) dan endpoint REST API (`GET /api/produk?q=' OR '1'='1`).

**Payload Pengujian:**
```sql
' OR '1'='1
```

![Screenshot 4 — Pengujian SQL Injection](./images/week12-4-sql-injection.png)

### Analisis Hasil
- **Hasil Pengamatan:** Ketika payload `' OR '1'='1` dimasukkan ke kolom pencarian, sistem menampilkannya sebagai string pencarian biasa dan mengembalikan **0 produk ditemukan** (bukan membocorkan seluruh data tabel `products`).
- **Mekanisme Perlindungan:** Pada `models/produkModel.js`, pencarian menggunakan **Sequelize ORM (`Op.iLike`)** yang secara internal menghasilkan **Parameterized Query / Prepared Statement** (`WHERE "nama" ILIKE $1`, dengan parameter terpisah `$1 = "%' OR '1'='1%"`).
- **Status Keamanan:** **AMAN** — Input pengguna diperlakukan sepenuhnya sebagai data literal, bukan bagian dari perintah struktur SQL.

---

## 5. Pengujian Cross-Site Scripting (XSS)

**Target:** Fitur **AI Assistant Chatbot** (`POST /api/chat` & komponen UI `views/index.ejs`) serta pemeriksaan **HTTP Security Headers**.

**Payload Pengujian:**
```html
<script>alert('XSS dari ' + document.cookie)</script>
```

![Screenshot 5 — Pengujian XSS pada Chat AI & Security Headers](./images/week12-5-xss-chat.png)

### Analisis Hasil
- **Hasil Pengamatan:**
  1. Pada **Frontend (`views/index.ejs`)**, pesan pengguna ditampilkan menggunakan properti DOM **`element.textContent`** (bukan `innerHTML`), sedangkan balasan AI di-escape terlebih dahulu (`&`, `<`, `>`) di fungsi `formatMarkdown()`. Browser menampilkan payload sebagai teks biasa dan **tidak pernah mengeksekusi** `alert()` maupun membaca `document.cookie`.
  2. Pada **Backend (`services/gemini.service.js`)**, payload `<script>...` terdeteksi oleh Guardrail Layer 1 (`isOutOfDomain`) sehingga langsung ditolak dengan sopan tanpa memanggil API Gemini dan tanpa menyisipkan tag `<script>` pada balasan JSON.
  3. **Perlindungan Tambahan (HTTP Security Headers):** Middleware `middlewares/securityHeaders.js` menyertakan header `Content-Security-Policy` (`default-src 'self'; object-src 'none'; base-uri 'self'`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, dan `X-XSS-Protection: 1; mode=block`.
- **Status Keamanan:** **AMAN** — Pertahanan berlapis (*Defense-in-Depth*) melindungi aplikasi dari Stored XSS, Reflected XSS, maupun DOM-based XSS.

---

## ✅ Verifikasi Automated Security Testing (Vitest + Supertest)

Seluruh kontrol keamanan di atas juga telah dikunci dalam test otomatis di `tests/unit/utils/sanitize.test.js` dan `tests/integration/security.test.js`:
- **Total Suite:** `13 test files passed (13)` | **`87 tests passed (87)`** dalam `709ms` (termasuk 6 unit test sanitasi/validasi dan 6 integration test keamanan).
