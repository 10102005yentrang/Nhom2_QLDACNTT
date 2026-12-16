# DOC-001 — BÀI TẬP 1: KHỞI TẠO DỰ ÁN (Project Initiation / 1-Page Charter mở rộng)

| Thuộc tính | Giá trị |
|---|---|
| Trường / Khoa | Trường Đại học Công nghệ TP.HCM (HUTECH) — Khoa Công nghệ Thông tin |
| Học phần | MAN104 – Quản lý dự án Công nghệ Thông tin *(theo bộ mẫu của GVHD — nhóm xác nhận lại mã học phần)* |
| Đề tài | **LinguaFlow — Ứng dụng web thông minh hỗ trợ học tiếng Anh lớp 6 theo chương trình Global Success** |
| Nhóm thực hiện | Đoàn Nguyễn Yến Trang (TV1 – PM/BA); Nguyễn Đức Hậu (TV2 – Developer); Nguyễn Hoàng Huy (TV3 – UI/UX & QA, MSSV 2380612877, lớp 23DTHB2) — Nhóm 2, K23 |
| Giảng viên hướng dẫn | [Họ và tên GV] |
| Phiên bản tài liệu | **v0.2 — bổ sung Parent/Guardian vào phạm vi đề xuất (chưa phải Baseline)** · 2026-12-05 |
| Tài liệu tiếp theo | [DOC-005 BT02 Scope Baseline](DOC-005_BT02_SCOPE_BASELINE.md) · [VER-001 Kiến trúc phiên bản](VER-001_VERSION_ARCHITECTURE.md) |

> Theo Baseline_README của GVHD: ở bước Khởi tạo, mọi con số thời gian và công sức chỉ là **ước tính sơ bộ**, chưa phải Baseline. Baseline phạm vi được phê duyệt ở BT02; Baseline lịch/chi phí ở các bài sau.

## Mục lục
3.1 Tóm tắt dự án · 3.2 Bộ ba ràng buộc mở rộng · 3.3 Lựa chọn vòng đời · 3.4 Công cụ quản lý · 3.5 Tiêu chí thành công · 3.6 Nguy cơ thất bại · Phụ lục giả định

---

## 3.1. Tóm tắt dự án

### 3.1.1. Vấn đề hiện tại (Business Problem & Pain Points)
Học sinh lớp 6 học tiếng Anh theo SGK Global Success chủ yếu qua sách giấy, vở bài tập và các app chung không bám sách. Điểm nghẽn:
1. **Học sinh** không biết mình sai ở *điểm kiến thức* nào; app AI chung thường đưa luôn đáp án nên không giúp hiểu bài (DOC-003 §3.2).
2. **Giáo viên** chỉ có điểm tổng, không thấy lớp yếu ở điểm ngữ pháp/từ vựng nào để dạy lại.
3. **Nội dung số** của các app không quản lý phiên bản sách → khi sách chỉnh sửa, dữ liệu học cũ bị lệch hoặc mất.
4. Các trợ lý AI tốt đều **trả phí** và gửi dữ liệu trẻ em ra ngoài.

### 3.1.2. Giá trị mong đợi (Outcome)
(1) HS tự học đúng bài đang học, được gợi ý mà không bị làm hộ; (2) GV thấy điểm yếu theo knowledge point của lớp; (3) nội dung có phiên bản, lịch sử học không bao giờ sai; (4) chạy AI local **0 đồng**, hệ thống vẫn dùng được khi tắt AI; (5) nền tảng mở rộng được sang lớp/môn khác ở phiên bản sau (VER-001).

### 3.1.3. Sản phẩm chính (Output / Deliverables)
Ứng dụng web LinguaFlow gồm: phân hệ **Học sinh**, **Giáo viên**, **Phụ huynh/người giám hộ** (chỉ xem tiến độ của HS đã được xác minh liên kết), **Quản trị nội dung** (có Curriculum Versioning), **AI Tutor** (Ollama local), **AI Development Assistant** cho nhóm; kèm bộ tài liệu phân tích–thiết kế, bộ kiểm thử, hướng dẫn cài đặt và báo cáo đồ án.

