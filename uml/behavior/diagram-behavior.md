# UML Behavior Diagrams — Catering Bu Sumiyati

**Proyek:** Sistem Informasi & Asisten Virtual Cerdas UMKM **Catering Bu Sumiyati**  
**Mata Kuliah:** TI-501 Pengembangan Aplikasi Web (Pertemuan 13 — Pemodelan UML dengan Mermaid)  
**Kelompok:** Kelompok 3 — Kelas A (Teknologi Informasi, UMY)

Dokumen ini berisi kumpulan **Behavior Diagram (Diagram Perilaku)** yang memodelkan interaksi pengguna, alur aktivitas, dan urutan komunikasi pesan antarobjek pada sistem secara dinamis.

---

## 1. Use Case Diagram
**PJ Diagram:** **M.Ikhlasul** (`20240140234`)

### Konsep & Teori
**Use Case Diagram** menggambarkan interaksi fungsional antara **Aktor** (pengguna atau sistem eksternal) dengan **Use Case** (fitur/layanan yang disediakan sistem). Diagram ini menjawab pertanyaan *"siapa dapat melakukan apa di dalam sistem?"* tanpa membahas detail implementasi teknis internal.

- **Aktor Utama:**
  - **Pelanggan (Customer):** Melihat katalog menu, memfilter/mencari hidangan, dan berkonsultasi dengan Asisten Virtual Bu Sumiyati AI.
  - **Admin / Bu Sumiyati:** Mengelola data katalog menu secara penuh (Tambah, Ubah, Hapus), memantau status kesehatan sistem, dan memeriksa audit log request.
  - **Google Gemini API (Sistem Eksternal):** Memproses prompt ter-grounding dari backend dan menghasilkan jawaban percakapan alami.

### Diagram Mermaid — Use Case Diagram

```mermaid
flowchart LR
    Customer(["👤 Pelanggan"])
    Admin(["👩‍🍳 Admin / Bu Sumiyati"])
    Gemini(["🤖 Google Gemini API"])

    subgraph Sistem["Sistem Informasi & Asisten AI Catering Bu Sumiyati"]
        UC1(["Melihat Katalog Menu Katering"])
        UC2(["Filter Kategori & Cari Menu"])
        UC3(["Konsultasi Menu via Chatbot AI"])
        UC4(["Validasi Input & Guardrails AI"])
        UC5(["Dynamic Context Grounding DB"])
        UC6(["Tambah Menu Katering Baru"])
        UC7(["Ubah Harga, Stok & Detail Menu"])
        UC8(["Hapus Menu Katering"])
        UC9(["Cek Healthcheck API & Audit Log"])
    end

    Customer --> UC1
    Customer --> UC2
    Customer --> UC3

    UC3 -.->|"<<include>>"| UC4
    UC3 -.->|"<<include>>"| UC5
    UC3 --> Gemini

    Admin --> UC1
    Admin --> UC6
    Admin --> UC7
    Admin --> UC8
    Admin --> UC9
```

---

## 2. Activity Diagram
**PJ Diagram:** **Anandya Arlys F** (`20240140002`)

### Konsep & Teori
**Activity Diagram** memodelkan alur kerja (*workflow*) dan logika percabangan (*decision node*) dari suatu proses bisnis atau fitur secara bertahap mulai dari titik awal (*Initial Node*) hingga selesai (*Final Node*). Pada proyek ini, Activity Diagram memvisualisasikan alur **Defense-in-Depth AI Chatbot** mulai dari validasi input hingga mekanisme *multi-model failover* dan *grounded fallback*.

### Diagram Mermaid — Activity Diagram (Alur Chat AI & Guardrails)

```mermaid
flowchart TD
    Start((Mulai)) --> Input["Pelanggan mengirim pesan ke POST /api/chat"]
    Input --> Validate{"Validasi Input Middleware\n(String, 1..500 karakter)?"}

    Validate -->|Tidak Valid| Err400["Kembalikan HTTP 400 Bad Request\n(Pesan Error Validasi)"]
    Err400 --> End((Selesai))

    Validate -->|Valid| CheckInj{"Deteksi Prompt Injection /\nJailbreak (Layer 1)?"}
    CheckInj -->|Terdeteksi| RejectInj["Tolak sopan tanpa memanggil LLM\n(Pertahankan peran Bu Sumiyati AI)"]
    RejectInj --> Res200["Kembalikan HTTP 200 JSON ke Frontend"]

    CheckInj -->|Aman| CheckOOD{"Deteksi Pertanyaan\nOut-of-Domain (Coding/Politik)?"}
    CheckOOD -->|Di Luar Domain| RejectOOD["Tolak ramah & arahkan kembali\nke topik menu katering"]
    RejectOOD --> Res200

    CheckOOD -->|Sesuai Domain| FetchDB["Ambil Katalog Menu Terkini\ndari PostgreSQL (Product.findAll)"]
    FetchDB --> BuildPrompt["Bangun System Instruction Dinamis\n(Dynamic Context Grounding)"]
    BuildPrompt --> CallGemini["Kirim Request ke Google Gemini\n(Cascade Failover & Timeout 10s)"]

    CallGemini --> CheckAPI{"Respon Gemini\nBerhasil?"}
    CheckAPI -->|Ya| FormatReply["Format Balasan AI (Markdown)"]
    CheckAPI -->|Gagal / 503| Fallback["Aktifkan Grounded Fallback\nberbasis Data PostgreSQL Riil"]

    FormatReply --> Res200
    Fallback --> Res200
    Res200 --> RenderUI["Tampilkan Chat Bubble di Browser"]
    RenderUI --> End
```

