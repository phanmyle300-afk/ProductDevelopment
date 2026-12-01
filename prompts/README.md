# Bộ Mẫu Prompt Chuẩn Hóa — TalentScout AI ATS

Thư mục `prompts/` lưu trữ các mẫu câu lệnh (Prompt Templates) và quy chuẩn thiết kế Prompt cho 3 tác vụ cốt lõi của hệ thống TalentScout, tuân thủ kỹ thuật trong **Chương 2 (Prompt Engineering)**:
- **Sandboxing Untrusted Input:** Mọi nội dung từ CV và JD phải đặt trong thẻ phân tách rõ ràng (`<cv_content>...</cv_content>`) để chống **Indirect Prompt Injection**.
- **Zero-Hallucination & Evidence-Backed:** Bắt buộc trích dẫn câu chữ gốc (`evidence`), không suy diễn; trường thiếu thông tin trả `null`.
- **Structured Outputs:** Ép kiểu đầu ra theo JSON Schema khớp hợp đồng dữ liệu.
- **Human-in-the-Loop:** Tuyệt đối cấm LLM tự ra quyết định từ chối ứng viên hoặc tự gửi email ra ngoài.

## Danh Mục Templates
1. [ner_resume_extraction.md](ner_resume_extraction.md) — Trích xuất thực thể CV có bằng chứng & lọc Prompt Injection.
2. [xai_screening_synthesis.md](xai_screening_synthesis.md) — Tổng hợp báo cáo giải thích minh bạch (XAI) & câu hỏi phỏng vấn.
3. [outreach_email_templates.md](outreach_email_templates.md) — Mẫu thư mời phỏng vấn & thư từ chối mang tính xây dựng (lưu Safe Outbox).
