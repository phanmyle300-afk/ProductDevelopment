# TalentScout — Kiến Trúc Hệ Thống, Cơ Sở Dữ Liệu & Bảo Mật Thực Tế

> Tài liệu đặc tả kiến trúc kỹ thuật thực tế đang vận hành của hệ thống **TalentScout AI ATS** (Next.js 14 App Router + Supabase PostgreSQL/Auth/Storage + Python PyMuPDF CLI + Deterministic Skill Matcher).

---

## 1. Tổng Quan Kiến Trúc Thực Tế (Implemented Full-Stack Architecture)

Ở phiên bản hoàn chỉnh phục vụ vận hành và demo thực tế, TalentScout áp dụng kiến trúc **Full-Stack Serverless Gateway kết hợp Python Processing CLI**:
- **Tầng Giao Diện & API Gateway (`frontend/` — Next.js 14 App Router + TypeScript):** Đảm nhận giao diện Recruiter Studio, Candidate Career Portal, Middleware bảo vệ tuyến đường, xác thực phiên JWT phía server và xử lý nghiệp vụ qua Route Handlers (`/api/*`).
- **Tầng Dữ Liệu, Xác Thực & Lưu Trữ (`supabase/` — Supabase Managed Platform):** Cung cấp Supabase Auth (JWT), PostgreSQL kèm **Row Level Security (RLS)** đa tầng theo công ty (`company_id`) và ứng viên (`candidate_id`), cùng Private Storage Bucket (`resumes`) truy cập qua Signed URL ngắn hạn.
- **Tầng Bóc Tách Tài Liệu (`backend/app/services/parse_cli.py` + `resume_parser.py`):** Được Next.js API Route (`/api/resumes/[id]/parse`) gọi qua `child_process.execFile` để trích xuất văn bản CV (PyMuPDF cho PDF, `python-docx` cho DOCX), lọc tấn công Prompt Injection và trả về JSON có bằng chứng trích dẫn (*Zero-Hallucination*).
- **Tầng So Khớp Kỹ Năng & XAI (`frontend/src/lib/skill-matcher.ts`):** Đối chiếu kỹ năng bắt buộc/ưu tiên dựa trên từ điển chuẩn hóa và alias (`skill_aliases`), trả điểm minh bạch kèm đoạn trích dẫn trực tiếp trong CV (*Evidence-Backed XAI*).
- **Tầng Giao Tiếp An Toàn (`email_outbox`):** Bản thảo thư mời phỏng vấn và thư từ chối xây dựng được lưu trong bảng `public.email_outbox` và thư mục `data/outbox/` để Recruiter duyệt trước, tuyệt đối không tự động gửi email thật ra ngoài.

```mermaid
graph TD
    User[Người dùng: Recruiter / Hiring Manager / Candidate] -->|HTTPS| MW[Next.js Middleware<br/>Auth & Cross-Role Guard]
    MW --> UI[Next.js 14 App Router UI<br/>Recruiter Studio & Career Portal]
    UI --> API[Next.js API Route Handlers<br/>/api/* + verifyServerSession]

    API -->|JWT Session + RLS| Auth[(Supabase Auth)]
    API -->|SQL + RLS Multi-tenant| DB[(Supabase PostgreSQL)]
    API -->|Signed URL / Upload| Storage[(Supabase Private Storage: resumes)]
    API -->|execFile CLI| PyCLI[Python CLI: parse_cli.py<br/>PyMuPDF + python-docx + Anti-Injection]
    API --> Matcher[Deterministic Skill Matcher<br/>skill-matcher.ts + XAI Evidence]
    API -->|Safe Draft Storage| Outbox[(public.email_outbox)]
```

### 1.1. So Sánh & Cải Tiến Kiến Trúc (Phản Biện Thiết Kế AI — CLO3)

Trong giai đoạn đầu khởi tạo ý tưởng bằng AI, hệ thống từng được đề xuất theo mô hình **Microservices phân tán** (Kong API Gateway, RabbitMQ, Redis, Celery Worker, Qdrant Vector DB, FastAPI Server riêng và BGE-M3 1536-D embeddings — các mã nguồn tham khảo vẫn được lưu tại `backend/app/`). Tuy nhiên, qua quá trình phân tích rủi ro vận hành, tính khả thi khi kiểm chứng và yêu cầu an toàn dữ liệu, nhóm đã **phản biện và tái cấu trúc sang mô hình tinh gọn thực tế**:

