# ADR-007 — Tách biệt AI Tutor và AI Development Assistant

- **Trạng thái:** Proposed
- **Ngày:** 2026-12-01

## Bối cảnh
Đồ án có hai hệ AI với người dùng, dữ liệu và rủi ro khác nhau hoàn toàn:

| | AI Tutor | AI Development Assistant |
|---|---|---|
| Người dùng | Học sinh 11–12 tuổi | 3 thành viên nhóm |
| Dữ liệu | Học liệu đã duyệt, câu trả lời HS (ẩn danh) | Mã nguồn repo |
| Rủi ro chính | Lộ đáp án, nội dung không phù hợp, lộ dữ liệu HS | Xóa/sửa file, lộ secret, chạy lệnh nguy hiểm |
| Vị trí | `C_APPLICATION_SOURCE/ai-service` | `B_AI_ASSISTANT` |

## Quyết định
- Hai codebase, hai cấu hình, hai prompt hệ thống, hai log. Chỉ **dùng chung** thư viện Provider Adapter (copy nhỏ, không import chéo runtime).
- AI Dev Assistant không có quyền đọc database, `.env`, hay dữ liệu học sinh.
- AI Tutor không có công cụ đọc file hay chạy lệnh.

## Hệ quả
Trùng lặp một ít code provider (~100 dòng) — chấp nhận để đổi lấy cô lập rủi ro.

## Cách kiểm chứng
`policy.yaml` của Dev Assistant chặn `**/.env*`, `D_EDUCATIONAL_CONTENT/**/students*`; test `TC-DEV-01..04`.
