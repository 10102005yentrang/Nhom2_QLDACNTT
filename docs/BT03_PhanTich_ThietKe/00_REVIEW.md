# Bộ 6 tài liệu phân tích – thiết kế · Review 09/12/2026

Nguyên tắc: mọi nội dung đều lấy từ tài liệu hoặc mã nguồn có thật trong repo. Chỗ nào chưa có dữ liệu thì ghi rõ là chưa có, không điền số hay link tự nghĩ ra.

| # | File | Nguồn và cách làm | Trạng thái |
|---|---|---|---|
| 1 | `BusinessAnalysis.xlsx` | **Bản của nhóm**, đã bổ sung 4 vai trò ngày 09/12 (BP-19..BP-24; W01/W02/W04 → M14–M16; thêm S07 video). Gốc: v0.2, commit `6f45c30` của duchau0801 ngày 08/12/2026 trên kho nhóm. Gồm Business Process List (BP-01…BP-18), MVP Scope, SGK Activity Map | Đã cập nhật. Effort M14–M16, S07 để trống cho PM-02 |
| 2 | `SystemDiagrams.drawio` | **Bản của nhóm**; tab Stakeholder và Use Case đã thêm GV, PH, Admin (UC18–UC24). Gốc: v0.1, commit `34e976f` của duchau0801. Đủ 7 tab: Stakeholder, Use Case, Learning/Exercise/Progress Process Flow, ERD, System Architecture | Tab 3–7 chưa sửa. Xem mục A5 |
| 3 | `SRS.docx` | Soạn từ DOC-002 SRS v0.2 và DOC-004 Use Cases v0.2 (chép nguyên các bảng), BT01 cá nhân (mô-đun A–F), các ADR và CR-001. Có đủ 6 mục theo yêu cầu, kèm Phụ lục A ghi các điểm lệch | Mới |
| 4 | `DataDictionary.xlsx` | Sinh tự động từ **lược đồ SQLite thật** của app (`PRAGMA table_info`, `foreign_key_list`): 12 bảng, 5 trigger. Mô tả cột viết theo mã nguồn. Có 3 sheet theo yêu cầu, thêm 1 sheet trigger | Mới |
| 5 | `ProjectPlanning.xlsx` | Gantt và phân công lấy nguyên từ `BT02_WBS_English6_CaNhan_v1.csv` (91 dòng, 64 work package, 60 ngày làm việc). Risk List lấy N1–N8 từ BT01 cá nhân và 3 rủi ro cấp cao từ DOC-005 | Mới. Cột Xác suất/Tác động để trống vì nguồn chưa có |
| 6 | `UIUX_Figma.md` | Design system theo UX-001, sitemap và user flow theo app thật (đã kiểm chứng), wireframe theo UX-002, ảnh chụp app thật ở 390 px | Mới. **Chưa có link Figma** |

## A. Điểm lệch tìm thấy khi review (cần nhóm quyết định)

1. **Số tác nhân — ĐÃ CHỐT 09/12/2026: 4 vai trò như app.** Trước đó: `BusinessAnalysis.xlsx` và `SystemDiagrams.drawio` ghi "Actor duy nhất: Học sinh lớp 6". Trong khi đó BT01 cá nhân có 3 vai trò (HS, GV, PH), còn SRS v0.2 và app đang chạy có 4 vai trò (thêm Admin). Hai file nhóm chỉ nhắc "Giáo viên/Phụ huynh" ở bảng bên liên quan.
2. **Ghi âm.** WBS cá nhân 1.4.3.3 ghi "Ghi âm, **lưu** và nghe lại", nhưng CR-001 và app không tải bản ghi lên máy chủ.
3. **Video theo Unit/kỹ năng (CR-001).** Đã triển khai, nhưng chưa có dòng nào trong WBS cá nhân và chưa có trong BusinessAnalysis/ERD của nhóm.
4. **Công nghệ.** SRS ghi React/Express/PostgreSQL/FastAPI/Ollama, còn app hiện dùng Node thuần + SQLite (ADR-LOCAL-001). DataDictionary mô tả schema **đang chạy**; thiết kế PostgreSQL đích nằm ở DB-002.
5. **ERD nhóm khác schema đang chạy.** ERD của nhóm có `MEDIA_ASSET` với audio SGK theo `track_code`, `LESSON`, `ACTIVITY`…; app hiện lưu nội dung chương trong mã nguồn (`learning.mjs`), không thành bảng. Ngoài ra, audio SGK còn vướng bản quyền (rủi ro N3).
6. **Figma.** WBS 1.3.5 yêu cầu prototype Figma, nhưng trong repo chưa có link hay file nào.

## B. Kiểm chứng đã chạy
- `npm test` tại gốc repo: 15/15 đạt. Chrome E2E 390 px: đạt (cùng ngày).
- DataDictionary: đã đọc lại sheet Column Definition, ràng buộc CHECK/UNIQUE khớp với DDL.
- SRS.docx: đủ các mục 1–6 và Phụ lục A, 25 bảng.
- Ảnh trong `screens/` chụp từ app thật bằng Chrome headless, dùng dữ liệu demo.
