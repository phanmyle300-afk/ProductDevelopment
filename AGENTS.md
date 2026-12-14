# AGENTS.md - System Instructions for AI Agents (Project: TalentScout AI ATS)

## 1. Project Overview & Mission
- **Project Name:** TalentScout — Nền tảng Quản trị Tuyển dụng và Sàng lọc Hồ sơ Ứng viên Thông minh bằng AI.
- **Core Mission:** Tự động hóa toàn diện quy trình tuyển dụng thông qua pipeline phân tích đa tầng, đảm bảo tính minh bạch (XAI), công bằng (EEOC Four-Fifths Rule), và bảo mật thông tin ứng viên (Blind Screening).

## 2. Monorepo Architecture & Layout
- `frontend/`: Next.js 14 App Router + TypeScript + Tailwind CSS (Recruiter Studio, Candidate Portal, 20 Next.js API Route Handlers `/api/*`, `src/lib/auth-guard.ts`, `src/lib/skill-matcher.ts`, và `tests/skill-matcher.test.mjs`).
- `backend/`: Lõi xử lý Python CLI (`app/services/parse_cli.py`, `resume_parser.py` cho PyMuPDF + python-docx + chống Prompt Injection), FastAPI tham chiếu (`app/main.py`, `app/services/screening_engine.py`, `job_analyzer.py`, `embedding_service.py`, `pipeline_service.py`, `analytics_service.py`), và bộ kiểm thử `tests/` (39 Pytest test cases).
- `supabase/`: PostgreSQL migrations (`migrations/20261118_rls_policies.sql`, `20261119_create_email_outbox.sql`), kịch bản kiểm thử RLS (`tests/rls_tests.sql`), và `seed.sql`.
- `prompts/`: Prompt templates chuẩn hóa cho NER, XAI synthesis, và Outreach (`README.md`, `ner_resume_extraction.md`, `xai_screening_synthesis.md`, `outreach_email_templates.md`).
- `scripts/`: Kịch bản thực hành Prompt Engineering (`lab2_prompt_engineering.py`), Product Demo (`lab3_product_demo.py`), và tiện ích seed.
- `docs/`: Bộ tài liệu học phần chuẩn hóa (`PRD.md`, `RESEARCH.md`, `ARCHITECTURE.md`, `UI_UX_DESIGN.md`, `ROADMAP.md`, `AI_EVIDENCE_LOG.md`, `USER_GUIDE.md`).
- `.agents/`: Quy chuẩn điều phối AI Agent và 66 Agent Skills tại `.agents/skills/`.

## 3. Core Processing Pipeline & Evaluation Rules
Khi phát triển hoặc sửa đổi logic xử lý hồ sơ, mọi Agent phải tuân thủ nghiêm ngặt **Pipeline 8 bước**:
1. **Ingest & OCR:** `PyMuPDF` (native text) $\rightarrow$ `Tesseract OCR` (bản scan) $\rightarrow$ `LayoutLMv3`.
2. **Parse:** `Spacy NER` + `ESCO taxonomy` (trích xuất kỹ năng, kinh nghiệm, học vấn).
3. **Embedding:** `BAAI/bge-m3` (Local) hoặc OpenAI `text-embedding-3-small` (1536-D vector).
4. **Hybrid Match (4 thành phần):**
   - `skills`: Bắt buộc + cộng thêm (Phạt 25% điểm nếu thiếu mandatory skills).
   - `experience`: Kinh nghiệm thực tế vs yêu cầu tối thiểu.
   - `education`: Cấp bậc học vấn (Tiến sĩ / Thạc sĩ / Cử nhân / Khóa học).
   - `semantic`: Cosine similarity giữa vector CV và JD.
5. **XAI Synthesis:** Sinh giải thích minh bạch (Điểm mạnh, Skill Gaps, Câu hỏi phỏng vấn gợi ý).
6. **Blind Masking:** Băm PII nếu kích hoạt (`Candidate #TSC-XXXX`, ẩn SĐT/Email/Trường học).
7. **ATS Kanban Stage:** Chuyển trạng thái qua 7 vòng (`applied → ai_screened → recruiter_review → interview → offer → hired / rejected`) với nguyên tắc Human-in-the-Loop (AI không bao giờ tự động reject).
8. **Safe Outbox Outreach:** Lưu bản thảo email mời phỏng vấn/từ chối xây dựng vào `public.email_outbox` (`data/outbox/` khi preview) để Recruiter kiểm duyệt trước khi gửi.

