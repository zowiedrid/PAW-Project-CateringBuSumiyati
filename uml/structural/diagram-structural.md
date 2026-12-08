# UML Structural Diagrams — Catering Bu Sumiyati

**Proyek:** Sistem Informasi & Asisten Virtual Cerdas UMKM **Catering Bu Sumiyati**  
**Mata Kuliah:** TI-501 Pengembangan Aplikasi Web (Pertemuan 13 — Pemodelan UML dengan Mermaid)  
**Kelompok:** Kelompok 3 — Kelas A (Teknologi Informasi, UMY)

Dokumen ini berisi kumpulan **Structural Diagram (Diagram Struktural)** yang memodelkan arsitektur statis sistem: struktur kelas beserta atribut/method, relasi antarmodul MVC, serta pemetaan komponen dan infrastruktur deployment.

---

## 1. Class Diagram
**PJ Diagram:** **Danar Rohman Rozaqi** (`20240140233`)

### Konsep & Teori
**Class Diagram** adalah diagram struktural utama dalam UML yang memodelkan struktur kelas, atribut (*properties*), operasi (*methods*), tingkat visibilitas (`+` public, `-` private), serta hubungan antar-kelas (*association*, *dependency*, *composition*) pada arsitektur **Model-View-Controller (MVC)** aplikasi **Catering Bu Sumiyati**.

- **Model Layer:** `Product` (Sequelize Entity) & `ProdukModel` (Repository/Facade CRUD).
- **Controller Layer:** `ApiController`, `HomeController`, dan `ChatController`.
- **Service Layer:** `GeminiService` (Dynamic Grounding, Guardrails, & Failover).
- **Middleware & Utility Layer:** `RequestLogger`, `ValidateChatInput`, `CurrencyUtil`, dan `ResponseHelper`.

### Diagram Mermaid — Class Diagram

```mermaid
classDiagram
    class Product {
        +int id PK
        +string nama
        +string kategori
        +text deskripsi
        +int harga
        +int stok
        +float rating
        +int terjual
        +string gambar
        +text keunggulan
        +timestamp createdAt
        +timestamp updatedAt
    }

    class ProdukModel {
        +Model ProductEntity
        +getAll(filter) Promise~Array~
        +getById(id) Promise~Object~
        +create(data) Promise~Object~
        +update(id, data) Promise~Object~
        +delete(id) Promise~boolean~
        +getCategories() Promise~Array~
        +initAndSeed() Promise~void~
    }

    class ApiController {
        +getStatus(req, res) Promise~void~
        +getProduk(req, res) Promise~void~
        +getProdukById(req, res) Promise~void~
        +createProduk(req, res) Promise~void~
        +updateProduk(req, res) Promise~void~
        +deleteProduk(req, res) Promise~void~
    }

    class HomeController {
        +index(req, res) Promise~void~
        +handleCreate(req, res) Promise~void~
        +handleUpdate(req, res) Promise~void~
        +handleDelete(req, res) Promise~void~
    }

    class ChatController {
        +chat(req, res) Promise~void~
    }

    class GeminiService {
        -GoogleGenerativeAI genAI
        -string MODEL_NAME
        -Array FALLBACK_MODELS
        +buildSystemInstruction() Promise~string~
        +isPotentialPromptInjection(message) boolean
        +isOutOfDomain(message) boolean
        +generateGroundedFallback(message, products) string
        +askGemini(userMessage) Promise~string~
    }

    class ValidateChatInput {
        -int MAX_MESSAGE_LENGTH
        +validateChatInput(req, res, next) void
    }

    class RequestLogger {
        -string logPath
        +escapeMarkdown(text) string
        +requestLogger(req, res, next) void
    }

    class CurrencyUtil {
        +formatRupiah(amount) string
    }

    ProdukModel "1" *-- "many" Product : mengelola entitas
    ApiController ..> ProdukModel : menggunakan
    HomeController ..> ProdukModel : menggunakan
    HomeController ..> CurrencyUtil : memformat harga
    ChatController ..> GeminiService : memanggil AI
    ChatController ..> ValidateChatInput : divalidasi oleh
    GeminiService ..> Product : dynamic grounding
```