### 3.1.4. Ba giả định và ba ràng buộc ban đầu

| Loại | Nội dung | Ghi chú |
|---|---|---|
| Giả định | Nhóm được dùng cấu trúc Unit/Lesson và trích dẫn ngắn của SGK Global Success 6 cho mục đích học tập; nội dung bài tập do nhóm tự biên soạn | Cần GVHD xác nhận — xem A1 |
| Giả định | Có ít nhất 1 giáo viên tiếng Anh THCS góp ý nội dung và tham gia UAT (vai trò Product Owner) | A2 |
| Giả định | Laptop 16 GB RAM chạy được mô hình 3–4B qua Ollama với độ trễ chấp nhận được (≤ 15 s/gợi ý) | A3 — PoC tuần 2 |
| Ràng buộc | 3 thành viên, 10 tuần, ngân sách 0 đồng (chỉ công cụ miễn phí, không API AI trả phí) | Cố định |
| Ràng buộc | Không dùng dữ liệu cá nhân thật của học sinh; người dùng là trẻ 11–12 tuổi | Bảo vệ dữ liệu |
| Ràng buộc | Ngoài phạm vi: app di động native, chấm phát âm âm vị, thanh toán, đa môn/đa cấp, thi đấu trực tiếp | Khóa trong SOW (DOC-005 §4.1.6) |

### 3.1.5. Năm bên liên quan quan trọng

| Bên liên quan | Vai trò chính | Quan tâm chính |
|---|---|---|
| Giảng viên hướng dẫn | **Sponsor** — duyệt Charter, Baseline, nghiệm thu | Đúng quy trình QLDA, sản phẩm chạy được, tài liệu đủ |
| Giáo viên tiếng Anh lớp 6 (cộng tác) | **Product Owner** — ưu tiên nghiệp vụ, UAT | Đúng chương trình, báo cáo lớp hữu ích, an toàn cho HS |
| Học sinh lớp 6 (người dùng giả lập khi demo) | Người dùng chính | Dễ dùng, vui, được gợi ý chứ không bị chấm "sai" khô khan |
| Nhóm phát triển (3 SV) | PM / Dev / QA | Phạm vi vừa sức, phân công rõ, không làm lại |
| Hội đồng chấm đồ án | Đánh giá cuối kỳ | Kiến trúc hợp lý, có kiểm thử, có minh chứng quản lý dự án |

Bên hỗ trợ: phụ huynh (quan tâm an toàn dữ liệu), cộng đồng mã nguồn mở (Ollama, thư viện).

## 3.2. Bộ ba ràng buộc mở rộng

| Yếu tố | Điều cần kiểm soát | Chỉ số đo | Trade-off khi thay đổi | Ma trận ưu tiên |
|---|---|---|---|---|
| Phạm vi | Chỉ Must trong SRS (DOC-002) | % FR Must đạt AC; số CR | Thêm tính năng → cắt Could hoặc lùi sang v1.1 (VER-001), **không** kéo dài 10 tuần | **Linh hoạt** (cắt Could/Should trước) |
| Thời gian | 10 tuần, mốc M1–M6 | Độ lệch mốc (ngày) | Trễ → cắt phạm vi, không cắt test | **Cố định** |
| Chi phí | 0 đồng tiền mặt; công sức ≈ 3 người × 10 tuần | Person-day log vs ước lượng | Hết công sức → cắt Could | **Cố định** |
| Chất lượng | Chấm điểm đúng, phân quyền, lịch sử học không sai, AI không lộ đáp án | 0 lỗi Critical; coverage Scoring/Auth ≥ 70%; tỷ lệ không lộ đáp án ≥ 95% | Không hy sinh chất lượng lõi | **Cố định cho lõi**, linh hoạt cho UI phụ |
| Nguồn lực | 3 SV, laptop 16 GB, GV cộng tác | Giờ làm/tuần; RAM khi demo | Thiếu người → không thêm người muộn (Brooks); dồn việc theo RACI | **Ràng buộc** |

