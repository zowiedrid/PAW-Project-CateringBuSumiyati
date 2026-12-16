# Tugas Praktikum 14 — Implementasi Integrasi Telegram Bot pada Aplikasi Web

**Mata Kuliah:** TI-501 Pengembangan Aplikasi Web (PPAW) — Project Berkelanjutan  
**Proyek:** Sistem Informasi & Asisten Virtual Cerdas UMKM **Catering Bu Sumiyati**  
**Kelompok:** Kelompok 3 — Kelas A (Teknologi Informasi, Universitas Muhammadiyah Yogyakarta)  
**Repository GitHub:** [https://github.com/zowiedrid/PAW-Project-CateringBuSumiyati](https://github.com/zowiedrid/PAW-Project-CateringBuSumiyati)

---

## 👥 Identitas Kelompok (5 Anggota)

| No | Nama Mahasiswa | NIM | Peran Integrasi Week 14 |
|:---:|:---|:---:|:---|
| 1 | **Ilham Fadhilah** | `20200140100` | Arsitektur Telegram Bot API (`utils/telegramApi.js`), Long Polling & Wiring `app.js` |
| 2 | **Danar Rohman Rozaqi** | `20240140233` | Shared Business Logic Service DRY (`services/produk.service.js`) & Query PostgreSQL |
| 3 | **M.Ikhlasul** | `20240140234` | Integrasi Notifikasi Bisnis CRUD pada `controllers/apiController.js` |
| 4 | **Anandya Arlys F** | `20240140002` | Bot Command Handler (`/start`, `/menu`, `/stok`, `/status`, `/tanya`) & Otorisasi Admin |
| 5 | **Muhammad Rendra Ananditya** | `20240140212` | Pengujian Otomatis (`Vitest` + `Supertest`) & Dokumentasi `tugas/week14-tugas.md` |

---

## 1. Arsitektur Integrasi Telegram & Prinsip DRY (Don't Repeat Yourself)

Integrasi Telegram Bot dibangun secara modular di sisi backend Express.js dengan memisahkan **Shared Business Service** agar logika katalog produk dan AI dapat digunakan ulang oleh **REST API Web** maupun **Telegram Bot** tanpa duplikasi kode:

```text
PAW-Project-CateringBuSumiyati/
├── utils/
│   └── telegramApi.js          # HTTP wrapper resmi Telegram Bot API (sendMessage, getUpdates, getMe)
├── services/
│   ├── produk.service.js       # Shared DRY Service: getCatalogSummary(), formatStockReportMessage(), formatCatalogMenuMessage()
│   ├── gemini.service.js       # Shared DRY AI Service: askGeminiWithMeta() dipakai Web Chat & /tanya Telegram
│   └── telegram.service.js     # Notifikasi otomatis CRUD + Single-instance Long Polling manager
├── handlers/
│   └── telegramHandler.js      # Dispatcher command (/start, /menu, /stok, /status, /tanya) + otorisasi Admin
├── controllers/
│   └── apiController.js        # Memicu notifyProductCreated/Updated/Deleted secara non-blocking
└── tests/
    ├── unit/services/telegram.test.js
    └── integration/telegram.test.js
```

---

## 2. Pembuatan Bot & Konfigurasi Environment (`.env`)

1. Buka Telegram dan cari **`@BotFather`**.
2. Jalankan perintah `/newbot`, tentukan nama bot (contoh: `Catering Bu Sumiyati Bot`) dan username bot berakhiran `bot`.
3. Simpan token bot yang diberikan BotFather ke berkas `.env` lokal (**tidak pernah di-commit ke GitHub**).
4. Buka bot tersebut, kirim `/start` — bot otomatis membalas menampilkan **Chat ID** pengirim agar dapat disalin ke `TELEGRAM_CHAT_ID`.

### Template Konfigurasi Aman (`.env.example`)
```env
# Telegram Bot Configuration (Dapatkan token dari @BotFather & Chat ID admin)
TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
TELEGRAM_CHAT_ID=your_telegram_admin_chat_id_here
```

> **Catatan Keamanan:** Berkas `.env` terdaftar di `.gitignore`, dan endpoint `GET /api/status` hanya menampilkan status konfigurasi (`aktif` / `belum dikonfigurasi`) tanpa pernah mengekspos `TELEGRAM_BOT_TOKEN`.

### Screenshot Pembuatan Bot (`@BotFather`)
*(Lampirkan screenshot pembuatan bot di `@BotFather` setelah mengisi token pada `.env` lokal:)*
<!-- ![Screenshot BotFather](./images/week14-1-botfather.png) -->

---

## 3. Notifikasi Otomatis dari Proses Bisnis Web

Setiap perubahan data katalog menu pada backend (`POST /api/produk`, `PUT /api/produk/:id`, dan `DELETE /api/produk/:id`) secara otomatis memicu notifikasi terformat ke Telegram Admin **setelah** operasi database PostgreSQL berhasil:

```text
🆕 MENU BARU DITAMBAHKAN

ID Menu: #15
Nama Menu: Paket Nasi Liwet Solo Komplit
Kategori: Nasi Box
Harga: Rp 30.000
Stok Awal: 75 porsi

Status: ✅ Berhasil disimpan ke PostgreSQL
```

- **Fault-Tolerant (Non-Blocking):** Pengiriman notifikasi dibungkus `try/catch` dan `.catch(() => {})`, sehingga apabila Telegram sedang tidak dapat dihubungi atau token belum diisi, **proses bisnis web tetap berjalan normal (`HTTP 201 / 200`) tanpa crash**.

### Screenshot Notifikasi Bisnis di Telegram
<!-- ![Screenshot Notifikasi Telegram](./images/week14-2-notifikasi.png) -->

---

## 4. Implementasi Bot Command & Long Polling

Bot menggunakan mekanisme **Long Polling** (`getUpdates` dengan timeout 20 detik) yang dilengkapi **singleton guard** (`pollingActive`) sehingga hanya terdapat **satu proses polling aktif** untuk satu bot token.

| Command | Hak Akses | Sumber Data (DRY) | Fungsi |
|:---|:---:|:---|:---|
| `/start` | Publik | Handler | Menampilkan sambutan, Chat ID pengirim, dan daftar perintah bot. |
| `/menu` | Publik | `produk.service.js` → PostgreSQL | Menampilkan daftar katalog menu lengkap (harga, stok, rating) secara real-time. |
| `/tanya <teks>` | Publik | `gemini.service.js` → Google Gemini | Berkonsultasi langsung dengan **Bu Sumiyati AI** dari Telegram. |
| `/stok` | **Admin Only** (`TELEGRAM_CHAT_ID`) | `produk.service.js` → PostgreSQL | Menampilkan laporan stok seluruh menu dan menandai menu dengan stok menipis (`≤ 30 porsi`). |
| `/status` | **Admin Only** (`TELEGRAM_CHAT_ID`) | `sequelize` + `produk.service.js` | Menampilkan status server, uptime, koneksi PostgreSQL, dan status AI Assistant. |

### Screenshot Eksekusi Bot Command di Telegram
<!-- ![Screenshot Bot Command](./images/week14-3-command.png) -->

---

## 5. Pengujian Integrasi & Hasil Verifikasi

Seluruh logika Telegram Bot, prinsip DRY, otorisasi Admin, dan ketahanan (*fault tolerance*) terhadap kegagalan notifikasi telah diverifikasi melalui 12 test case khusus Week 14 (**100/100 total tests passed** pada Vitest + Supertest):

![Screenshot Pengujian Otomatis Telegram Integration](./images/week14-testing-telegram.png)

### Ringkasan Skenario Pengujian
1. **Command `/start`, `/menu`, `/tanya`:** Teruji mengambil data dari `produkService` & `geminiService` (prinsip DRY) dan membalas pesan terformat HTML.
2. **Otorisasi Command Admin (`/stok`, `/status`):** Chat ID sesuai `TELEGRAM_CHAT_ID` mendapat laporan stok lengkap (termasuk peringatan stok menipis), sedangkan Chat ID lain langsung ditolak (`⛔ Akses Ditolak`).
3. **Notifikasi Proses Bisnis Web (`POST /api/produk`):** Notifikasi `MENU BARU DITAMBAHKAN` terkirim otomatis setelah data tersimpan di PostgreSQL.
4. **Simulasi Kegagalan Pengiriman Notifikasi:** Saat `notifyProductCreated()` disimulasikan gagal/offline, endpoint `POST /api/produk` tetap mengembalikan **`HTTP 201 Created`** dan data tetap tersimpan aman di database.
