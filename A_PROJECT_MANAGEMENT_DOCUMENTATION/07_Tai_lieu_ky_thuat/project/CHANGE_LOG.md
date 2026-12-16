# Change Log — Nhật ký thay đổi Baseline và tài liệu

| Ngày | Tài liệu / Thành phần | Từ → Đến | Mã CR | Nội dung | Người duyệt |
|---|---|---|---|---|---|
| 2026-12-01 | DOC-001 BT01 Khởi tạo | — → v0.1 | — | Tạo bản nháp theo template của GVHD | Nhóm |
| 2026-12-01 | DOC-005 BT02 Scope Baseline + WBS.csv | — → v0.1 | — | Đề xuất SOW, Charter rút gọn, WBS 4 cấp (48 WP lá) | Chờ GVHD |
| 2026-12-01 | VER-001 Kiến trúc phiên bản | — → v0.1 | — | Lộ trình v0.1 → v3.0, quy tắc nâng cấp | Nhóm |
| 2026-12-01 | docs/ (SRS, kiến trúc, ADR, ERD, API, AI, Security) | — → v0.1 | — | Bộ thiết kế ban đầu | Nhóm |
| 2026-12-02 | DOC-005 BT02 | v0.1 (sửa) | — | Bỏ số liệu ngày/công sức khỏi báo cáo Word (chỉ để trong WBS.csv) theo quy ước BT02 của GVHD; mốc Charter chỉ ghi thứ tự | Nhóm |
| 2026-12-02 | 06_submissions | — → v0.1 | — | Xuất BT01, BT02 (.docx) và WBS.csv theo mẫu nộp của GVHD | Nhóm |
| 2026-12-05 | AI Dev Assistant prompts/tools + PROJECT_DISCOVERY_REPORT.md | v0.1 → v0.2 | — | Khảo sát codebase; làm rõ ranh giới dữ liệu, JSON protocol, duyệt diff, kiểm chứng và giới hạn graph/runtime | Người dùng |
| 2026-12-05 | Parent/Guardian trong SRS, Use Cases, WBS, RBAC, API, ERD/schema nháp, UX và test | — → v0.2 đề xuất | — | Thêm quyền xem tiến độ đã xác minh, liên kết do Admin/GV phụ trách, thu hồi tức thì; effort/duration chờ nhóm phân bổ | Người dùng; chờ GVHD duyệt |
| 2026-12-06 | Project discovery, member inventory, conflict register, Graphify và ERD Studio | — → v0.3 đề xuất | — | Kiểm kê tài liệu thành viên, ghi nhận mâu thuẫn WBS, dựng Graphify và tạo sơ đồ identity/access gồm roles, users, classes, class_members, teacher_assignments và parent_student_links | Người dùng; chờ GVHD duyệt |
| 2026-12-06 | UX-002 prototype — Parent Dashboard | v0.1 → v0.2 đề xuất | — | Bổ sung tab Phụ huynh, chỉ hiển thị tiến độ khi liên kết ACTIVE, mô phỏng yêu cầu thu hồi và chặn dữ liệu sau khi liên kết bị thu hồi | Người dùng; nội bộ nghiên cứu |
| 2026-12-06 | v0.4 Walking Skeleton — Backend, AI Service, prototype gateway | — → v0.4.0-skeleton | — | Thêm backend health API, AI Tutor FastAPI mock, endpoint tiến độ phụ huynh có kiểm tra liên kết ACTIVE và lệnh chạy demo nội bộ | Người dùng; nội bộ nghiên cứu |
| 2026-12-06 | Curriculum term mapping — ERD, Prisma draft, API, prototype | — → v0.4.0-skeleton | — | Bổ sung năm học, Học kỳ I → Tập 1, Học kỳ II → Tập 2, endpoint `/curriculum/terms` và bộ chọn học kỳ trong prototype | Người dùng; nội bộ nghiên cứu |
| 2026-12-06 | Student chapter navigation — UX-002 prototype | v0.2 → v0.3 đề xuất | — | Học sinh tự chọn Unit/chương; quiz có trạng thái câu, nút `Câu tiếp theo` sau khi nộp và trạng thái hoàn thành | Người dùng; nội bộ nghiên cứu |
| 2026-12-06 | Progressive chapter unlock — UX-002 prototype | v0.3 → v0.4 đề xuất | — | Hoàn thành câu cuối sẽ đánh dấu chương ✓, bật đèn chương kế tiếp, khóa các chương phía sau và thông báo bằng text/ARIA | Người dùng; nội bộ nghiên cứu |
| 2026-12-06 | Demo progress persistence — UX-002 prototype | v0.4 → v0.5 đề xuất | — | Lưu trạng thái Unit đã hoàn thành/mở khóa trong localStorage demo, khôi phục sau reload và thêm nút đặt lại dữ liệu demo | Người dùng; nội bộ nghiên cứu |
| 2026-12-06 | Progress API integration — backend skeleton + UX-002 | v0.5 → v0.6 đề xuất | — | Thêm module progress in-memory, GET/POST/DELETE API có demo scope, đồng bộ hoàn thành chương từ prototype và fallback localStorage | Người dùng; nội bộ nghiên cứu |
| 2026-12-06 | StudentUnitProgress — Prisma/ERD design | v0.6 → v0.7 đề xuất | — | Bổ sung schema đích `student_unit_progress`, trạng thái LOCKED/ACTIVE/COMPLETED và quy tắc transaction cho mở khóa theo thứ tự | Người dùng; nội bộ nghiên cứu |
| 2026-12-06 | Parent progress sync — backend skeleton + UX-002 | v0.7 → v0.8 đề xuất | — | Dashboard phụ huynh đọc aggregate tiến độ từ Progress module, chỉ đồng bộ khi liên kết ACTIVE | Người dùng; nội bộ nghiên cứu |
| 2026-12-06 | Student progress summary — UX-002 prototype | v0.8 → v0.9 đề xuất | — | Bản đồ học sinh hiển thị số chặng đã hoàn thành, phần trăm và thanh tiến độ theo học kỳ | Người dùng; nội bộ nghiên cứu |
| 2026-12-06 | Persistent demo progress — backend progress module | v0.9 → v0.10 đề xuất | — | Thay Map trong bộ nhớ bằng JSON ghi nguyên tử, khôi phục qua lần khởi động lại và dừng ghi an toàn nếu file hiện có sai định dạng | Người dùng; nội bộ nghiên cứu |
| 2026-12-06 | Bảo vệ tiến độ demo | v0.10 đề xuất | W, AT | Tách kiểm thử sang máy chủ và tệp tạm riêng. Kiểm tra đủ hai học kỳ, thứ tự chương, bài ôn và trạng thái kết thúc trước khi cho phép ghi. | Người dùng duyệt tiếp tục |
| 2026-12-09 | AI-002 §1 + ARC-000 §7 — nghiên cứu đối thủ AI Dev Assistant | v0.1 → v0.2 | — | So sánh 8 agent lập trình, 6 ý tưởng I1–I6 gắn thành phần `lf-dev`, danh sách không làm theo, TC-DEV-05..07; ghi phương pháp đối chiếu nhiều CLI AI và bằng chứng model 7B local bịa chi tiết (WBS 1.2.1.1, 1.2.2.2) | Người dùng |
| 2026-12-09 | CR-001 — 4 kỹ năng và video theo lớp (app nhóm, WBS 1.3.2.5) | — → v0.x | CR-001 | Bảng `videos` (hệ thống/lớp, chỉ ẩn-hiện), API thêm/ẩn video, tab Nghe/Nói/Đọc/Viết, ghi âm trên trình duyệt, CSP `frame-src`/`media-src`; 15/15 test đạt | Người dùng (PO) |
| 2026-12-16 | Khung frontend React (`C_APPLICATION_SOURCE/frontend`, WBS v2 1.2.3.7 / 1.2.3.3) + ADR-008 | — → v0.1 khung | CR-002 | React 19 + Vite 8 + Tailwind 4 + React Router 8, màu xanh nước biển – trắng; 12 trang chính, layout theo vai trò, 404; dữ liệu tĩnh, chưa nối API; typecheck, build, 25/25 test đạt | Người dùng; chờ nhóm duyệt ADR-008 |
| 2026-12-16 | UIUX_Figma.md (BT03) — Figma Make, WBS v2 1.2.3.6 | dự thảo → dự thảo có link Make | CR-002 | Thêm link Figma Make (chính) cạnh link Figma Design (phụ); checklist bấm thử F-01…F-20 (16 đạt, trong đó tương phản link phụ sát ngưỡng; 4 chưa đạt: cỡ chữ, nút 44 px, h1 trang trạng thái, thiếu 3 vai trò) và prompt sửa trên Figma Make | Người dùng |
| 2026-12-16 | UIUX_Figma.md (BT03) — Figma Make, WBS v2 1.2.3.6 (giao 1.4.1.1) | dự thảo có link Make → dự thảo, link mới | CR-002 | Đổi link Figma Make sang link chia sẻ mới (mở thẳng `/dang-ky`); bấm thử lại bản prototype đã cập nhật: các trang chính và luồng không lỗi, F-16, F-17, F-18, F-20 vẫn chưa đạt |
| 2026-12-16 | Frontend React (`C_APPLICATION_SOURCE/frontend`), WBS v2 1.2.3.7 (giao 1.3.3.2) | khung tự dựng → giao diện Figma Make | CR-002 | Thay khung bằng mã gốc của prototype Figma Make (lấy từ sourcemap bản xem trước, lưu `G_Luu_Tru/figma-make-export/`), ảnh/âm thanh mẫu vào `public/`; màu chính `#2563eb` theo Figma (khác ADR-008); thêm `lucide-react`; sửa F-16 (chữ ≥ 14 px, nhãn/ô nhập 16 px), F-17 (nút ≥ 44 px), F-18 (h1 trang khóa/sắp có/không tìm thấy); thêm trang Giáo viên, Phụ huynh, Quản trị (F-20, dữ liệu mẫu); bộ chấm mẫu chỉ để hiển thị, chờ API theo ADR-003 |

## Danh sách CR
| Mã | Tiêu đề | Trạng thái | Phiên bản đích |
|---|---|---|---|
| [CR-001](CR-001_FOUR_SKILLS_AND_VIDEO.md) | Học theo 4 kỹ năng và video cho từng Unit; phân tập theo sách (Tập 1 = U1–6 + R1–2, Tập 2 = U7–12 + R3–4) | PO duyệt 2026-12-09; đã triển khai MVP — chờ GVHD | v0.x (Sprint 2) |
| [CR-002](CR-002_FRONTEND_TASK_MAPPING.md) | Đối chiếu mã nhiệm vụ frontend (1.3.3.2, 1.4.1.1) với WBS v2; màu xanh nước biển – trắng; route tiếng Việt | Đề xuất — chờ PM xác nhận | v0.x |