| Tiêu chí | Thiết kế AI đề xuất ban đầu | Kiến trúc cải tiến đang vận hành | Lý do cải tiến & Kiểm chứng |
| :--- | :--- | :--- | :--- |
| **API & Auth** | FastAPI riêng + JWT tự quản lý | **Next.js API Routes + Supabase Auth + RLS** | Loại bỏ điểm lỗi đồng bộ session, tận dụng RLS ở tầng Database để ngăn rò rỉ dữ liệu đa công ty (*Multi-Tenant Isolation*). |
| **Lưu trữ CV** | MinIO S3 tự dựng | **Supabase Private Storage + Signed URL 900s** | File CV không bao giờ công khai URL tĩnh; kiểm tra quyền sở hữu trước khi cấp link tạm. |
| **Bóc tách CV** | Celery Worker + Redis nền | **On-demand Python CLI (`parse_cli.py`)** | Loại bỏ độ phức tạp của broker nền khi demo, vẫn giữ nguyên lõi `PyMuPDF` / `python-docx` và bộ lọc Prompt Injection. |
| **Chấm điểm AI** | LLM chấm tự do + Vector 1536-D | **Deterministic Matcher (`skill-matcher.ts`) + Evidence** | Đảm bảo **Zero-Hallucination** (không bịa kỹ năng, 100% có trích dẫn từ CV), ổn định, không phụ thuộc API LLM ngoài khi demo. |
| **Gửi Email** | SMTP tự động gửi trực tiếp | **Safe Outbox (`email_outbox`) + Human-in-the-Loop** | Ngăn chặn gửi nhầm email rác/từ chối tự động khi chưa có phê duyệt của Recruiter. |

---

## 2. Sơ Đồ Thực Thể Quan Hệ Thực Tế (Supabase ERD)