## 3.3. Lựa chọn vòng đời dự án

| Tiêu chí | Predictive | Agile | Hybrid |
|---|---|---|---|
| Độ ổn định yêu cầu lõi | Cấu trúc SGK, quy tắc chấm điểm, mô hình phiên bản ổn định → hợp | UI, gợi ý AI cần thử nghiệm và phản hồi → hợp | Chốt lõi sớm, UI/AI lặp |
| Rủi ro kỹ thuật | Phát hiện muộn vấn đề AI local | Thử sớm từng phần | PoC AI tuần 2 + sprint |
| Yêu cầu học phần (tài liệu, cổng duyệt) | Có mốc và tài liệu rõ | Ít cổng | Cổng Baseline + Sprint 2 tuần |
| Phản hồi người dùng (GV/HS) | Cuối dự án | Mỗi sprint | Demo cuối mỗi sprint |

**Quyết định: Hybrid.** Lý do: (1) dữ liệu học liệu, chấm điểm, phiên bản là lõi cần đúng ngay → làm Predictive với cổng duyệt (Charter → Scope Baseline → Design Baseline); (2) giao diện học sinh và AI Tutor cần thử nghiệm → làm theo Sprint 2 tuần, demo cho PO; (3) học phần yêu cầu tài liệu Baseline có phiên bản → Hybrid đáp ứng cả hai.

**Thực hành:** Phase 0–1 (tuần 1–2) Predictive · Phase 2–3 (tuần 3–8) 3 Sprint × 2 tuần · Phase 4 (tuần 9–10) Predictive cho kiểm thử tích hợp, triển khai demo, báo cáo. Chi tiết theo phiên bản: [VER-001](VER-001_VERSION_ARCHITECTURE.md).

## 3.4. Công cụ quản lý

| Nhóm | Công cụ chọn | Phương án so sánh | Lý do / cách dùng |
|---|---|---|---|
| Công việc & lịch | **GitHub Projects** (board + Issues) | Jira (mạnh hơn nhưng thêm một hệ thống), Trello | Gắn thẳng Issue ↔ PR ↔ commit; cột To Do → In Progress → In Review → Done; mỗi WP trong WBS.csv là 1 Issue có nhãn `WBS:1.3.2.1` |
| Lịch tổng thể | **Mermaid Gantt** trong repo + Excel từ WBS.csv | MS Project (trả phí) | Miễn phí, nằm cùng repo, review được qua PR |
| Tài liệu | **Repo: `A_PROJECT_MANAGEMENT_DOCUMENTATION/07_Tai_lieu_ky_thuat/` (Markdown) + file Office ở `00_`–`06_`**; Google Drive cho bản nộp .docx | Notion, Confluence | Một nguồn sự thật, có lịch sử Git, đánh số phiên bản v0.x/v1.x |
| Mã nguồn & CI | **Git + GitHub**, GitHub Actions | GitLab | Nhánh `main` bảo vệ, `develop`, `feature/*`; bắt buộc PR + 1 review; tag mỗi phiên bản |
| Hỗ trợ AI | Claude Code (công cụ) + LinguaFlow AI Dev Assistant (sản phẩm) | — | Mọi thay đổi do AI đề xuất đều qua PR và người duyệt |

## 3.5. Tiêu chí thành công (đo được)

| # | Nhóm | Tiêu chí | Cách đo / ngưỡng |
|---|---|---|---|
| 1 | Phạm vi | 100% FR Must trong SRS bàn giao hoặc có CR thay thế được duyệt | Đối chiếu SRS ↔ biên bản nghiệm thu |
| 2 | Tiến độ | Mốc M1–M6 đạt trong dung sai ≤ 3 ngày | So ngày tag phiên bản vs kế hoạch |
| 3 | Chi phí / NL | Effort thực tế ≤ 110% ước lượng; chi phí tiền mặt = 0 | Log person-day hằng tuần |
| 4 | Chất lượng | 0 lỗi Critical mở khi bảo vệ; coverage Scoring/Auth/Curriculum ≥ 70%; API học tập p95 < 500 ms | Báo cáo test CI |
| 5 | Chấp nhận ND | ≥ 90% kịch bản UAT Must đạt (GV cộng tác chạy) | Biên bản UAT |
| 6 | AI | Không lộ đáp án ≥ 95% trên bộ tấn công; tắt AI hệ thống vẫn chạy 100% chức năng học | AI-003 + kịch bản demo |