---

## 2. Component & Deployment Diagram
**PJ Diagram:** **Muhammad Rendra Ananditya** (`20240140212`)

### Konsep & Teori
**Component & Deployment Diagram** menggambarkan bagaimana aplikasi dipecah menjadi modul-modul perangkat lunak yang saling berinteraksi (komponen Express MVC, middleware, ORM, AI SDK) serta bagaimana komponen tersebut dipetakan pada node lingkungan eksekusi (*Client Browser*, *Node.js Application Server*, *PostgreSQL Database Server*, dan *Google Cloud Gemini API*).

- **Keamanan Infrastruktur:** API Key Google Gemini dan kredensial PostgreSQL diisolasi penuh pada berkas `.env` di node server dan tidak pernah terekspos ke node client browser.
- **Audit Persisten:** Seluruh trafik HTTP dicatat oleh komponen `logger.js` ke berkas lokal `logs/logger.md`.

### Diagram Mermaid — Component & Deployment Diagram

```mermaid
flowchart TB
    subgraph ClientNode["💻 Client Device (Web Browser)"]
        BrowserUI["Frontend Web UI\n(EJS HTML + Tailwind CSS + Fetch API)"]
        ChatbotUI["Komponen Chatbot Interaktif\n(Chat Bubbles & Quick Chips)"]
        ApiTester["Live REST API Terminal Tester"]
    end

    subgraph ServerNode["🟢 Node.js Application Server (Express.js :3000)"]
        subgraph MiddlewareComp["Middleware Layer"]
            Logger["middlewares/logger.js\n(Audit Trail HTTP)"]
            Validator["middlewares/validateChatInput.js\n(Max 500 Chars & Sanitize)"]
        end

        subgraph RouterComp["Routing Layer"]
            WebRoute["routes/web.js (SSR)"]
            ApiRoute["routes/api.js (REST CRUD)"]
            ChatRoute["routes/chat.routes.js (AI Chat)"]
        end

        subgraph LogicComp["Controller & Service Layer"]
            HomeCtrl["controllers/homeController.js"]
            ApiCtrl["controllers/apiController.js"]
            ChatCtrl["controllers/chat.controller.js"]
            GeminiSvc["services/gemini.service.js\n(Grounding + Guardrails + Failover)"]
        end

        subgraph DataComp["ORM & Config Layer"]
            SeqORM["models/produkModel.js\n(Sequelize ORM)"]
            EnvConfig[".env & config/\n(API Key & DB Credentials)"]
            LogFile["logs/logger.md\n(Markdown Request Audit)"]
        end
    end

    subgraph DBNode["🐘 PostgreSQL Database Server (:5432)"]
        PG[("Database: catering_db\nTabel: products")]
    end

    subgraph CloudNode["☁️ Google Cloud AI Platform"]
        GeminiCloud["Google Gemini API\n(gemini-flash-lite-latest / Cascade)"]
    end

    BrowserUI -->|HTTP GET /| WebRoute
    BrowserUI -->|HTTP CRUD /api/produk| ApiRoute
    ChatbotUI -->|HTTP POST /api/chat| ChatRoute
    ApiTester -->|HTTP GET/POST/PUT/DEL| ApiRoute

    WebRoute --> Logger
    ApiRoute --> Logger
    ChatRoute --> Logger
    Logger -.->|Append Log| LogFile

    WebRoute --> HomeCtrl --> SeqORM
    ApiRoute --> ApiCtrl --> SeqORM
    ChatRoute --> Validator --> ChatCtrl --> GeminiSvc

    GeminiSvc -.->|Read Key| EnvConfig
    SeqORM -.->|Read DB Config| EnvConfig
    SeqORM <-->|TCP/IP SQL Pool| PG
    GeminiSvc -->|Read Live Catalog| PG
    GeminiSvc <-->|HTTPS REST SDK| GeminiCloud
```
