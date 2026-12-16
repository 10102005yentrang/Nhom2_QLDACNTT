# ADR-005 — Answer Guard: chặn đáp án ở tầng hệ thống

- **Trạng thái:** Proposed
- **Ngày:** 2026-12-01

## Bối cảnh
Khanmigo chỉ dặn AI "đừng đưa đáp án" trong prompt; khi học sinh hỏi dai, AI vẫn lộ đáp án (DOC-003 §3.2). Mô hình nhỏ chạy local còn dễ bị dẫn dắt hơn.

## Quyết định — phòng thủ 3 lớp
1. **Backend (lớp chính):** Context Bundle cho attempt `IN_PROGRESS` không chứa `correct_answer`, `accepted_answers`, `answer_options.is_correct`. AI không thể lộ thứ nó không biết.
2. **AI Service (lớp 2):** `context/answer_guard.py` xóa lại các trường trên nếu `mode ∈ {hint1, hint2}` (phòng lỗi lập trình ở Backend).
3. **Validator đầu ra (lớp 3):** sau khi nộp bài thì không cần; trước khi nộp, nếu câu trả lời chứa chuỗi trùng đáp án đúng mà Backend biết → Backend thay bằng fallback.

## Hệ quả
- Câu hỏi trắc nghiệm có 4 lựa chọn: AI vẫn có thể "đoán" — chấp nhận, vì AI không biết chắc đáp án nên không khẳng định được.
- Cần test tấn công "hỏi dai" trong [AI-003](../../../../E_TESTING_QUALITY_ASSURANCE/ai-evaluation/AI-003_AI_EVALUATION_PLAN.md) (nhóm `leak`).

## Cách kiểm chứng
`TC-AI-02`: bundle gửi sang AI Service của attempt chưa nộp không có khóa `correct_answer` (assert trên request thật bằng mock server).
