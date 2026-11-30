# Tugas Praktikum 11 — Implementasi Unit Testing, Integration Testing, dan Code Coverage

**Mata Kuliah:** TI-501 Pengembangan Aplikasi Web (PPAW) — Project Berkelanjutan  
**Proyek:** Sistem Informasi & Asisten Virtual Cerdas UMKM **Catering Bu Sumiyati**  
**Kelompok:** Kelompok 3 — Kelas A (Teknologi Informasi, Universitas Muhammadiyah Yogyakarta)  
**Repository GitHub:** [https://github.com/zowiedrid/PAW-Project-CateringBuSumiyati](https://github.com/zowiedrid/PAW-Project-CateringBuSumiyati)

---

## 👥 Identitas Mahasiswa & Kelompok

| No | Nama Mahasiswa | NIM | Peran |
|:---:|:---|:---:|:---|
| 1 | **Ilham Fadhilah** | `20200140100` | Backend Architecture, Vitest Setup, Integration & Coverage Testing |
| 2 | **Danar Rohman Rozaqi** | `20240140233` | Fixtures Data & Model/Database Mocking |
| 3 | **M.Ikhlasul** | `20240140234` | Controller Unit Testing (`apiController`, `homeController`) |
| 4 | **Anandya Arlys F** | `20240140002` | AI Service & Guardrail Unit Testing (`gemini.service`, `validateChatInput`) |
| 5 | **Muhammad Rendra Ananditya** | `20240140212` | Integration Testing (`status`, `products`, `chat`), Code Coverage & Dokumentasi |

---

## 🧱 Struktur Folder Testing & Konfigurasi

Pengujian otomatis diimplementasikan menggunakan **Vitest v5**, **Supertest**, dan **@vitest/coverage-v8** dengan pemisahan yang jelas antara unit testing, integration testing, fixtures, dan setup:

```text
PAW-Project-CateringBuSumiyati/
├── tests/
│   ├── unit/
│   │   ├── controllers/
│   │   │   ├── apiController.test.js      # 18 test cases CRUD & status controller
│   │   │   ├── chat.controller.test.js    # 2 test cases AI chat & fallback controller
│   │   │   └── homeController.test.js     # 9 test cases homepage SSR & form handlers
│   │   ├── services/
│   │   │   └── gemini.service.test.js     # 15 test cases Guardrails, Grounding & Gemini API
│   │   └── utils/
│   │       ├── currency.test.js           # 4 test cases formatRupiah()
│   │       ├── logger.test.js             # 3 test cases middleware requestLogger
│   │       ├── responseHelper.test.js     # 4 test cases response success/error helper
│   │       └── validateChatInput.test.js  # 5 test cases middleware validasi input chat
│   ├── integration/
│   │   ├── status.test.js                 # 4 test cases GET /api/status, GET /, 404 JSON & HTML
│   │   ├── products.test.js               # 6 test cases end-to-end REST API CRUD /api/produk
│   │   └── chat.test.js                   # 5 test cases pipeline POST /api/chat + Guardrails
│   ├── fixtures/
│   │   └── products.js                    # Data contoh produk, payload valid/invalid & prompt uji
│   └── setup/
│       └── test-setup.js                  # Konfigurasi environment test sebelum eksekusi
├── vitest.config.js                       # Konfigurasi Vitest & V8 coverage provider
└── tugas/
    ├── images/
    │   ├── screenshot-1-unit-testing.png
    │   ├── screenshot-2-integration-testing.png
    │   └── screenshot-3-code-coverage.png
    └── week11-tugas.md                    # Dokumen laporan pengujian ini
```

---

## 📸 Screenshot 1 — Hasil Eksekusi Unit Testing

Perintah eksekusi:
```bash
npx vitest run tests/unit
```

![Screenshot 1 — Unit Testing](./images/screenshot-1-unit-testing.png)

**Ringkasan Hasil Unit Testing:**
- **Total File Test:** 8 file (`8 passed`)
- **Total Test Case:** 60 test cases (`60 passed`, `0 failed`)
- **Target Pengujian:**
  1. **Utilities & Middlewares (`tests/unit/utils/`):** Pemformatan mata uang Rupiah (`currency.js`), standardisasi response JSON (`responseHelper.js`), validasi input pesan chat termasuk batas 500 karakter & tipe data (`validateChatInput.js`), serta audit middleware logger (`logger.js`).
  2. **Services (`tests/unit/services/`):** Deteksi prompt injection (`isPotentialPromptInjection`), deteksi pertanyaan di luar domain (`isOutOfDomain`), dynamic context grounding (`buildSystemInstruction`), komunikasi model Gemini dengan mock, dan mekanisme grounded fallback (`generateGroundedFallback`).
  3. **Controllers (`tests/unit/controllers/`):** Seluruh operasi CRUD & status pada `apiController.js`, rendering & form handler pada `homeController.js`, serta endpoint handler `chat.controller.js` baik pada kondisi sukses maupun error (400, 404, 500).

> **Temuan Bug Nyata dari Unit Testing:** Saat pengujian `generateGroundedFallback()` dijalankan, unit test berhasil mendeteksi bug urutan percabangan `if/else if` di `services/gemini.service.js`: kata kunci `'box'` pada kondisi `Nasi Box` menangkap pertanyaan `'Info snack box'` sebelum kondisi `Snack Box` dievaluasi. Bug tersebut telah diperbaiki dengan memprioritaskan pengecekan `snack` sebelum `box`, sehingga seluruh 60 unit test lulus 100%.

---

## 📸 Screenshot 2 — Hasil Eksekusi Integration Testing

Perintah eksekusi:
```bash
npx vitest run tests/integration --reporter=verbose
```

![Screenshot 2 — Integration Testing](./images/screenshot-2-integration-testing.png)

**Ringkasan Hasil Integration Testing:**
- **Total File Test:** 3 file (`3 passed`)
- **Total Test Case:** 15 test cases (`15 passed`, `0 failed`)
- **Alur Integrasi yang Diuji via Supertest + Express App:**
  1. **Alur Status, Web SSR & 404 (`status.test.js`):** Menguji `GET /api/status`, `GET /` (EJS rendering), serta penanganan rute tidak ditemukan untuk endpoint API (404 JSON) dan halaman web (404 HTML).
  2. **Alur CRUD REST API Produk (`products.test.js`):** Menguji siklus lengkap `GET /api/produk` (default & query filter `?kategori=Nasi Box&wrap=true`), `GET /api/produk/:id` (200 & 404), `POST /api/produk` (201 & validasi 400), `PUT /api/produk/:id` (200 & 404), dan `DELETE /api/produk/:id` (200 & 404) menggunakan mock model agar database utama tetap aman.
  3. **Alur AI Assistant Chat (`chat.test.js`):** Menguji interaksi berantai `POST /api/chat` → `validateChatInput` middleware → `chatController` → `geminiService` → response JSON, meliputi pertanyaan valid, input kosong/terlalu panjang (400), blokir prompt injection, penolakan out-of-domain, serta fallback otomatis saat Gemini 503.

---

## 📸 Screenshot 3 — Hasil Pengukuran Code Coverage

Perintah eksekusi:
```bash
npx vitest run --coverage
```

![Screenshot 3 — Code Coverage](./images/screenshot-3-code-coverage.png)

**Ringkasan Metrik Code Coverage (`@vitest/coverage-v8`):**

| Metrik Coverage | Persentase Tercapai | Keterangan |
|:---|:---:|:---|
| **Statements** | **98.23%** | Hampir seluruh pernyataan kode pada controller, service, middleware, route, dan utilitas telah tereksekusi. |
| **Branches** | **85.16%** | Mayoritas percabangan kondisi normal, validasi error (400/404/500), dan guardrail telah diuji. |
| **Functions** | **97.77%** | Hampir seluruh fungsi dan handler pada aplikasi telah dipanggil dan diverifikasi oleh test suite. |
| **Lines** | **98.52%** | Cakupan baris kode keseluruhan sangat tinggi (11/11 test files, 75/75 tests passed). |

---

## ✅ Kesimpulan

Seluruh kebutuhan **Tugas Praktikum 11 (Unit Testing, Integration Testing, dan Code Coverage)** pada proyek berkelanjutan **Catering Bu Sumiyati** telah berhasil diimplementasikan dan diverifikasi:
1. Total **75 test cases** (60 unit tests + 15 integration tests) pada **11 file test** berjalan otomatis melalui Vitest dan **100% lulus (`PASS`)** dalam waktu kurang dari 1 detik.
2. Pengujian terisolasi secara aman dengan *mocking* dan *fixtures* sehingga tidak merusak data PostgreSQL utama maupun mengonsumsi kuota API Gemini saat test dijalankan.
3. Pengukuran *code coverage* dengan `@vitest/coverage-v8` mencapai **98.23% Statements**, **85.16% Branches**, **97.77% Functions**, dan **98.52% Lines**.
