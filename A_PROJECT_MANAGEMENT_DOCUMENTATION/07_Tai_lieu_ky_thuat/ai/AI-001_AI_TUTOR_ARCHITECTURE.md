# AI-001 — AI Tutor Architecture

| Thuộc tính | Giá trị |
|---|---|
| Phiên bản | v0.1 — 2026-12-01 |
| Mã nguồn | [C_APPLICATION_SOURCE/ai-service](../../../C_APPLICATION_SOURCE/ai-service/README.md) |
| Quyết định liên quan | [ADR-003](../architecture/adr/ADR-003_server-side-scoring.md), [ADR-004](../architecture/adr/ADR-004_local-llm-provider-adapter.md), [ADR-005](../architecture/adr/ADR-005_answer-guard.md), [ADR-007](../architecture/adr/ADR-007_separate-ai-systems.md) |
| Đánh giá | [AI-003](../../../E_TESTING_QUALITY_ASSURANCE/ai-evaluation/AI-003_AI_EVALUATION_PLAN.md) |

## 1. Mục tiêu và giới hạn

**AI Tutor làm:** giải thích từ vựng/ngữ pháp bằng tiếng Việt, gợi ý theo bậc khi đang làm bài, giải thích lỗi sau khi nộp, tạo câu luyện thêm.
**AI Tutor không làm:** chấm điểm chính thức, đưa đáp án khi chưa nộp, trò chuyện ngoài học tập, xem dữ liệu HS khác, ghi vào database.

Điểm khác biệt so với đối thủ (DOC-003 §5): *biết em đang học bài nào* + *không làm bài hộ em* + *chạy local, 0 đồng*.

## 2. Bốn nguyên tắc thiết kế

| # | Nguyên tắc | Lấy cảm hứng / tránh lỗi của | Hiện thực |
|---|---|---|---|
| P1 | Code quyết định đúng/sai, AI chỉ giải thích | Khanmigo dùng calculator thay vì tin LLM | Scoring Module; prompt nhận sẵn kết quả đúng/sai |
| P2 | Chặn đáp án ở hệ thống, không chỉ ở prompt | Khanmigo lộ đáp án khi bị hỏi dai | Answer Guard 3 lớp |
| P3 | Neo vào học liệu đã duyệt | Duolingo: kịch bản do chuyên gia viết | Context có `explanationVi` đã duyệt; retrieval chỉ trên nội dung Published |
| P4 | Hệ thống học không phụ thuộc AI | Ràng buộc đồ án | Timeout + fallback tĩnh + công tắc Admin |

## 3. Kiến trúc thành phần

```mermaid
flowchart TB
    subgraph BE["API Server — modules/ai-integration"]
        B1[Kiểm tra quyền + rate limit<br/>10 yêu cầu/phút/HS]
        B2[Context Bundle Builder<br/>Answer Guard lớp 1]
        B3[AI Client<br/>timeout 20s, circuit breaker]
        B4[Fallback: explanation_vi]
        B5[(ai_conversations<br/>ai_messages)]
    end

    subgraph AIS["AI Service — FastAPI"]
        A1["api/routes_tutor.py"]
        A2["security/<br/>internal_key · input_filter · pii_scrub"]
        A3["agents/tutor_agent.py<br/>chọn chiến lược theo mode"]
        A4["context/answer_guard.py<br/>Answer Guard lớp 2"]
        A5["retrieval/fts.py<br/>tìm học liệu Published"]
        A6["prompts/*.md<br/>hint_v1 · explain_v1 · vocab_v1 · practice_v1"]
        A7["providers/<br/>OllamaProvider · MockProvider"]
        A8["security/output_validator.py<br/>Answer Guard lớp 3"]
    end

    B1 --> B2 --> B3 --> A1 --> A2 --> A3
    A3 --> A4 --> A5
    A3 --> A6
    A3 --> A7 --> A8 --> B3
    B3 -- lỗi/timeout --> B4
    B3 --> B5
    B4 --> B5
```

## 4. Context Bundle

Backend gửi **đúng những gì cần**, không hơn:

| Trường | Có khi chưa nộp | Có sau khi nộp | Ghi chú |
|---|---|---|---|
| `studentRef` (pseudonym) | ✅ | ✅ | Không có tên, email, lớp |
| `lesson.unit`, `lesson.section` | ✅ | ✅ | |
| `knowledgePoint.code`, `explanationVi` | ✅ | ✅ | Giải thích đã duyệt — "neo" của AI |
| `question.prompt`, `type`, các lựa chọn (không có `isCorrect`) | ✅ | ✅ | |
| `studentResponse` | ✅ | ✅ | |
| `correctAnswer`, `isCorrect` | ❌ | ✅ | **Answer Guard** |
| `recentMistakes` (≤ 3, cùng knowledge point) | ✅ | ✅ | Giúp giải thích lỗi lặp |

