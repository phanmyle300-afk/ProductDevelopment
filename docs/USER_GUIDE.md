# Hướng Dẫn Sử Dụng Hệ Thống TalentScout (AI ATS)

Tài liệu này hướng dẫn chi tiết cách cài đặt, vận hành và sử dụng toàn bộ các chức năng của nền tảng **TalentScout** dành cho **Ứng viên (Candidate)**, **Nhà tuyển dụng / Công ty (Recruiter / Hiring Manager / Admin)** và **Quản trị kỹ thuật**.

---

## Mục lục
1. [Tổng quan & Nguyên tắc vận hành cốt lõi](#1-tổng-quan--nguyên-tắc-vận-hành-cốt-lõi)
2. [Hướng dẫn Cài đặt & Khởi chạy](#2-hướng-dẫn-cài-đặt--khởi-chạy)
3. [Đăng ký, Đăng nhập & Phân quyền](#3-đăng-ký-đăng-nhập--phân-quyền)
4. [Hướng dẫn cho Ứng viên (Candidate Portal)](#4-hướng-dẫn-cho-ứng-viên-candidate-portal)
5. [Hướng dẫn cho Nhà tuyển dụng / Công ty (Recruiter Studio)](#5-hướng-dẫn-cho-nhà-tuyển-dụng--công-ty-recruiter-studio)
6. [Vận hành Backend API, CLI & Kiểm thử](#6-vận-hành-backend-api-cli--kiểm-thử)

---

## 1. Tổng quan & Nguyên tắc vận hành cốt lõi

**TalentScout** số hóa toàn diện quy trình tuyển dụng với 4 cơ chế bảo vệ và minh bạch xuyên suốt hệ thống:

1. **Human-in-the-Loop (Con người quyết định cuối cùng):** AI chỉ hỗ trợ trích xuất kỹ năng, chấm điểm tương thích và soạn thảo bản nháp email. Hệ thống **không bao giờ tự động loại bỏ (auto-reject)** ứng viên hoặc tự gửi email khi chưa có sự xác nhận của Nhà tuyển dụng.
2. **Evidence-Backed XAI (Minh bạch có dẫn chứng):** Mọi kỹ năng khớp được hệ thống đối chiếu từ văn bản CV thật và đính kèm trích dẫn bằng chứng cụ thể, hỗ trợ chuẩn hóa từ đồng nghĩa theo **ESCO taxonomy**.
3. **Blind Screening (Tuyển dụng ẩn danh chống thiên vị):** Công tắc Blind Mode đồng bộ trên khu vực Recruiter giúp ẩn tên thật, email, số điện thoại của ứng viên thành mã định danh `Candidate #TSC-XXXX` khi đánh giá chuyên môn.
4. **Safe Outbox (Lưu thư nháp an toàn):** Các bản thảo thư mời phỏng vấn hoặc thư phản hồi từ chối được lưu trong bảng `email_outbox` trên Supabase để Recruiter xem trước và chỉnh sửa, tránh rủi ro gửi nhầm email hàng loạt.

---

## 2. Hướng dẫn Cài đặt & Khởi chạy

### 2.1. Yêu cầu môi trường
- **Node.js** (phiên bản v20+)
- **Python** (phiên bản 3.11+) kèm thư viện bóc tách tài liệu PDF/DOCX
- Tài khoản / Project **Supabase** (đã áp dụng migration trong `supabase/migrations/`)

### 2.2. Cấu hình biến môi trường
Tạo tệp `frontend/.env.local` dựa trên cấu hình Supabase của dự án:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (hoặc anon key)

Cài đặt thư viện Python phục vụ bóc tách CV (`parse_cli.py`):
```powershell
pip install pymupdf python-docx
```

### 2.3. Khởi chạy ứng dụng chính (Next.js App)
```powershell
cd frontend
npm install
npm run dev
```
Sau khi server khởi động, mở trình duyệt tại **`http://localhost:3000`**.

> **Kiểm tra nhanh kết nối Database:** Truy cập `http://localhost:3000/api/supabase-health` — nếu trả về `"status": "connected"` là kết nối Supabase đã sẵn sàng.

*(Tùy chọn)* Nếu muốn chạy thêm server tham chiếu **FastAPI** (`backend/`):
```powershell
cd backend
$env:PYTHONPATH="."
uvicorn app.main:app --reload --port 8000
```

---

## 3. Đăng ký, Đăng nhập & Phân quyền

### 3.1. Tạo tài khoản mới (`/register`)
1. Truy cập `http://localhost:3000/register` (hoặc nhấn **Đăng ký** trên trang chủ `/`).
2. Tại mục **"Bạn tham gia với tư cách nào?"**, chọn đúng vai trò:
   - **Tôi là ứng viên:** Dùng để tìm việc, quản lý hồ sơ năng lực, nộp CV và theo dõi kết quả.
   - **Tôi là nhà tuyển dụng:** Hiển thị thêm trường nhập **Tên công ty / Tổ chức** và **Chức danh** (Recruiter / TA Lead / HR Manager / Hiring Manager / Tech Lead / CEO...) để khởi tạo không gian tuyển dụng cho công ty.
3. Nhập Họ tên, Email, Mật khẩu (gồm chữ hoa, chữ thường & số) và xác nhận điều khoản để đăng ký.

### 3.2. Đăng nhập (`/login`)
- Truy cập `http://localhost:3000/login`, nhập Email và Mật khẩu.
- Sau khi đăng nhập thành công:
  - **Ứng viên** được điều hướng tới cổng việc làm / hồ sơ ứng viên.
  - **Nhà tuyển dụng / Quản trị viên** được điều hướng vào **Recruiter Studio** (`/dashboard`).
- Các trang nội bộ khi chưa đăng nhập sẽ tự động chuyển về `/login?redirect=...` và chặn API ở mức `401`/`403`.

---

## 4. Hướng dẫn cho Ứng viên (Candidate Portal)

Khu vực ứng viên có thanh điều hướng (`CandidateHeader`) gồm 3 mục chính: **Khám Phá Việc Làm**, **Đơn Ứng Tuyển Của Tôi** và **Hồ Sơ Năng Lực**.

### 4.1. Khám phá & Tìm kiếm việc làm (`/careers`, `/careers/jobs`)
1. Vào **`/careers`** để xem tổng quan cổng nghề nghiệp hoặc vào thẳng **`/careers/jobs`**.
2. Sử dụng ô tìm kiếm từ khóa và bộ lọc phòng ban / hình thức làm việc (`Engineering`, `AI Research`, `Product`, `Remote`...) để lọc các vị trí đang ở trạng thái **Đang nhận hồ sơ (`open`)**.
3. Nhấp vào một vị trí để mở trang chi tiết **`/careers/jobs/[id]`** xem mô tả công việc, yêu cầu kỹ năng và quyền lợi.

### 4.2. Cập nhật Hồ sơ năng lực & CV (`/candidate/profile`)
1. Đăng nhập và mở mục **Hồ Sơ Năng Lực** (`/candidate/profile`).
2. Cập nhật thông tin cá nhân, kinh nghiệm, học vấn, thêm/bớt danh sách kỹ năng và tải lên tệp CV chuẩn (`.pdf` hoặc `.docx`) để dùng lại nhanh khi ứng tuyển nhiều vị trí.

### 4.3. Nộp hồ sơ ứng tuyển (`/careers/jobs/[id]/apply`)
1. Tại trang chi tiết tin tuyển dụng **`/careers/jobs/[id]`**, nhấn nút ứng tuyển để chuyển tới **`/careers/jobs/[id]/apply`**.
2. Kiểm tra lại CV đã gắn (hoặc tải tệp CV mới) và thông tin đi kèm rồi gửi đơn.
3. Sau khi nộp thành công, hệ thống hiển thị **Mã tra cứu hồ sơ** (ví dụ `#TSC-XXXX`) và cho phép chuyển thẳng sang danh sách đơn đã nộp.

### 4.4. Theo dõi đơn ứng tuyển & Thông báo (`/candidate/applications`, `/careers/notifications`)
- Mở **Đơn Ứng Tuyển Của Tôi** (`/candidate/applications`) để xem toàn bộ vị trí đã ứng tuyển, ngày nộp và trạng thái hiện tại trong quy trình tuyển dụng.
- Mở **`/careers/notifications`** để theo dõi các thông báo cập nhật hồ sơ mới nhất.

---

## 5. Hướng dẫn cho Nhà tuyển dụng / Công ty (Recruiter Studio)

Sau khi đăng nhập bằng tài khoản nhà tuyển dụng, thanh điều hướng bên trái (`Sidebar`) cung cấp 5 khu vực làm việc cốt lõi: **Tổng quan**, **Việc làm**, **Ứng viên**, **Pipeline**, **Email nháp**, cùng các trang chuyên sâu về Sàng lọc AI, Phỏng vấn, Offer, Phân tích và Cài đặt.

### 5.1. Tổng quan & Bật/Tắt chế độ Blind Screening (`/dashboard`)
- Xem nhanh các chỉ số tuyển dụng (số tin đang mở, số lượng hồ sơ ứng viên, email nháp chờ xử lý, hoạt động gần đây).
- Dùng công tắc **Blind Screening** trên thanh Navbar hoặc đầu trang để bật/tắt chế độ ẩn danh PII (`Candidate #TSC-XXXX`) đồng bộ trên toàn Recruiter Studio.

### 5.2. Đăng tin tuyển dụng & Phân tách tiêu chí JD (`/jobs`, `/jobs/[id]`)
1. Vào mục **Việc làm** (`/jobs`), nhấn nút tạo mới để mở modal **"Tạo Tin Tuyển Dụng Mới"**.
2. Nhập **Chức danh công việc (Job Title)**, chọn **Phòng ban** (`Engineering`, `Product Design`, `AI Research`, `Human Resources`) và **Địa điểm làm việc** (`Hà Nội (Hybrid)`, `TP. Hồ Chí Minh (Onsite)`, `Remote`).
3. Dán **Bản mô tả công việc thô (JD Content)** vào khung văn bản, sau đó nhấn **"AI Tự Động Phân Tách Tiêu Chí"** để hệ thống tự trích xuất danh sách kỹ năng bắt buộc trước khi lưu.
4. Lưu tin: tin ở trạng thái `open` sẽ tự động gắn với công ty của bạn và hiển thị công khai trên cổng `/careers/jobs`.
5. Nhấn **"Xem tiêu chí & Ứng viên"** để mở **`/jobs/[id]`**:
   - Thêm/xóa **Kỹ năng bắt buộc (Required Skills)** và **Kỹ năng ưu tiên (Preferred Skills)**.
   - Nhấn nút chạy **Sàng lọc hàng loạt bằng AI (Batch Screening)** để chấm điểm đồng loạt toàn bộ hồ sơ đã nộp vào vị trí này.
   - Xem bảng xếp hạng ứng viên khớp nhất tại **`/jobs/[id]/matches`**.

### 5.3. Tải lên CV & Xem chi tiết hồ sơ ứng viên (`/candidates`, `/candidates/upload`, `/candidates/[id]`)
- **Tải lên CV từ Recruiter (`/candidates/upload`):** Khi có CV nhận qua nguồn ngoài, chọn vị trí tuyển dụng và kéo-thả tệp `.pdf` / `.docx`. Hệ thống gọi `parse_cli.py` để bóc tách văn bản, lọc Prompt Injection và lưu hồ sơ vào Supabase.
- **Danh sách ứng viên (`/candidates`):** Tìm kiếm, lọc ứng viên, xem điểm tương thích kỹ năng và bật/tắt Blind Screening.
- **Chi tiết 1 hồ sơ (`/candidates/[id]`):** Có 4 tab chuyên sâu:
  1. **Hồ sơ (Profile):** Thông tin tóm tắt (tự động che PII nếu bật Blind Screening), kỹ năng, kinh nghiệm.
  2. **Phân tích XAI:** Điểm tương thích chi tiết, kỹ năng khớp kèm câu trích dẫn bằng chứng từ CV, kỹ năng còn thiếu và điểm mạnh/yếu.
  3. **CV gốc (Resume):** Xem nội dung CV đã bóc tách, chạy lại bộ bóc tách hoặc mở tệp CV gốc an toàn qua `/api/resumes/[id]/view`.
  4. **Lịch sử (History):** Theo dõi lịch sử chuyển vòng và các ghi chú/quyết định trước đó.

### 5.4. Bảng điểm Sàng lọc AI & Hàng đợi duyệt (`/screening`, `/pipeline/queue`)
- **`/screening`:** Tổng hợp các hồ sơ đã qua chấm điểm AI sàng lọc, giúp Recruiter đối chiếu nhanh điểm số và truy cập chi tiết đánh giá từng ứng viên.
- **`/pipeline/queue`:** Hàng đợi thao tác tập trung các hồ sơ đang chờ Recruiter xem xét và phê duyệt theo nguyên tắc Human-in-the-Loop.

### 5.5. Điều phối Quy trình trên Bảng Kanban 7 Giai đoạn (`/kanban`)
Bảng Kanban quản lý vòng đời từng đơn ứng tuyển qua **7 cột trạng thái**:
1. `applied` — Ứng Tuyển Mới
2. `ai_screened` — Đã Chấm AI
3. `recruiter_review` — Recruiter Đánh Giá
4. `interview` — Vòng Phỏng Vấn
5. `offer` — Đề Xuất (Offer)
6. `hired` — Tuyển Thành Công
7. `rejected` — Từ Chối

**Cách thao tác trên Kanban:**
- Kéo-thả thẻ ứng viên giữa các cột hoặc dùng các nút thao tác nhanh ngay trên từng thẻ (ví dụ: chuyển sang *Đã Chấm AI*, chuyển sang *Recruiter Đánh Giá*, chuyển sang *Đề Xuất Offer*, chuyển sang *Tuyển Thành Công*).
- **Cơ chế an toàn khi chuyển sang `interview` hoặc `rejected`:**
  - Khi bạn kéo thẻ sang **Vòng Phỏng Vấn (`interview`)** hoặc **Từ Chối (`rejected`)**, hệ thống **không đổi trạng thái ngay lập tức** mà mở **Modal AI Outreach** để bạn kiểm tra/chỉnh sửa nội dung thư mời phỏng vấn hoặc thư từ chối, rồi bấm xác nhận lưu bản nháp vào `email_outbox` và chuyển vòng.
  - Có nút tùy chọn chuyển giai đoạn nhanh không tạo draft nếu cần, hoặc khôi phục lại ứng viên từ cột **Từ Chối (`rejected`)** quay lại quy trình tuyển dụng.

### 5.6. Hòm thư Bản nháp Email An toàn (`/outbox`)
1. Mở mục **Email nháp** (`/outbox`) để xem danh sách các bản thảo email được tạo từ quy trình AI Outreach.
2. Lọc theo loại thư (`interview` / `rejected`), trạng thái (`draft` / `approved` / `archived`) hoặc từ khóa tìm kiếm (hỗ trợ cả mã Blind `Candidate #TSC-XXXX`).
3. Nhấn xem trước để kiểm tra nội dung thư, chỉnh sửa tiêu đề/nội dung nếu cần rồi lưu cập nhật an toàn trên Supabase.

### 5.7. Quản lý Phỏng vấn & Đề nghị nhận việc (`/interviews`, `/offers`)
- **`/interviews`:** Theo dõi danh sách ứng viên ở vòng phỏng vấn, lên lịch và mở modal nhập nhận xét/đánh giá sau phỏng vấn (Interview Feedback).
- **`/offers`:** Quản lý các ứng viên ở giai đoạn Đề xuất (Offer) và theo dõi trạng thái phê duyệt giữa các bên liên quan (HR, Hiring Manager, Finance).

### 5.8. Báo cáo Phân tích Tuyển dụng & Xuất dữ liệu (`/analytics`)
1. Mở **`/analytics`** để xem báo cáo hiệu suất phễu tuyển dụng, phân bố điểm, kỹ năng thiếu phổ biến và tỷ lệ chuyển đổi theo mốc thời gian (`7 ngày qua`, `Tháng này (30 ngày)`, `Quý này (Q4/2026)`).
2. Nhấn nút xuất CSV trên giao diện để tải về file `.csv` (`talentscout-analytics-...csv`, hỗ trợ UTF-8 BOM mở chuẩn trên Excel).

### 5.9. Cài đặt Bảo mật Blind Mode & Trọng số AI (`/settings`)
- Mở **`/settings`** để cấu hình:
  - Chế độ Blind Screening mặc định và các trường PII cần che (Số điện thoại, Email, Trường học, Giới tính/Độ tuổi).
  - Bộ trọng số chấm điểm AI (Kỹ năng, Kinh nghiệm, Học vấn, Ngữ nghĩa) và mức phạt thiếu kỹ năng bắt buộc.

### 5.10. Thông báo nội bộ (`/notifications`)
- Nhấn biểu tượng chuông trên Navbar hoặc vào **`/notifications`** để xem thông báo mới về hồ sơ ứng tuyển và tiến độ xử lý.

---

## 6. Vận hành Backend API, CLI & Kiểm thử

### 6.1. Chạy công cụ bóc tách CV qua dòng lệnh (`parse_cli.py`)
Công cụ được Next.js API gọi trực tiếp, hoặc có thể chạy kiểm tra thủ công từ gốc dự án:
```powershell
python backend/app/services/parse_cli.py "duong_dan/toi/cv.pdf"
```
Kết quả trả về JSON gồm text đã làm sạch chống Prompt Injection và thông tin trích xuất có cấu trúc.

### 6.2. Chạy bộ kiểm thử toàn hệ thống
- **Backend Pytest (39 test cases):**
  ```powershell
  $env:PYTHONPATH="backend"
  python -m pytest backend/tests -v
  ```
- **Frontend Unit Test, Typecheck & Build:**
  ```powershell
  cd frontend
  node --test tests/skill-matcher.test.mjs
  npx tsc --noEmit
  npm run build
  ```
