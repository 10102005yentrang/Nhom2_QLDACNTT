# A_PROJECT_MANAGEMENT_DOCUMENTATION — Hồ sơ quản lý dự án

Thư mục theo khung bài tập của GVHD (học phần MAN104 – Quản lý dự án CNTT): **Bài 1 Khởi tạo → Bài 2 Phạm vi/WBS → các bài tiếp theo (lịch, chi phí, rủi ro…)**. Mỗi bài tạo ra một Baseline có phiên bản, và phần mềm được nâng cấp theo đúng các bậc phiên bản đó.

| Thư mục | Nội dung | Tương ứng bài của GVHD |
|---|---|---|
| [01_initiation/](07_Tai_lieu_ky_thuat/project/DOC-001_BT01_KHOI_TAO_DU_AN.md) | DOC-001 — Khởi tạo dự án (3.1–3.6 + phụ lục giả định) | Bài 1 — Template_BT01 |
| [02_scope-baseline/](07_Tai_lieu_ky_thuat/project/DOC-005_BT02_SCOPE_BASELINE.md) | DOC-005 — SOW, Charter rút gọn, WBS, WBS Dictionary, quy tắc 100% + [WBS.csv](07_Tai_lieu_ky_thuat/project/WBS.csv) | Bài 2 — Scope Baseline |
| [03_versioning/](07_Tai_lieu_ky_thuat/project/VER-001_VERSION_ARCHITECTURE.md) | VER-001 — Kiến trúc phiên bản, lộ trình v0.1 → v3.0, quy tắc nâng cấp | Nối Bài 1–2 với các bài sau |
| [04_change-control/](07_Tai_lieu_ky_thuat/project/templates/CR_TEMPLATE.md) | Phiếu CR, Change Log | Kiểm soát thay đổi (WBS 1.1.3) |
| [05_meetings-reports/](07_Tai_lieu_ky_thuat/project/templates/WEEKLY_STATUS_TEMPLATE.md) | Biên bản họp, báo cáo tuần | Giám sát (WBS 1.1.2, 1.1.4) |
| [06_submissions/](07_Tai_lieu_ky_thuat/archive/nop_buoi2_2026-12-02/README.md) | Bản nộp Word/CSV đặt tên theo MSSV (BT01, BT02, WBS.csv) | File nộp cho GVHD |

## Quy ước phiên bản tài liệu
- `v0.x` — nháp nội bộ; `v1.0` — **Baseline** đã được GVHD phê duyệt; `v1.1+` — thay đổi qua CR.
- Bản nộp Word (.docx) xuất từ file Markdown tương ứng, đặt tên `<MSSV>_BT0N_<TenBai>.docx` theo mẫu của GVHD.

## Bài tiếp theo (dự kiến)
Khi có hướng dẫn Bài 3 (lịch), nhóm tạo `06_schedule-baseline/` từ chính [WBS.csv](07_Tai_lieu_ky_thuat/project/WBS.csv): ScheduleID, Predecessors, DurationDays đã sẵn sàng cho CPM/Gantt.
