# Architecture Decision Records (ADR)

ADR ghi lại **một** quyết định kiến trúc quan trọng: bối cảnh, các phương án, lựa chọn và hệ quả. Khi bảo vệ đồ án, hội đồng hỏi "vì sao chọn X?" — câu trả lời nằm ở đây.

## Quy tắc
- Mỗi quyết định một file `ADR-NNN_ten-ngan.md`, dùng [TEMPLATE.md](TEMPLATE.md).
- Không xóa ADR cũ. Nếu đổi ý: tạo ADR mới, đặt ADR cũ thành `Superseded by ADR-xxx`.
- Trạng thái: `Proposed` → `Accepted` (cả nhóm duyệt qua PR) → `Superseded` / `Deprecated`.

## Danh sách

| ID | Quyết định | Trạng thái |
|---|---|---|
| [ADR-001](ADR-001_modular-monolith.md) | Modular Monolith cho ứng dụng chính, AI Service tách riêng | Proposed |
| [ADR-002](ADR-002_curriculum-versioning.md) | Phiên bản học liệu bất biến sau khi Publish, có `stable_key` | Proposed |
| [ADR-003](ADR-003_server-side-scoring.md) | Backend là nơi duy nhất chấm điểm | Proposed |
| [ADR-004](ADR-004_local-llm-provider-adapter.md) | LLM local (Ollama) qua Provider Adapter | Proposed |
| [ADR-005](ADR-005_answer-guard.md) | Answer Guard: chặn đáp án ở tầng hệ thống | Proposed |
| [ADR-006](ADR-006_leitner-before-hlr.md) | Leitner 5 hộp trong MVP, HLR khi có dữ liệu | Proposed |
| [ADR-007](ADR-007_separate-ai-systems.md) | Tách AI Tutor và AI Development Assistant | Proposed |
| [ADR-008](ADR-008_frontend-react-vite-blue-theme.md) | Frontend React + Vite + Tailwind, giao diện xanh nước biển – trắng | Proposed |
