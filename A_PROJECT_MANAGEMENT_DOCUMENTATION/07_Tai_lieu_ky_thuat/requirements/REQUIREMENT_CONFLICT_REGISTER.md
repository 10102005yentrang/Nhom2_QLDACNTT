# Requirement Conflict Register

| ID | Trạng thái | Nguồn 1 | Nguồn 2 | Mâu thuẫn | Ảnh hưởng | Quyết định cần xác nhận |
|---|---|---|---|---|---|---|
| RC-001 | OPEN | `Nhom2_QLDACNTT/TaiLieuThanhVienTrongNhom/docs/BT02_WBS_English6.csv` | `project/WBS.csv` | WBS thành viên có 63 dòng dữ liệu và 10 cột. WBS chuẩn có 73 dòng dữ liệu và 14 cột, gồm `InScope` và `Notes`. | Có thể sai phạm vi, ScheduleID, effort hoặc tiêu chí nghiệm thu khi lập lịch và phân công. | Nhóm và GVHD xác nhận dùng WBS chuẩn hiện tại, hoặc phê duyệt bản hợp nhất qua quy trình CR. |
| RC-002 | OPEN | `README.md` | `VER-001_VERSION_ARCHITECTURE.md` | Cả hai ghi v0.2 là Scope Baseline đề xuất và chờ duyệt, nhưng một số tài liệu thiết kế v0.3 đã được soạn trước. | Dễ nhầm tài liệu thiết kế với baseline đã được duyệt. | Đánh dấu các tài liệu v0.3 là `PROPOSED` cho đến khi nhóm review và GVHD duyệt. |

## Quy tắc xử lý

- Không tự hợp nhất hoặc ghi đè WBS của thành viên.
- Không dùng bản WBS có mâu thuẫn để tạo lịch chính thức.
- Khi có quyết định, cập nhật bảng này, `CHANGE_LOG.md` và tài liệu phiên bản liên quan.
- Các mâu thuẫn về quyền phụ huynh phải đối chiếu đồng thời với SRS, Use Case, SEC-001, API-001 và TC-001.