## 4. AI Providers & Fallback Strategy
Khi viết code tích hợp AI services, phải thiết lập cơ chế fallback theo thứ tự ưu tiên:
- **OCR / Parsing:** PyMuPDF $\rightarrow$ Tesseract $\rightarrow$ LayoutLMv3.
- **NER (Extraction):** Spacy + ESCO (Offline) $\rightarrow$ Gemini 1.5 Flash / GPT-4o-mini.
- **Embeddings:** `bge-m3` (Local) $\rightarrow$ OpenAI text-embedding-3-small.
- **XAI Reasoning:** Gemini 1.5 Flash $\rightarrow$ OpenAI GPT-4o-mini $\rightarrow$ Ollama Llama-3-70B.

## 5. Development & CLI Commands Reference
- **Frontend Next.js App & Tests:**
  ```powershell
  cd frontend
  npm install
  npm run dev
  npx tsc --noEmit
  npm test
  ```
- **Backend Python CLI, FastAPI (tùy chọn) & Pytest:**
  ```powershell
  pip install -r backend/requirements.txt -r backend/requirements-dev.txt
  $env:PYTHONPATH="backend"
  python -m pytest backend/tests
  # Chạy server FastAPI tham chiếu (tùy chọn):
  cd backend; uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
  ```

## 6. Weekly Git Commit Cadence
- At the start of a work session, check `git status` and the date of the latest commit.
- If a week or more has passed since the latest commit, or this week's work is ready to save, remind the user that a commit is due.
- Before preparing a commit, review the diff and include only changes related to the current task. Leave unrelated or pre-existing changes untouched.
- Suggest a concise commit message that describes the completed work.
- Never commit or push automatically. Ask the user for explicit approval before either action, and push only to the confirmed branch and remote.
- Do not prepare a commit containing secrets, unfinished work, or changes that have not been validated when validation is applicable.

## 7. Agent Skills System & Orchestration (Theo Chuẩn Antigravity Skills)
Hệ thống tích hợp 66 Agent Skills chuẩn hóa đặt tại `.agents/skills/` theo đặc tả mở của Google Antigravity (https://antigravity.google/docs/skills).
Chi tiết hướng dẫn điều phối và nguyên tắc vận hành: xem tại `.agents/AGENTS.md` và danh mục tại `.agents/skills/INSTALLED_SKILLS.md`.
- **TalentScout ATS Core:** `talentscout-resume-parsing`, `talentscout-skill-taxonomy`, `talentscout-candidate-matching`, `talentscout-llm-screening`, `talentscout-ats-workflows`.
- **Bóc tách CV & Tài liệu:** `pdf`, `docx`, `xlsx`, `resume-tailoring`.
- **Backend, Database & Testing:** `fastapi-pro`, `postgres-best-practices`, `docker-compose`, `pytest-skill`.
- **Frontend ATS Studio:** `frontend-design`, `react-best-practices`, `nextjs-best-practices`.
- **An toàn, Bảo mật & Audit:** `ai-agent-security`, `awesome-code-review`, `awesome-security-audit`, `awesome-privacy-audit`, `awesome-logging-standards`.
- **Đạo đức AI & Cân chỉnh lý luận (AI Alignment):** `bias-detection-design`, `consent-and-agency`, `escalation-design`, `guardrail-design`, `harm-anticipation`, `transparency-patterns`, `trust-calibration`, `value-specification`.
- **Điều phối Đa Agent (Agent Orchestration):** `agent-role-design`, `failure-recovery`, `handoff-protocols`, `human-in-the-loop`, `observability-design`, `state-management`, `task-decomposition`.
- **Kiến trúc Prompt (Prompt Architecture):** `chain-of-thought-design`, `constraint-specification`, `context-engineering`, `few-shot-patterns`, `prompt-versioning`, `system-prompt-structure`, `template-design`.
- **Tương tác & Định hình hành vi (UX & Persona):** `context-window-design`, `conversation-patterns`, `feedback-loops`, `frustration-detection`, `generative-ui`, `mixed-initiative-flow`, `multimodal-orchestration`, `progressive-disclosure`, `behavioral-consistency`, `cultural-adaptation`, `domain-voice`, `emotional-design`, `error-personality`, `persona-architecture`, `tone-calibration`.
- **Đánh giá & Đo lường chất lượng (Evaluation):** `llm-evaluation`, `comparative-evaluation`, `failure-taxonomy`, `heuristic-evaluation-ai`, `longitudinal-measurement`, `output-quality-rubrics`, `task-success-metrics`, `user-satisfaction-signals`.