---

## 3. Sequence Diagram
**PJ Diagram:** **Ilham Fadhilah** (`20200140100`)

### Konsep & Teori (Referensi: Dicoding — *Apa Itu Sequence Diagram?*)
**Sequence Diagram** adalah diagram interaksi UML yang menggambarkan bagaimana objek-objek atau komponen sistem saling berkomunikasi melalui pengiriman pesan (*message*) secara berurutan menurut garis waktu (*time sequence*) dari atas ke bawah.

**5 Komponen Utama Sequence Diagram:**
1. **Actor / Participant:** Entitas pengguna atau komponen sistem yang terlibat dalam interaksi (digambarkan di bagian atas diagram).
2. **Lifeline:** Garis putus-putus vertikal di bawah setiap objek yang merepresentasikan rentang waktu keberadaan objek selama proses berlangsung.
3. **Activation Box (Execution Specification):** Kotak persegi panjang vertikal di atas lifeline yang menandakan objek sedang aktif memproses suatu operasi.
4. **Message (Pesan):** Panah horizontal antar-lifeline:
   - *Synchronous Message* (`->>`): Pengirim menunggu balasan sebelum melanjutkan proses.
   - *Return Message* (`-->>`): Mengembalikan hasil/response dari penerima ke pengirim.
5. **Interaction Fragments (`alt`, `opt`, `loop`):** Kotak pengelompokan untuk merepresentasikan percabangan kondisi (*if-else* dengan `alt`), opsi (*opt*), atau perulangan (*loop*).

---

### 3.1 Sequence Diagram — Alur Konsultasi AI Assistant (`POST /api/chat`)

```mermaid
sequenceDiagram
    autonumber
    actor User as Pelanggan (Browser)
    participant Router as Express Router & Logger
    participant Val as validateChatInput Middleware
    participant Ctrl as chat.controller.js
    participant Svc as gemini.service.js
    participant DB as PostgreSQL (Product)
    participant LLM as Google Gemini API

    User->>+Router: POST /api/chat { message }
    Router->>+Val: Validasi tipe, kosong & max 500 char

    alt Input Tidak Valid
        Val-->>User: 400 Bad Request { success: false }
    else Input Valid (Trimmed)
        Val->>+Ctrl: next() -> chat(req, res)
        Ctrl->>+Svc: askGemini(message)

        alt Terdeteksi Prompt Injection / Out-of-Domain
            Svc-->>Ctrl: Pesan penolakan sopan (Guardrail L1)
        else Pertanyaan Valid Seputar Katering
            Svc->>+DB: Product.findAll({ order: id ASC })
            DB-->>-Svc: Daftar menu, harga & stok terkini
            Svc->>Svc: buildSystemInstruction(products)
            Svc->>+LLM: generateContent(userMessage)

            alt Gemini API Merespons Sukses
                LLM-->>-Svc: Jawaban AI ter-grounding
            else Gemini API 503 / Timeout
                Svc->>Svc: generateGroundedFallback(message, products)
            end
            Svc-->>-Ctrl: replyText
        end

        Ctrl-->>-Router: 200 OK { success: true, data: { reply } }
        Router->>Router: Catat audit log ke logs/logger.md
        Router-->>-User: Tampilkan balasan pada Chat Bubble
    end
```

---

### 3.2 Sequence Diagram — Alur CRUD Tambah & Baca Menu (`POST & GET /api/produk`)

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Admin / Bu Sumiyati
    participant UI as Frontend EJS (Fetch API)
    participant API as Express Router (/api/produk)
    participant Ctrl as apiController.js
    participant Model as ProdukModel (Sequelize)
    participant DB as PostgreSQL (catering_db)

    Admin->>+UI: Isi Modal Tambah Menu & Klik Simpan
    UI->>+API: POST /api/produk (JSON Payload)
    API->>+Ctrl: createProduk(req, res)

    alt Validasi Gagal (Nama/Kategori kosong atau Harga < 0)
        Ctrl-->>UI: 400 Bad Request { sukses: false, pesan }
    else Validasi Lolos
        Ctrl->>+Model: ProdukModel.create(data)
        Model->>+DB: INSERT INTO products (...) VALUES (...)
        DB-->>-Model: Record Produk Baru (id)
        Model-->>-Ctrl: newProduct JSON
        Ctrl-->>-API: 201 Created { sukses: true, data }
        API-->>-UI: Response JSON 201
        UI->>+API: GET /api/produk (Refresh Katalog)
        API->>+Ctrl: getProduk(req, res)
        Ctrl->>+Model: ProdukModel.getAll()
        Model->>+DB: SELECT * FROM products ORDER BY id ASC
        DB-->>-Model: Array Produk Terbaru
        Model-->>-Ctrl: data[]
        Ctrl-->>-UI: 200 OK [ ...produk ]
        UI-->>-Admin: Render Kartu Menu Baru di Halaman Web
    end
```