Cấu trúc cơ sở dữ liệu thực tế được bảo vệ bởi RLS trong [supabase/migrations/20261118_rls_policies.sql](file:///d:/ProductDevelopment/supabase/migrations/20261118_rls_policies.sql) và [supabase/migrations/20261119_create_email_outbox.sql](file:///d:/ProductDevelopment/supabase/migrations/20261119_create_email_outbox.sql):

```mermaid
erDiagram
    COMPANIES ||--o{ COMPANY_MEMBERS : has
    COMPANIES ||--o{ USERS : employs
    COMPANIES ||--o{ JOBS : owns
    COMPANIES ||--o{ EMAIL_OUTBOX : scopes

    JOBS ||--o{ JOB_SKILLS : requires
    SKILLS ||--o{ JOB_SKILLS : mapped_to
    SKILLS ||--o{ SKILL_ALIASES : has_aliases

    CANDIDATES ||--o{ RESUMES : uploads
    CANDIDATES ||--o{ APPLICATIONS : submits
    JOBS ||--o{ APPLICATIONS : receives
    RESUMES ||--o{ APPLICATIONS : attached_to

    APPLICATIONS ||--o{ MATCH_RESULTS : evaluated_by
    APPLICATIONS ||--o{ INTERVIEWS : schedules
    APPLICATIONS ||--o{ OFFERS : issues
    APPLICATIONS ||--o{ EMAIL_OUTBOX : drafts_email

    JOBS {
        uuid id PK
        uuid company_id FK
        string title
        string department
        string location
        string status "open | paused | closed | draft"
    }

    CANDIDATES {
        uuid id PK
        uuid user_id FK
        string full_name
        string email
        string phone
    }

    RESUMES {
        uuid id PK
        uuid candidate_id FK
        string file_url "Supabase Storage key"
        string parse_status "uploaded | parsing | parsed | failed"
        text raw_text
    }

    APPLICATIONS {
        uuid id PK
        uuid candidate_id FK
        uuid job_id FK
        uuid resume_id FK
        string current_stage "applied | ai_screened | recruiter_review | interview | offer | hired | rejected"
    }

    MATCH_RESULTS {
        uuid id PK
        uuid application_id FK
        float skills_score
        float total_score
        string recommendation
        jsonb skill_matches
    }

    EMAIL_OUTBOX {
        uuid id PK
        uuid company_id FK
        uuid application_id FK
        string blind_code "Candidate #TSC-XXXX"
        string stage "interview | rejected"
        string status "draft | approved | archived"
        string subject
        text body
    }
```

---

## 3. Sơ Đồ Luồng Xử Lý Thực Tế (Sequence Diagrams)

### 3.1. Luồng Ứng Viên Nộp CV, Bóc Tách & Chấm Điểm Kỹ Năng

```mermaid
sequenceDiagram
    autonumber
    actor Candidate as Ứng viên
    participant UI as Career Portal (/careers/jobs/[id]/apply)
    participant API as Next.js API (/api/candidates/upload)
    participant DB as Supabase DB & Storage
    participant Parser as parse_cli.py (PyMuPDF)
    participant Matcher as skill-matcher.ts

    Candidate->>UI: Điền thông tin (Email khóa từ session) & chọn file CV
    UI->>API: POST /api/candidates/upload (Multipart FormData)
    API->>API: verifyServerSession() + Chặn Recruiter (403) + Ép email session
    API->>DB: Tra cứu candidate theo user_id -> email, upload file vào bucket 'resumes'
    API->>DB: Insert resumes (uploaded) & applications (applied)
    API-->>UI: 201 Created + Mã hồ sơ #TSC-XXXX

    Note over Parser,Matcher: Khi Recruiter hoặc Candidate kích hoạt bóc tách / sàng lọc:
    API->>Parser: execFile("python", ["parse_cli.py", tempFilePath])
    Parser->>Parser: PyMuPDF / DOCX + Lọc Prompt Injection + Trích xuất bằng chứng
    Parser-->>API: JSON cấu trúc (raw_text, skills, experience, education)
    API->>Matcher: performSkillMatch(rawText, parsedSkills, jobSkills, aliases)
    Matcher-->>API: skills_score + matched/missing evidence
    API->>DB: Lưu match_results (ứng viên bị chặn xem bảng này bởi RLS)
```

### 3.2. Luồng Kanban & Modal AI Outreach (Human-in-the-Loop)

```mermaid
sequenceDiagram
    autonumber
    actor Recruiter as Nhà tuyển dụng
    participant Kanban as /kanban UI
    participant OutreachAPI as /api/outreach/draft
    participant AppAPI as /api/applications
    participant DB as Supabase (applications & email_outbox)

    Recruiter->>Kanban: Kéo thẻ ứng viên sang cột "4. Phỏng vấn" hoặc "7. Từ chối"
    Kanban->>OutreachAPI: GET /api/outreach/draft?applicationId=...&stage=...
    OutreachAPI-->>Kanban: Trả bản thảo sẵn có hoặc mẫu chuẩn (kèm blind_code)
    Note over Kanban: Thẻ CHƯA chuyển cột nếu Recruiter chưa xác nhận modal!
    Recruiter->>Kanban: Nhập lịch phỏng vấn / chỉnh sửa nội dung (hoặc Tạo lại từ mẫu) & Lưu
    Kanban->>OutreachAPI: POST /api/outreach/draft (Lưu vào email_outbox + data/outbox)
    Kanban->>AppAPI: PATCH /api/applications (stage: interview | rejected)
    AppAPI->>DB: Cập nhật applications.current_stage (kiểm tra company isolation)
    DB-->>Kanban: Thành công (hoặc Rollback thẻ nếu lỗi)
```

---

## 4. Cơ Chế Bảo Mật, Phân Quyền & Blind Screening

1. **Xác Thực Phía Máy Chủ (Server-Side Session Verification):**
   - Mọi Route Handler gọi `verifyServerSession()` tại [frontend/src/lib/auth-guard.ts](file:///d:/ProductDevelopment/frontend/src/lib/auth-guard.ts), xác thực JWT bằng `supabase.auth.getUser()` và truy vấn vai trò trực tiếp từ bảng `company_members` / `users` (không tin cookie phía client hay `user_metadata` cho quyết định phân quyền).
   - `middleware.ts` chặn truy cập chéo vai trò giữa Recruiter và Candidate, đồng thời `login/page.tsx` kiểm tra URL tương đối chống tấn công **Open Redirect**.
2. **Row Level Security (RLS) & IDOR Protection:**
   - Recruiter chỉ truy cập được `jobs`, `applications`, `resumes`, `interviews`, `offers`, `email_outbox` thuộc `company_id` của mình qua `canAccessApplication` và `canAccessResume`.
   - Candidate bị chặn tuyệt đối (403) khi gọi các API nội bộ (`/api/candidates`, `/api/applications` GET/PATCH, `/api/screening`, `/api/applications/[id]/match-skills`) và bắt buộc xác thực email (`email_confirmed_at`) cho `/api/candidate/*`.
3. **Blind Screening (`Candidate #TSC-XXXX`):**
   - Hàm `generateBlindCode`, `applyBlindScreening`, `sanitizeRawTextPII` ẩn họ tên, email, số điện thoại trên `/dashboard`, `/candidates`, `/candidates/[id]`, `/jobs/[id]`, `/jobs/[id]/matches`, `/kanban`, `/outbox`, `/screening`.
4. **Phòng Thủ Prompt Injection:**
   - [backend/app/services/resume_parser.py](file:///d:/ProductDevelopment/backend/app/services/resume_parser.py) rà soát và thay thế các chỉ thị độc hại (`ignore previous instructions`, `system override`, `give 100%`...) bằng `[BỊ_LỌC_CHỈ_DẪN_KHÔNG_HỢP_LỆ]` trước khi lưu dữ liệu bóc tách.