## 3.6. Các nguy cơ thất bại
Đối chiếu với 37 lỗi kinh điển (McConnell) trong Baseline_README §5.

| # | Nhóm | Nguy cơ | Dấu hiệu | Hậu quả | Phòng ngừa |
|---|---|---|---|---|---|
| 1 | Con người | Anh hùng cá nhân: một người ôm cả Backend + DB | 1 người có > 60% commit | Nghẽn khi người đó bận thi | Pair review bắt buộc, RACI có người dự phòng |
| 2 | Con người | Thiếu Product Owner thật (GV tiếng Anh) | Không ai duyệt nội dung bài tập | Nội dung sai chương trình | Mời GV từ tuần 1; nếu không có, GVHD duyệt thay (A2) |
| 3 | Quy trình | Ước lượng lạc quan cho AI local | PoC tuần 2 trễ hoặc > 15 s | Không demo được AI | PoC sớm; fallback tĩnh; AI là Should cho phần sinh bài luyện |
| 4 | Quy trình | Big-bang integration cuối kỳ | FE dùng mock tới tuần 8 | Lỗi tích hợp sát bảo vệ | Walking skeleton v0.4 (tuần 3) chạy end-to-end |
| 5 | Quy trình | Scope creep ("thêm game, thêm phát âm…") | Issue mới không có CR | Trễ Must | Mọi đề xuất qua CR; đẩy vào backlog v1.1/v2.0 |
| 6 | Sản phẩm | Requirements gold-plating: dựng microservices, Kubernetes | Tạo service mới không có ADR | Không kịp 10 tuần | ADR-001 Modular Monolith |
| 7 | Công nghệ | Silver-bullet: tin AI tự viết hết code | PR lớn không ai hiểu | Lỗi ẩn, không bảo vệ được | Quy tắc PR ≤ 400 dòng, người nộp phải giải thích được |
| 8 | Công nghệ | Đổi framework giữa chừng | Đề xuất chuyển Next.js/NestJS tuần 5 | Mất 1–2 tuần | Khóa stack trong Charter; đổi phải qua CR + ADR |

## Phụ lục – Bảng giả định ban đầu

| ID | Giả định | Ảnh hưởng nếu sai | Cách kiểm chứng | Người xác minh | Hạn |
|---|---|---|---|---|---|
| A1 | Được dùng cấu trúc Unit/Lesson SGK, nội dung bài tập tự biên soạn | Phải đổi sang học liệu tự do bản quyền | Hỏi GVHD; ghi tại D_EDUCATIONAL_CONTENT/sources-and-licenses | PM | Tuần 1 |
| A2 | Có GV tiếng Anh tham gia góp ý và UAT | Nội dung kém chính xác, UAT hình thức | Xác nhận lịch 3 buổi | PM (Trang) | Tuần 2 |
| A3 | Laptop 16 GB chạy được mô hình 3–4B ≤ 15 s | Đổi mô hình nhỏ hơn / giảm tính năng AI | PoC đo p95 | TV2 (Hậu) | Tuần 2 |
| A4 | Mỗi thành viên dành được ≥ 20 giờ/tuần cho đồ án (ước lượng sơ bộ) | Trễ mốc | Log giờ tuần 1–2 | PM | Tuần 2 |
| A5 | Ngoài phạm vi giữ nguyên trong 10 tuần | Phình phạm vi | Change Log | PM | Hằng tuần |

> Tài liệu này là **v0.1**. Khi GVHD (Sponsor) duyệt, nâng lên **v1.0** và ghi vào [CHANGE_LOG](../../00_Quan_ly_chung/CHANGE_LOG.md).
