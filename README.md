# TalentScout — Hệ Thống Quản Lý Tuyển Dụng & Sàng Lọc Hồ Sơ Ứng Viên Thông Minh (AI ATS)

> Đồ án học phần: **Phát triển Sản phẩm Ứng dụng Trí tuệ Nhân tạo (AI Product Development)**  
> Đề tài: **TalentScout — Nền tảng Quản trị Tuyển dụng và Sàng lọc Hồ sơ Ứng viên Minh bạch (XAI) & Công bằng (Blind Screening)**  
> Sinh viên thực hiện: **Phan Thị Mỹ Lệ** — Mã SV: **23IT140**  
> Giảng viên hướng dẫn: **ThS. Lê Thành Công**

---

### 🎯 Tổng Quan & Nguyên Tắc Cốt Lõi

**TalentScout** số hóa toàn diện quy trình tuyển dụng giữa **Ứng viên (Candidate)** và **Nhà tuyển dụng (Recruiter / Hiring Manager)** trên nền tảng **Next.js 14 + Supabase + Python PyMuPDF CLI**, đảm bảo 4 nguyên tắc bất khả xâm phạm:
1. **Human-in-the-Loop:** AI chỉ hỗ trợ bóc tách CV, chấm điểm khớp kỹ năng và chuẩn bị bản thảo email; hệ thống **không bao giờ tự động loại (auto-reject)** hoặc tự động gửi email khi chưa có xác nhận của Recruiter.
2. **Evidence-Backed XAI (Zero-Hallucination):** Mọi điểm số khớp kỹ năng đều đi kèm đoạn văn bản trích dẫn trực tiếp từ CV và hỗ trợ chuẩn hóa từ đồng nghĩa (`skill-matcher.ts`).
3. **Blind Screening (Chống Thiên Vị):** Công tắc ẩn danh PII (`Candidate #TSC-XXXX`, ẩn họ tên/email/SĐT) đồng bộ trên các màn hình Recruiter (`Dashboard`, `Ứng viên`, `Chi tiết hồ sơ`, `Kanban`, `Outbox`).
4. **Bảo mật & Cách ly Đa Công Ty (RLS + Server-Side Auth):** Kiểm tra phiên JWT phía server (`verifyServerSession`), phân quyền theo `company_members`/`users`, cô lập dữ liệu theo `company_id`, lọc Prompt Injection trong CV và lưu thư vào Safe Outbox (`public.email_outbox`).

---

### 🔄 Quy Trình Vận Hành Pipeline 7 Giai Đoạn

Hệ thống quản trị vòng đời đơn ứng tuyển theo 7 cột chuẩn trên bảng Kanban (`/kanban`):
`applied` (1. Ứng Tuyển Mới) $\rightarrow$ `ai_screened` (2. Đã Chấm AI) $\rightarrow$ `recruiter_review` (3. Recruiter Đánh Giá) $\rightarrow$ `interview` (4. Vòng Phỏng Vấn) $\rightarrow$ `offer` (5. Đề Xuất Offer) $\rightarrow$ `hired` (6. Tuyển Thành Công) / `rejected` (7. Từ Chối).

- Khi kéo thẻ sang `interview` hoặc `rejected`, hệ thống **chưa đổi trạng thái ngay** mà mở **Modal AI Outreach** để Recruiter điền thông tin/chỉnh sửa thư và lưu vào `public.email_outbox` trước khi xác nhận chuyển vòng.
- Xem thêm chi tiết kiến trúc thực tế tại [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) và nhật ký phản biện AI tại [docs/AI_EVIDENCE_LOG.md](docs/AI_EVIDENCE_LOG.md).

---

### 📂 Cấu Trúc Thư Mục Thực Tế (Repository Layout)

```text
ProductDevelopment/
├── frontend/                              # Next.js 14 App Router + TypeScript + Tailwind CSS (Chạy chính khi demo)
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx                   # Trang chủ giới thiệu tương tác + ScrollReveal & Blind Mode demo
│   │   │   ├── login/, (auth)/register/   # Đăng nhập & Đăng ký 2 vai trò (chống Open Redirect)
│   │   │   ├── careers/ & (candidate)/    # Cổng việc làm công khai, nộp CV & theo dõi đơn ứng tuyển
│   │   │   ├── (dashboard)/               # Recruiter Studio (12 màn hình: Dashboard, Jobs, Kanban, Outbox...)
│   │   │   └── api/                       # 20 Next.js API Route Handlers (Supabase + RLS + CLI)
│   │   ├── components/                    # Sidebar (12 mục Recruiter / 3 nhóm), CandidateHeader (3 mục), ScrollReveal, UI Kit
│   │   ├── lib/                           # auth-guard.ts, skill-matcher.ts, auth-storage.ts
│   │   └── middleware.ts                  # Bảo vệ route & phân quyền chéo vai trò
│   └── tests/                             # Unit test cho skill-matcher.ts (skill-matcher.test.mjs)
├── backend/                               # Lõi Python xử lý tài liệu & Bộ test FastAPI tham chiếu
│   ├── app/services/
│   │   ├── parse_cli.py                   # CLI được Next.js gọi trực tiếp qua execFile để bóc tách CV
│   │   └── resume_parser.py               # PyMuPDF + python-docx + Anti-Prompt-Injection
│   └── tests/                             # Bộ kiểm thử Pytest (39 test cases trên 7 tệp)
├── supabase/                              # Chính sách bảo mật & dữ liệu Supabase
│   ├── migrations/                        # RLS Policies (20261118) & Email Outbox (20261119)
│   ├── tests/rls_tests.sql                # Kịch bản kiểm thử phân quyền RLS (12 ca test)
│   └── seed.sql                           # Dữ liệu mẫu tham khảo
├── prompts/                               # Bộ mẫu Prompt Engineering chuẩn hóa (NER, XAI, Outreach)
├── scripts/                               # Thực hành Lab 2 (Prompt Engineering) & Lab 3 Demo
├── docs/                                  # PRD, Architecture, UI/UX, Research, Roadmap, AI Evidence Log, User Guide
└── .agents/                               # 66 Agent Skills & quy chuẩn vận hành AI Agent
```

