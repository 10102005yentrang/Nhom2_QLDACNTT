# ARC-001 — System Context (C4 mức 1)

| Thuộc tính | Giá trị |
|---|---|
| Phiên bản | v0.2 — thêm tác nhân Parent/Guardian; chờ nhóm/GVHD duyệt · 2026-12-05 |
| Liên quan | [ARC-002 Container](ARC-002_CONTAINER.md), [DOC-002 SRS](../requirements/SRS.md) |

## 1. Sơ đồ ngữ cảnh

```mermaid
flowchart TB
    HS(["👦 Học sinh lớp 6<br/>Học bài, làm bài, hỏi AI Tutor"])
    GV(["👩‍🏫 Giáo viên<br/>Quản lý lớp, theo dõi điểm yếu"])
    PH(["👪 Phụ huynh / Người giám hộ<br/>Xem tiến độ tổng hợp của HS đã xác minh"])
    AD(["🛠️ Quản trị viên<br/>Quản lý người dùng, sách, phiên bản học liệu"])
    DEV(["👨‍💻 Nhóm phát triển (3 SV)"])

    LF["<b>LinguaFlow</b><br/>Nền tảng web học tiếng Anh lớp 6<br/>theo Global Success"]
    DA["<b>LinguaFlow AI Dev Assistant</b><br/>Trợ lý đọc mã, phân tích lỗi, đề xuất test<br/>(B_AI_ASSISTANT)"]

    OL[["Ollama (local)<br/>Mô hình ngôn ngữ chạy trên laptop"]]
    SGK[["SGK Global Success 6<br/>(nguồn tham chiếu, không sao chép toàn bộ)"]]
    GH[["GitHub<br/>Mã nguồn, PR, CI"]]

    HS -->|HTTPS, trình duyệt| LF
    GV -->|HTTPS| LF
    PH -->|HTTPS, chỉ đọc dữ liệu HS đã liên kết| LF
    AD -->|HTTPS| LF
    LF -->|HTTP nội bộ, prompt không chứa PII| OL
    AD -.->|nhập học liệu do nhóm biên soạn,<br/>tham chiếu theo Unit| SGK
    DEV -->|CLI, duyệt từng thay đổi| DA
    DA -->|đọc repo trong workspace cho phép| GH
    DA -->|prompt về mã nguồn| OL
```

## 2. Tác nhân và ranh giới

| Tác nhân / hệ thống | Vai trò | Dữ liệu trao đổi | Ghi chú bảo mật |
|---|---|---|---|
| Học sinh | Người học chính, 11–12 tuổi | Bài làm, câu hỏi cho AI | Chỉ xem dữ liệu của mình; không có bảng xếp hạng công khai |
| Giáo viên | Theo dõi lớp được phân công | Kết quả tổng hợp, heatmap điểm kiến thức | Chỉ lớp trong `teacher_assignments` |
| Phụ huynh/người giám hộ | Đồng hành học tập | Tiến độ tổng hợp và bài học hoàn thành của HS đã xác minh | Liên kết do Admin/GV được phân công xác minh; không xem bài làm chi tiết hoặc HS khác |
| Quản trị viên | Vận hành nội dung | Sách, phiên bản, Unit, Lesson, bài tập | Mọi thay đổi nội dung ghi `audit_logs` |
| Ollama | Sinh văn bản giải thích | Prompt + ngữ cảnh bài học | Không gửi tên/email; dùng ID giả danh |
| AI Dev Assistant | Hỗ trợ nhóm phát triển | Mã nguồn | **Tách biệt hoàn toàn** với dữ liệu học sinh ([ADR-007](adr/ADR-007_separate-ai-systems.md)) |

## 3. Điều hệ thống **không** phụ thuộc

- Không phụ thuộc API AI trả phí. Khi Ollama tắt, LinguaFlow vẫn học, làm bài, chấm điểm, xem tiến độ bình thường; AI Tutor trả về giải thích tĩnh đã duyệt.
- Không phụ thuộc Internet khi demo (trừ khi triển khai lên máy chủ).