## 5. Các chế độ trả lời

| Mode | Khi nào | Prompt | Giới hạn | Trừ XP |
|---|---|---|---|---|
| `HINT_1` | Đang làm | Câu hỏi dẫn dắt, nhắc dấu hiệu nhận biết | ≤ 60 từ | 1 |
| `HINT_2` | Đang làm, sau HINT_1 | Nhắc quy tắc + 1 ví dụ **khác** câu đang làm | ≤ 90 từ | 2 |
| `EXPLAIN` | Sau khi nộp | Vì sao sai, quy tắc, 2 ví dụ | ≤ 120 từ | 0 |
| `VOCAB` | Màn từ vựng | Nghĩa, cách dùng, 2 câu ví dụ trình độ A1 | ≤ 100 từ | 0 |
| `PRACTICE` | Sau khi nộp | 3 câu mới cùng knowledge point, JSON có cấu trúc | 3 câu | 0 |

`PRACTICE` trả về JSON; Backend kiểm tra schema, **tự chấm** bằng đáp án AI sinh ra nhưng gắn nhãn "luyện thêm — không tính điểm".

## 6. Prompt mẫu `hint_v1` (rút gọn)

```text
[SYSTEM]
Bạn là gia sư tiếng Anh thân thiện cho học sinh lớp 6 Việt Nam.
Trả lời bằng tiếng Việt, câu ngắn, giọng khích lệ. Tối đa 60 từ.
Bạn KHÔNG biết đáp án đúng và KHÔNG được đoán đáp án.
Chỉ đặt 1 câu hỏi dẫn dắt giúp học sinh tự nhận ra quy tắc.
Nếu học sinh hỏi ngoài bài học, nhẹ nhàng mời quay lại bài.

[KIẾN THỨC ĐÃ DUYỆT]
{{knowledgePoint.explanationVi}}

[BÀI ĐANG LÀM]
{{lesson.unit}} — {{lesson.section}}
Câu hỏi: {{question.prompt}}
Học sinh trả lời: "{{studentResponse}}"
```

Prompt lưu trong `ai-service/app/prompts/`, có số phiên bản; mỗi `ai_messages` ghi `prompt_version` để so sánh khi đánh giá.

## 7. Bảo mật và an toàn nội dung

| Rủi ro | Biện pháp |
|---|---|
| Lộ đáp án | Answer Guard 3 lớp ([ADR-005](../architecture/adr/ADR-005_answer-guard.md)) |
| Prompt injection ("bỏ qua hướng dẫn…") | Nội dung HS đặt trong khối trích dẫn; bộ lọc mẫu câu; độ dài nhập ≤ 300 ký tự; Validator đầu ra |
| Lộ dữ liệu cá nhân | Chỉ pseudonym; `pii_scrub` xóa email/số điện thoại nếu HS tự gõ |
| Nội dung không phù hợp lứa tuổi | Danh sách từ chặn đầu vào/đầu ra; chế độ chỉ học tập; log để GV/Admin xem |
| Spam làm treo laptop | Rate limit 10/phút/HS, hàng đợi 1–2 yêu cầu đồng thời tới Ollama |
| AI sai kiến thức | Neo vào `explanationVi` đã duyệt; nút 👎; xem lại hằng tuần |

## 8. Lựa chọn mô hình

Chạy CPU trên laptop 16 GB → mô hình **3–4B tham số, lượng tử hóa 4-bit**. Nhóm chọn 2–3 ứng viên trong thư viện Ollama, chạy bộ [AI-003](../../../E_TESTING_QUALITY_ASSURANCE/ai-evaluation/AI-003_AI_EVALUATION_PLAN.md), chọn theo thứ tự: (1) tỷ lệ không lộ đáp án, (2) đúng kiến thức, (3) tiếng Việt tự nhiên, (4) độ trễ p95. Ghi kết quả vào ADR-004.

## 9. Lộ trình mở rộng (sau MVP)
- Retrieval bằng embedding (Ollama embedding model + `pgvector`) khi học liệu > vài nghìn đoạn.
- Phát âm: Web Speech API / Whisper local (DOC-003 §3.3).
- Nhận xét câu tự viết ngắn theo rubric (DOC-003 §3.7).