---

### 🚀 Hướng Dẫn Khởi Chạy Demo (Quickstart)

> **Lưu ý:** Toàn bộ ứng dụng web, xác thực, lưu trữ Supabase và bóc tách CV Python CLI đều vận hành trực tiếp qua **Frontend Next.js (`http://localhost:3000`)** — **không cần khởi chạy server FastAPI riêng khi demo**.

#### 1. Chuẩn bị môi trường
- Tạo tệp `frontend/.env.local` với `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (hoặc anon key).
- Đảm bảo máy trạm đã cài **Node.js (v20+ / v24)** và **Python 3.11+** cùng thư viện bóc tách (`pip install pymupdf python-docx`).

#### 2. Khởi chạy ứng dụng
```powershell
cd frontend
npm install
npm run dev
```
Mở trình duyệt tại [http://localhost:3000](http://localhost:3000).

*(Tùy chọn — nếu muốn chạy server FastAPI tham khảo riêng tại port 8000)*:
```powershell
cd backend
$env:PYTHONPATH="."
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

---

### 🧪 Kiểm Thử Tự Động (Automated Tests & Verification)

```powershell
# 1. Kiểm tra TypeScript và Production Build của Frontend
cd frontend
npx tsc --noEmit
npm run build

# 2. Chạy Unit Test cho động cơ so khớp kỹ năng (skill-matcher.ts)
npm test
# (hoặc: node --test tests/skill-matcher.test.mjs)

# 3. Chạy bộ kiểm thử Pytest ở backend (từ thư mục gốc)
cd ..
$env:PYTHONPATH="backend"
python -m pytest backend/tests
```

---

### 📚 Bộ Tài Liệu Học Phần & Báo Cáo

- **Product Requirements Document (PRD):** [docs/PRD.md](docs/PRD.md)
- **Kiến trúc Hệ thống & Database Thực tế:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- **Nghiên cứu Thị trường & Khám phá Sản phẩm:** [docs/RESEARCH.md](docs/RESEARCH.md)
- **Đặc tả Giao diện UI/UX:** [docs/UI_UX_DESIGN.md](docs/UI_UX_DESIGN.md)
- **Lộ trình AI & Nguyên tắc Đạo đức (EEOC Four-Fifths):** [docs/ROADMAP.md](docs/ROADMAP.md)
- **Nhật ký Minh chứng Sử dụng AI & Prompt Engineering:** [docs/AI_EVIDENCE_LOG.md](docs/AI_EVIDENCE_LOG.md)
- **Hướng dẫn Sử dụng Toàn bộ Hệ thống:** [docs/USER_GUIDE.md](docs/USER_GUIDE.md)
- **Bộ mẫu Prompt chuẩn hóa:** [prompts/README.md](prompts/README.md)
- **Thực hành Lab 2 (Prompt Engineering):** `python scripts/lab2_prompt_engineering.py`
- **Thực hành Lab 3 (Product Demo):** `python scripts/lab3_product_demo.py`

---

### 📋 Đối Chiếu Đề Cương & Chuẩn Đầu Ra Học Phần (CLOs 1–4)

| Chuẩn đầu ra / Chương học phần | Minh chứng cụ thể trong Repository |
| :--- | :--- |
| **CLO1** — Khả năng, hạn chế, rủi ro & AI có trách nhiệm | Phân tích rủi ro Hallucination, Indirect Prompt Injection, Bias & 4 nguyên tắc Responsible AI (`Human-in-the-Loop`, `Zero-PII`, `Blind Screening`, `EEOC Four-Fifths`) trong [docs/ROADMAP.md](docs/ROADMAP.md), [docs/PRD.md](docs/PRD.md) và [AGENTS.md](AGENTS.md). |
| **CLO2** — Vận dụng Prompt Engineering & lưu minh chứng AI | 66 Agent Skills ([.agents/AGENTS.md](.agents/AGENTS.md)), bộ prompt sandboxing `<cv_content>` + Few-Shot + CoT + JSON Schema ([prompts/](prompts/README.md)), kịch bản so sánh thực nghiệm [scripts/lab2_prompt_engineering.py](scripts/lab2_prompt_engineering.py) và nhật ký cải tiến [docs/AI_EVIDENCE_LOG.md](docs/AI_EVIDENCE_LOG.md). |
| **CLO3** — Phân tích, thiết kế, phản biện & cải tiến kết quả AI | Tài liệu đặc tả đầy đủ ([docs/RESEARCH.md](docs/RESEARCH.md), [docs/PRD.md](docs/PRD.md), [docs/UI_UX_DESIGN.md](docs/UI_UX_DESIGN.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)); phản biện tinh gọn kiến trúc sang Next.js + Supabase RLS và sửa 6 nhóm lỗi từ mã nguồn AI sinh ([docs/AI_EVIDENCE_LOG.md](docs/AI_EVIDENCE_LOG.md)). |
| **CLO4** — Sản phẩm hoàn thiện vận hành thực tế & tài liệu chuyển giao | 46 routes Next.js 14 App Router + 20 API routes (`frontend/`), Python CLI bóc tách PDF/DOCX (`backend/app/services/parse_cli.py`), RLS (`supabase/migrations/`), **39/39 Pytest** + **4/4 JS unit test** PASS và hướng dẫn [docs/USER_GUIDE.md](docs/USER_GUIDE.md). |
