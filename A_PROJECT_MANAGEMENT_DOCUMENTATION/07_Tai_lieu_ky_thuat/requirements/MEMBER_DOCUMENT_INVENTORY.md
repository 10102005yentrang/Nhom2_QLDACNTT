# Member Document Inventory

| Thuộc tính | Giá trị |
|---|---|
| Dự án | LinguaFlow English Grade 6 |
| Phạm vi | `Nhom2_QLDACNTT/TaiLieuThanhVienTrongNhom` |
| Ngày kiểm kê | 2026-12-06 |
| Mục đích | Ghi nhận tài liệu thành viên để đối chiếu với tài liệu chuẩn |

## Tài liệu quản lý đã khảo sát

| Tệp | Loại | Kết quả kiểm kê |
|---|---|---|
| `docs/BT01_ProjectIntroduction_English6.docx` | DOCX | 41 đoạn có nội dung, 9 bảng |
| `docs/BT02_ScopeBaseline_English6.docx` | DOCX | 130 đoạn có nội dung, 16 bảng |
| `docs/BT02_WBS_English6.csv` | CSV | 63 dòng dữ liệu, 10 cột |

Các tệp DOCX được đọc ở mức cấu trúc đoạn và bảng để xác định phạm vi khảo sát. Nội dung chuẩn
trong thư mục dự án gốc được ưu tiên khi có khác biệt.

## Dataset demo và tham khảo

`dataset` chứa SGK PDF, tài liệu từ vựng DOCX và audio. Đây là corpus demo/tham khảo cho nghiên
cứu nội bộ. Các tệp raw chưa đưa vào Graphify. Khi một nhiệm vụ cần dùng, chỉ trích xuất phần tối
thiểu phục vụ mô hình nội dung, ghi nguồn và không sao chép hoặc phát hành lại toàn bộ nội dung.

## Quyết định sử dụng

- Tài liệu thành viên là nguồn tham khảo và đối chiếu.
- Tài liệu kỹ thuật tại thư mục gốc là nguồn chuẩn cho kiến trúc, WBS hiện tại, bảo mật và kiểm thử.
- Mọi khác biệt ảnh hưởng phạm vi hoặc lịch phải được ghi trong [Requirement Conflict Register](REQUIREMENT_CONFLICT_REGISTER.md).
