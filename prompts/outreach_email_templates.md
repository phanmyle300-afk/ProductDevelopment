# Prompt & Template Specification — Thư Phản Hồi Ứng Viên (Safe Email Outbox)

## Metadata
- **ID:** `ts-outreach-email-v2.0`
- **Chính sách vận hành:** Mọi bản thảo được lưu vào bảng `public.email_outbox` (trạng thái `draft`) và bản xem trước cục bộ; **không tự động gửi email thật** qua SMTP khi chưa có kiểm duyệt.
- **Đối chiếu thực thi hiện tại:** Sinh mẫu xác định tại `frontend/src/app/api/outreach/draft/route.ts` và cập nhật bảo toàn nội dung tự chỉnh tại `frontend/src/app/(dashboard)/kanban/page.tsx` (`buildInterviewEmailBody`, `buildDefaultTemplate`).

## 1. Thư Mời Phỏng Vấn (`stage = "interview"`)
- **Ràng buộc:**
  - Chèn tên/mã ẩn danh (`Candidate #TSC-XXXX` khi bật Blind Mode).
  - Nêu tối đa 2 điểm mạnh kỹ năng đã được xác nhận từ `match_results`.
  - Đồng bộ chính xác các dòng thông tin lịch hẹn (`- Thời gian:`, `- Hình thức:`, `- Liên kết trực tuyến:` hoặc `- Địa điểm:`, `- Người phỏng vấn:`) mà không ghi đè lời chào hay ghi chú riêng do Recruiter đã tự sửa.

## 2. Thư Từ Chối Mang Tính Xây Dựng (`stage = "rejected"`)
- **Ràng buộc:**
  - Tôn trọng, cảm ơn ứng viên và ghi nhận tiềm năng.
  - Chỉ ra tối đa 3 kỹ năng còn thiếu (`missing_skills`) từ bằng chứng đối chiếu JD (nếu có) để ứng viên định hướng trau dồi.
  - Tuyệt đối không bình luận tiêu cực về nhân khẩu học, tuổi tác hay bằng cấp.
