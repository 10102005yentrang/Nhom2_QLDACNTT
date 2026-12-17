# MAN104 – BT01, BT02 (Nhóm 02, EngKid6) · v2 · 10/12/2026

Khung theo template của giảng viên (thư mục Drive của học phần): `Template_BT01_KhoiTaoDuAn.docx`, `Baseline_README.md`, `WBS_README.md`, file mẫu `1211060327_BT02_WBS.csv`.

| File | So với template | Thay đổi ở v2 |
|---|---|---|
| `Nhom02_BT01_ProjectIntroduction_English6.docx` | Đủ mục 3.1–3.6 và Phụ lục bảng giả định | Không đổi nội dung (bản nhóm) |
| `Nhom02_BT02_ScopeBaseline_English6.docx` | SOW, Charter rút gọn, WBS, WBS Dictionary 10 gói, quy tắc 100% | Không đổi nội dung (bản nhóm) |
| `Nhom02_BT02_WBS_English6_v2.csv` | **Đúng 14 cột** của file mẫu | Đổi cột, giữ toàn bộ số liệu (xem dưới) |

## WBS v1 → v2
- Cột template: `WBSCode, ParentCode, Level, Type, DeliverableOrWorkPackage, Description, OwnerRole, AcceptanceCriteria, ScheduleID, EffortPersonDays, DurationDays, Predecessors, InScope, Notes`.
- `Type`: Summary cấp 2–3 → `ControlAccount`; LOE → `WorkPackage` và ghi "LOE" ở Notes; Milestone giữ nguyên.
- LOE (1.1.1–1.1.5): để trống `ScheduleID`, `DurationDays`, `Predecessors` theo WBS_README; giá trị cũ ghi ở Notes.
- `Predecessors` ghi theo mã WBS (giữ SS/FF/FS ± ngày).
- Cột v1 không có chỗ trong template (Sprint, ngày bắt đầu–kết thúc, người làm, giờ TV1/2/3, chi phí, slack, găng) chuyển vào `Description`/`Notes`, không bỏ số liệu nào.
- **Sửa lỗi:** mốc M2 bị Excel đổi mã `1.10` thành `1.1` (trùng "Quản lý dự án"); các gói tiền nhiệm trỏ tới M2 cũng được sửa theo.
- Kiểm tra: 91 dòng như v1; mọi `ParentCode` tồn tại; tổng effort nút lá = 180 người-ngày = gốc, khớp từng ControlAccount.

## Còn mở (nhóm quyết định)
- Cấp 2 vẫn là 8 nhóm của nhóm, chưa theo 6 nhóm gợi ý trong WBS_README (giữ dữ liệu đã nộp).
- Trang bìa BT01/BT02: TV1 và TV2 cùng MSSV `2380610584` – cần TV2 xác nhận MSSV đúng.
