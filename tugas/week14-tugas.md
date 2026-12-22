# Tugas Praktikum 14 — Implementasi Integrasi Telegram Bot pada Aplikasi Web

**Mata Kuliah:** TI-501 Pengembangan Aplikasi Web (PPAW) — Project Berkelanjutan  
**Proyek:** Sistem Informasi & Asisten Virtual Cerdas UMKM **Catering Bu Sumiyati**  
**Kelompok:** Kelompok 3 — Kelas A (Teknologi Informasi, Universitas Muhammadiyah Yogyakarta)  
**Bot Telegram:** `@cateringbusumiyatibot` (`cateringbot` — https://t.me/cateringbusumiyatibot)  
**Repository GitHub:** [https://github.com/zowiedrid/PAW-Project-CateringBuSumiyati](https://github.com/zowiedrid/PAW-Project-CateringBuSumiyati)

---

## 👥 Identitas Kelompok (5 Anggota)

| No | Nama Mahasiswa | NIM | Peran Integrasi Week 14 |
|:---:|:---|:---:|:---|
| 1 | **Ilham Fadhilah** | `20200140100` | Pembuatan Bot `@cateringbusumiyatibot`, Telegram API Client (`utils/telegramApi.js`) & Long Polling |
| 2 | **Danar Rohman Rozaqi** | `20240140233` | Shared Business Logic Service DRY (`services/produk.service.js`) & Query PostgreSQL |
| 3 | **M.Ikhlasul** | `20240140234` | Integrasi Notifikasi Bisnis CRUD pada `controllers/apiController.js` |
| 4 | **Anandya Arlys F** | `20240140002` | Bot Command Handler (`/start`, `/menu`, `/stok`, `/status`, `/tanya`) & Otorisasi Admin |
| 5 | **Muhammad Rendra Ananditya** | `20240140212` | Pengujian Otomatis (`Vitest` + `Supertest`) & Dokumentasi `tugas/week14-tugas.md` |

---

## 1. Pembuatan Bot & Konfigurasi Environment (`.env`)

Bot Telegram dibuat melalui layanan resmi **`@BotFather`** dengan perintah `/newbot`:
- **Nama Bot:** `cateringbot`
- **Username Bot:** `@cateringbusumiyatibot`
- **Tautan Bot:** https://t.me/cateringbusumiyatibot

### Konfigurasi Aman Environment (`.env.example`)
Seluruh kredensial rahasia (`TELEGRAM_BOT_TOKEN` dan `TELEGRAM_CHAT_ID`) disimpan eksklusif pada berkas lokal `.env` yang dikecualikan oleh `.gitignore` sehingga **tidak pernah diunggah ke GitHub**:

```env
# Telegram Bot Configuration (Dapatkan token dari @BotFather & Chat ID admin)
TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
TELEGRAM_CHAT_ID=your_telegram_admin_chat_id_here
```

### Screenshot 1 — Verifikasi Bot `@cateringbusumiyatibot` & Status Long Polling

![Screenshot 1 — Verifikasi Bot & Status Long Polling](./images/week14-1-bot-verification.png)

*Penjelasan:* Pemanggilan method `getMe` ke Telegram Bot API mengembalikan `"ok": true` untuk bot `@cateringbusumiyatibot`, dan endpoint `GET /api/status` menampilkan `telegramBot.status: "aktif"`, `pollingActive: true`, serta `adminChatConfigured: true` tanpa pernah membocorkan token bot.

---

## 2. Arsitektur Integrasi Telegram & Prinsip DRY (Don't Repeat Yourself)

Logika bisnis dipisahkan ke dalam **Shared Service Layer** agar dapat digunakan ulang (*reused*) oleh **REST API Web** maupun **Telegram Bot** tanpa duplikasi kode:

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
└── controllers/
    └── apiController.js        # Memicu notifyProductCreated/Updated/Deleted secara non-blocking
```

---

## 3. Notifikasi Otomatis dari Proses Bisnis Web

Setiap perubahan data katalog menu pada aplikasi web (`POST /api/produk`, `PUT /api/produk/:id`, dan `DELETE /api/produk/:id`) secara otomatis mengirimkan notifikasi ke Telegram Admin **setelah** transaksi database PostgreSQL berhasil.

### Screenshot 2 — Aplikasi Web Berjalan (Katalog Menu & Live API)

![Screenshot 2 — Aplikasi Web Catering Bu Sumiyati](./images/week14-2-web-business-process.png)

### Screenshot 3 — Proses Bisnis Web (`POST /api/produk`) & Notifikasi Terkirim ke Telegram

![Screenshot 3 — Proses Bisnis Web & Notifikasi Telegram](./images/week14-3-telegram-notifications.png)

*Penjelasan:* Saat menu baru **Paket Nasi Liwet Solo Spesial** (`Rp 32.000`, stok `45 porsi`) berhasil dibuat melalui `POST /api/produk` (`HTTP 201 Created`), backend langsung mengirim notifikasi **`🆕 MENU BARU DITAMBAHKAN`** ke akun Telegram Admin melalui `@cateringbusumiyatibot` (`ok: true`, `message_id: 5`). Pengiriman bersifat *non-blocking* dan *fault-tolerant*: jika jaringan Telegram gagal, proses bisnis web tetap sukses menyimpan data ke database.

---

## 4. Implementasi Bot Command, Otorisasi Admin & Long Polling

Bot menggunakan mekanisme **Long Polling** (`getUpdates` timeout 20 detik) dengan *singleton guard* (`pollingActive`) sehingga hanya ada **satu proses polling aktif** untuk satu token bot.

| Command | Hak Akses | Reuse Service (DRY) | Fungsi |
|:---|:---:|:---|:---|
| `/start` | Publik | Handler | Menampilkan sambutan, **Chat ID** pengirim, dan daftar perintah bot. |
| `/menu` | Publik | `produk.service.js` → PostgreSQL | Mengambil dan menampilkan katalog menu terkini dari database. |
| `/tanya <teks>` | Publik | `gemini.service.js` → Google Gemini | Berkonsultasi langsung dengan **Bu Sumiyati AI** dari Telegram. |
| `/stok` | **Admin Only** | `produk.service.js` → PostgreSQL | Menampilkan laporan stok seluruh menu dan menandai menu dengan stok menipis (`≤ 30 porsi`). |
| `/status` | **Admin Only** | `sequelize` + `produk.service.js` | Menampilkan status server, uptime, koneksi PostgreSQL, dan status AI Assistant. |

### Screenshot 4 — Eksekusi Live Bot Commands (`/stok`, `/status`, `/tanya`) & Otorisasi Admin

![Screenshot 4 — Live Bot Commands & Otorisasi Admin](./images/week14-4-bot-commands.png)

*Penjelasan:* Command `/stok` dan `/status` yang dikirim dari **Admin Chat ID** berhasil mengambil data riil dari PostgreSQL (termasuk menandai 2 menu dengan stok menipis: *Paket Prasmanan Tradisional Joglo* 25 porsi & *Nasi Tumpeng Kuning Komplit* 12 porsi). Command `/tanya` berhasil menggunakan ulang `gemini.service.js` (prinsip DRY) untuk menjawab rekomendasi nasi box dari Google Gemini. Sementara itu, pengguna non-admin yang mencoba mengakses `/stok` langsung ditolak (`⛔ Akses Ditolak`).

---

## 5. Pengujian Otomatis & Analisis Kendala

Seluruh integrasi Telegram, otorisasi admin, prinsip DRY, dan ketahanan terhadap kegagalan pengiriman notifikasi juga diuji otomatis menggunakan **Vitest + Supertest** (**100/100 total tests passed** across 15 test files):

![Screenshot 5 — Automated Testing Integrasi Telegram](./images/week14-testing-telegram.png)

### Analisis & Penanganan Kendala
1. **Ketahanan Saat Telegram Gagal (*Fault Tolerance*):** Diuji pada `tests/integration/telegram.test.js` dengan menyimulasikan kegagalan jaringan Telegram saat `POST /api/produk` dipanggil. Hasilnya, endpoint web tetap mengembalikan **`HTTP 201 Created`** dan data tetap tersimpan di PostgreSQL tanpa crash.
2. **Pencegahan Konflik Long Polling (`409 Conflict`):** Dengan menambahkan flag *singleton* `pollingActive` pada `services/telegram.service.js` dan menonaktifkan polling saat `NODE_ENV=test`, tidak terjadi duplikasi polling pada satu token bot.
3. **Pengelolaan Kredensial Aman:** Token bot hanya dibaca dari `process.env.TELEGRAM_BOT_TOKEN` di server-side dan tidak pernah terekspos ke frontend maupun repositori GitHub.
