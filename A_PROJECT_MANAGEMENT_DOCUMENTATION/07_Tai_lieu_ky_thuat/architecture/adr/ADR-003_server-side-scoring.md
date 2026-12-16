# ADR-003 — Backend là nơi duy nhất chấm điểm

- **Trạng thái:** Proposed
- **Ngày:** 2026-12-01

## Bối cảnh
Nếu Frontend gửi `isCorrect` hoặc `score`, học sinh có thể sửa request (DevTools) để được điểm tuyệt đối. Khanmigo phải xây công cụ tính toán xác định vì không tin LLM tính đúng ([ARC-000](../ARC-000_COMPETITOR_ARCHITECTURE_STUDY.md) §2).

## Quyết định
- Frontend chỉ gửi `response` (đáp án HS chọn/nhập).
- API **không trả** `is_correct`/`correct_answer` khi attempt còn `IN_PROGRESS`.
- Module `Scoring` chấm theo loại câu hỏi: `SINGLE_CHOICE`, `MULTI_CHOICE`, `FILL_BLANK` (so khớp sau chuẩn hóa: trim, lowercase, gộp khoảng trắng, danh sách đáp án chấp nhận), `MATCHING`, `ORDERING`.
- AI không bao giờ được ghi điểm. Câu tự luận ngắn: AI chỉ nhận xét theo rubric; điểm do GV nhập.

## Hệ quả
- Cần bộ unit test đầy đủ cho từng loại câu hỏi.
- Payload nộp bài bỏ qua mọi trường lạ (`zod.strict()`).

## Cách kiểm chứng
`TC-SCO-01..05`, đặc biệt `TC-SCO-03`: gửi `isCorrect:true` → bị từ chối 400.
