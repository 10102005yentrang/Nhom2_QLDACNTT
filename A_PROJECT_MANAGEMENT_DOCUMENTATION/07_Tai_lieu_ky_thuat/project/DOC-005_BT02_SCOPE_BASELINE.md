# DOC-005 — BÀI TẬP 2: QUẢN LÝ PHẠM VI / SCOPE BASELINE

| Thuộc tính | Giá trị |
|---|---|
| Học phần | MAN104 – Quản lý dự án Công nghệ Thông tin *(theo bộ mẫu của GVHD)* |
| Đề tài | LinguaFlow — Ứng dụng web học tiếng Anh lớp 6 theo Global Success |
| Nhóm | Đoàn Nguyễn Yến Trang (TV1 – PM/BA); Nguyễn Đức Hậu (TV2 – Developer); Nguyễn Hoàng Huy (TV3 – UI/UX & QA, MSSV 2380612877, lớp 23DTHB2) — Nhóm 2, K23 |
| Giảng viên hướng dẫn | [Họ và tên GV] |
| Phiên bản | **v0.2 — đề xuất Scope Baseline, bổ sung Parent/Guardian, chờ GVHD phê duyệt** · 2026-12-05 |
| Đầu vào | [DOC-001 BT01](DOC-001_BT01_KHOI_TAO_DU_AN.md), [DOC-002 SRS](../requirements/SRS.md) |
| File kèm | [WBS.csv](WBS.csv) — chứa ScheduleID, Predecessors, DurationDays, EffortPersonDays |

## Mục lục
4.1 Statement of Work (SOW) · 4.2 Project Charter rút gọn · 4.3 WBS · 4.4 WBS Dictionary · 4.5 Quy tắc 100%

---

## 4.1. Statement of Work (SOW)

### 4.1.1. Nhu cầu và mục tiêu
Học sinh lớp 6 cần công cụ tự học bám đúng SGK Global Success, được gợi ý khi sai thay vì bị làm hộ; giáo viên cần thấy lớp yếu ở điểm kiến thức nào; phụ huynh/người giám hộ cần xem tiến độ tổng hợp của HS đã được nhà trường xác minh liên kết. Mục tiêu dự án: bàn giao **LinguaFlow v1.0.0** đạt tiêu chí nghiệm thu, chạy trên máy demo bằng công cụ miễn phí, kèm đầy đủ tài liệu QLDA và kỹ thuật, trong 10 tuần với 3 thành viên.

### 4.1.2. Phạm vi sản phẩm (Product Scope)
- **Học sinh:** bản đồ 12 Unit, học Lesson (từ vựng, ngữ pháp), bài tập 5 loại câu hỏi, Quiz, kết quả có giải thích, ôn từ vựng Leitner, tiến độ, streak lớp.
- **Giáo viên:** lớp được phân công, kết quả từng học sinh, heatmap lớp × knowledge point.
- **Phụ huynh/người giám hộ:** tài khoản do Admin quản lý; chỉ xem tiến độ tổng hợp và bài học hoàn thành của HS có liên kết ACTIVE do Admin/GV được phân công xác minh; không xem bài làm chi tiết hoặc hội thoại AI.
- **Quản trị:** người dùng, lớp, sách, **phiên bản chương trình** (clone → validate → publish, gán cho lớp), nội dung bài học/bài tập.
- **AI Tutor:** gợi ý 3 bậc, giải thích sau khi nộp, giải thích từ vựng, bài luyện thêm; Answer Guard; fallback khi tắt AI.
- **AI Development Assistant:** CLI đọc mã, phân tích lỗi, đề xuất diff/test, Policy Engine, duyệt từng thay đổi, Audit Log.
- **Nền tảng:** xác thực, RBAC, audit log, API REST có phiên bản `/api/v1`.

### 4.1.3. Phạm vi công việc (Work Scope)
Quản lý dự án và kiểm soát thay đổi · Phân tích đối thủ, khảo sát, SRS · Thiết kế CSDL/UI/kiến trúc, PoC AI · Phát triển FE/BE/AI theo 3 sprint · Tích hợp E2E · Kiểm thử chức năng/bảo mật/hiệu năng/AI, UAT · Biên soạn và nhập học liệu Unit 1–2, diễn tập phát hành phiên bản · Triển khai bản demo · Tài liệu, báo cáo, bảo vệ.

### 4.1.4. Sản phẩm bàn giao (Deliverables)

| # | Deliverable | Mô tả ngắn | Phiên bản (VER-001) |
|---|---|---|---|
| 1 | Charter + Scope Baseline đã duyệt | DOC-001, DOC-005, WBS.csv | v0.1 – v0.2 |
| 2 | SRS, Use case, phân tích đối thủ | DOC-002, DOC-003, DOC-004, ARC-000 | v0.2 |
| 3 | Thiết kế CSDL, UI/UX, kiến trúc | DB-001/002, UX-001/002 + prototype, ARC-001..004, ADR, API-001, SEC-001 | v0.3 |
| 4 | Phần mềm LinguaFlow | FE + BE + AI Service + DB, tag `v1.0.0` | v0.4 → v1.0 |
| 5 | AI Development Assistant | CLI `lf-dev` + policy + audit | v0.9 |
| 6 | Bộ kiểm thử và biên bản UAT | TEST-001, TC-001, AI-003, báo cáo test, biên bản UAT | v1.0-rc |
| 7 | Học liệu mẫu đã kiểm tra | Unit 1–2, phiên bản A và B | v0.7 |
| 8 | Tài liệu cài đặt, sử dụng, báo cáo đồ án | DEP-001/002, User Manual, Final Report, slide | v1.0 |

### 4.1.5. Tiêu chí nghiệm thu cấp cao
1. Luồng E2E: HS đăng nhập → học Lesson → làm Quiz → Backend chấm → tiến độ cập nhật → GV thấy trên heatmap — chạy đúng trên máy demo.
2. 0 lỗi Critical mở; RBAC và không IDOR theo SEC-001, gồm phụ huynh chỉ đọc HS đã liên kết và quyền bị thu hồi ngay.
3. Phát hành phiên bản học liệu B không làm thay đổi bất kỳ lượt làm bài nào của phiên bản A.
4. Tắt Ollama, mọi chức năng học tập vẫn chạy; AI Tutor không lộ đáp án ≥ 95% trên bộ tấn công.
5. Phụ huynh chỉ xem tiến độ HS đã xác minh; không có IDOR; thu hồi liên kết chặn truy cập ngay.
6. ≥ 90% kịch bản UAT Must đạt, có biên bản ký cho 4 vai trò.

### 4.1.6. Giả định, ràng buộc và ngoài phạm vi
**Giả định:** xem Phụ lục BT01 (A1–A5). **Ràng buộc:** 10 tuần, 3 người, 0 đồng, không dữ liệu HS thật, mọi thay đổi ngoài SOW phải qua CR. Hai work package phụ huynh mới chưa có EffortPersonDays/DurationDays; cần nhóm cân đối lịch trước khi chốt Baseline.

**Ngoài phạm vi (Out of Scope — không đưa vào WBS, xếp vào lộ trình phiên bản sau tại [VER-001](VER-001_VERSION_ARCHITECTURE.md)):**
- Chấm phát âm theo âm vị, luyện nói với AI bằng giọng nói → v2.x
- Ứng dụng di động native (chỉ web responsive) → v2.x (PWA)
- Lớp 7–9, môn học khác, nhiều trường/tổ chức → v2.x / v3.x
- Thanh toán, quảng cáo, mạng xã hội, chat giữa học sinh → không làm
- Thi đấu trực tiếp kiểu Kahoot, bảng xếp hạng cá nhân công khai → không làm trong v1
- Huấn luyện/fine-tune mô hình AI; dùng API AI trả phí cho chức năng cốt lõi
- Nhập toàn văn SGK; vận hành dài hạn sau bảo vệ

## 4.2. Project Charter rút gọn

| Hạng mục | Nội dung |
|---|---|
| Tên dự án | LinguaFlow — Smart English Learning Platform (Grade 6) |
| Sponsor | Giảng viên hướng dẫn — duyệt Baseline, go/no-go bảo vệ |
| Project Manager | Đoàn Nguyễn Yến Trang (TV1) — điều phối phạm vi, tiến độ, truyền thông, Change Log |
| Product Owner | Giáo viên tiếng Anh THCS cộng tác (nếu chưa có: GVHD kiêm) — ưu tiên backlog, UAT |
| Mục tiêu đo được | Bàn giao v1.0.0; 0 Critical; ≥ 90% UAT Must; không lộ đáp án ≥ 95%; 0 đồng chi phí |
| Phạm vi cấp cao | Phân hệ HS/GV/Parent/Admin + xác minh quan hệ Parent–Student + Versioning + AI Tutor + AI Dev Assistant + test/UAT + triển khai demo + tài liệu |
| Mốc (ước lượng sơ bộ) | M1 Charter duyệt → M2 Scope Baseline → M3 Design Baseline + Walking Skeleton → M4 Sprint 1–3 xong → M5 Feature freeze + UAT → M6 Phát hành v1.0.0 + bảo vệ (số ngày chi tiết lập ở bài lịch; tổng thời gian khóa trong 10 tuần) |
| Rủi ro cấp cao | AI local chậm; thiếu PO; tích hợp muộn; phình phạm vi; một người ôm việc |
| Quyền hạn PM | Phân công theo RACI; từ chối việc ngoài SOW khi chưa có CR; báo GVHD khi lệch mốc > 3 ngày |
| Điều kiện phê duyệt | GVHD duyệt BT01 + BT02; PO xác nhận danh sách Must; repo và board đã tạo |

Mọi mốc trong Charter là ước lượng sơ bộ phục vụ khởi tạo phạm vi, chưa phải Baseline lịch/chi phí chính thức; Baseline lịch (CPM, tài nguyên) lập ở bài tiếp theo từ WBS.csv.

### RACI theo vai trò → thành viên

| Vai trò (OwnerRole trong WBS) | TV1 – Trang (PM/BA) | TV2 – Hậu (Developer) | TV3 – Huy (UI/UX & QA) |
|---|---|---|---|
| Project Manager, Product Owner (đại diện nhóm khi UAT) | **A/R** | I | C |
| Business Analyst, Content Editor | **A/R** | C | C |
| Technical Writer | **A/R** | C | R |
| UI/UX Designer, Frontend Developer | I | C | **A/R** |
| QA Engineer | C | C | **A/R** |
| Database Designer, Backend Developer, Developer | I | **A/R** | C |
| Solution Architect / Tech Lead | C | **A/R** | C |
| AI Engineer | I | **A/R** | C (kiểm thử AI-003) |
| Deployment Lead | C | **A/R** | R |

> Ánh xạ vai trò → người theo phân công Nhóm 2 (ổ C). Chi tiết từng gói: `00_Quan_ly_chung/00.1_Bang_phan_cong_RACI_so_bo.xlsx`.

## 4.3. Work Breakdown Structure (WBS)

WBS hướng sản phẩm bàn giao, **4 cấp** (Summary → ControlAccount → ControlAccount/WorkPackage → WorkPackage), phủ **6 nhóm bắt buộc** theo WBS_README của GVHD, chỉ gồm In-Scope. Nút lá tách rõ theo nhóm chuyên môn **Design / BE / FE / Integration / Testing / Deployment** và thêm nhóm **AI** đặc thù đề tài. Mỗi nút lá có lịch mang `ScheduleID` và Predecessors kiểu FS; 4 nút LOE không có ScheduleID.

### Cây WBS (outline)

Ký hiệu `[SID←Pred]`.

- **1** LinguaFlow MVP – Web học tiếng Anh lớp 6 (Global Success)
  - **1.1** Quản lý dự án
    - **1.1.1** Khởi tạo và lập kế hoạch dự án `[A←—]`
    - **1.1.2** Giám sát tiến độ và công sức *(LOE)*
    - **1.1.3** Kiểm soát thay đổi phạm vi *(LOE)*
    - **1.1.4** Sprint review và báo cáo GVHD *(LOE)*
  - **1.2** Phân tích và thiết kế
    - **1.2.1** Khảo sát và phân tích nghiệp vụ
      - **1.2.1.1** Phân tích đối thủ và phỏng vấn giáo viên tiếng Anh `[B←A]`
      - **1.2.1.2** Phân tích chương trình Global Success 6 và knowledge points `[C←B]`
    - **1.2.2** Đặc tả yêu cầu và backlog
      - **1.2.2.1** SRS và Use case phân hệ HS / GV / Parent / Admin `[D←C]`
      - **1.2.2.2** Đặc tả AI Tutor và AI Development Assistant `[E←C]`
      - **1.2.2.3** Duyệt AC, MoSCoW và phê duyệt Scope Baseline `[F←D;E]`
    - **1.2.3** Thiết kế kỹ thuật và nền tảng
      - **1.2.3.1** Thiết kế CSDL và Curriculum Versioning `[G←F]`
      - **1.2.3.2** Thiết kế UI/UX wireframe và prototype `[H←F]`
      - **1.2.3.3** Thiết kế kiến trúc C4, ADR và API specification `[I←F]`
      - **1.2.3.4** PoC Ollama và chọn mô hình ứng viên `[J←I]`
      - **1.2.3.5** Khởi tạo repo, Prisma migration, skeleton FE/BE/AI và CI `[K←G;I]`
  - **1.3** Phát triển và tích hợp
    - **1.3.1** Module tài khoản, phân quyền và lớp học
      - **1.3.1.1** BE – Auth JWT/refresh, RBAC và audit log `[L←K]`
      - **1.3.1.2** FE – Đăng nhập, layout theo vai trò, quản lý người dùng `[M←H;L]`
      - **1.3.1.3** BE+FE – Lớp học, thành viên, phân công GV, nhập CSV `[N←L]`
      - **1.3.1.4** BE – Xác minh liên kết phụ huynh–học sinh `[AS←L;N]`
    - **1.3.2** Module chương trình và học liệu
      - **1.3.2.1** BE – Textbook, Version, Unit, Lesson; clone/validate/publish `[O←K;G]`
      - **1.3.2.2** BE – Từ vựng, knowledge point, learning resources `[P←O]`
      - **1.3.2.3** FE – Admin quản lý nội dung và phiên bản `[Q←H;O]`
      - **1.3.2.4** FE – Bản đồ Unit và màn học Lesson cho HS `[R←H;P]`
    - **1.3.3** Module bài tập, quiz và chấm điểm
      - **1.3.3.1** BE – Exercise/Question/Option và template sinh bài từ vựng `[S←P]`
      - **1.3.3.2** BE – Quiz attempt: bắt đầu, lưu tạm, nộp bài `[T←S;N]`
      - **1.3.3.3** BE – Scoring 5 loại câu hỏi `[U←T]`
      - **1.3.3.4** FE – Màn làm bài và kết quả `[V←R;T]`
    - **1.3.4** Module tiến độ và dashboard
      - **1.3.4.1** BE – Progress, Leitner, streak lớp, Proactive Help Rule `[W←U]`
      - **1.3.4.2** FE – Dashboard học sinh và ôn tập hôm nay `[X←V;W]`
      - **1.3.4.3** BE+FE – Dashboard giáo viên và heatmap knowledge point `[Y←W;N]`
      - **1.3.4.4** BE+FE – Dashboard phụ huynh chỉ đọc `[AT←AS;W]`
    - **1.3.5** Module AI Tutor
      - **1.3.5.1** AI – FastAPI service, provider adapter, prompts, Answer Guard, validator `[Z←J;K]`
      - **1.3.5.2** BE – AI Integration: Context Bundle, fallback, lưu hội thoại `[AA←Z;U]`
      - **1.3.5.3** FE – Panel AI Tutor gợi ý 3 bậc `[AB←AA;V]`
    - **1.3.6** AI Development Assistant
      - **1.3.6.1** Agent core, repository indexer và công cụ chỉ đọc `[AC←J;K]`
      - **1.3.6.2** Policy Engine, Human Approval và Audit Log `[AD←AC]`
    - **1.3.7** Tích hợp hệ thống
      - **1.3.7.1** Tích hợp E2E trên môi trường demo/staging `[AE←AB;X;Y;Q;M;AD;AM;AT]`
  - **1.4** Kiểm thử và chấp nhận
    - **1.4.1** Chuẩn bị kiểm thử
      - **1.4.1.1** Test plan và test case lõi (Auth, Scoring, Versioning, Security) `[AF←D;F]`
      - **1.4.1.2** Bộ đánh giá AI: golden set và bộ tấn công lộ đáp án `[AG←E;J]`
    - **1.4.2** Thực thi kiểm thử
      - **1.4.2.1** Thực thi unit, integration, E2E Playwright và hồi quy `[AH←AE;AF]`
      - **1.4.2.2** Kiểm thử bảo mật RBAC/IDOR và hiệu năng `[AI←AE;L]`
      - **1.4.2.3** Chạy đánh giá AI và chốt mô hình chính thức `[AJ←AE;AG]`
    - **1.4.3** UAT và chấp nhận người dùng
      - **1.4.3.1** Chuẩn bị kịch bản/dữ liệu UAT và tổ chức phiên UAT `[AK←AH;AI;AJ]`
      - **1.4.3.2** UAT sign-off và sửa lỗi ưu tiên `[AL←AK]`
  - **1.5** Chuyển đổi và triển khai
    - **1.5.1** Dữ liệu học liệu
      - **1.5.1.1** Biên soạn và nhập học liệu Unit 1–2 (seed) `[AM←P;S]`
      - **1.5.1.2** Dry-run phát hành phiên bản B và đối soát lịch sử `[AN←AM;O]`
    - **1.5.2** Triển khai bản demo
      - **1.5.2.1** Kế hoạch triển khai và phương án dự phòng `[AO←AL]`
      - **1.5.2.2** Triển khai v1.0.0, smoke test và gắn tag phát hành `[AP←AO;AN;AQ]`
  - **1.6** Bàn giao và bảo hành
    - **1.6.1** Tài liệu và báo cáo
      - **1.6.1.1** Hướng dẫn cài đặt, hướng dẫn sử dụng, runbook demo `[AQ←AL]`
      - **1.6.1.2** Báo cáo đồ án, slide và diễn tập bảo vệ `[AR←AP]`
    - **1.6.2** Hỗ trợ sau bảo vệ và chuyển giao *(LOE)*

**Thống kê:** Tổng số Work Package (nút lá): 48. Trong đó leaf có ScheduleID (mạng lịch): 44 (A…AR); LOE không có ScheduleID: 4. Control Account: 22. Summary gốc: 1. Theo quy ước của bài: số liệu DurationDays và EffortPersonDays chỉ lưu trong WBS.csv, không trình bày trong báo cáo phạm vi này.

### Ma trận phụ thuộc phạm vi (ScheduleID trên nút lá)

Chuỗi chính: **Khởi tạo → Phân tích → SRS → Scope Baseline (F) → Thiết kế → Skeleton (K) → Sprint 1–3 → Tích hợp (AE) → Kiểm thử → UAT → Triển khai → Báo cáo**.

| WBS | SID | Work Package | OwnerRole | Pred (FS) | Phiên bản |
|---|---|---|---|---|---|
| 1.1.1 | A | Khởi tạo và lập kế hoạch dự án | Project Manager | — | v0.1 |
| 1.2.1.1 | B | Phân tích đối thủ và phỏng vấn giáo viên tiếng Anh | Business Analyst | A | v0.1 |
| 1.2.1.2 | C | Phân tích chương trình Global Success 6 và knowledge points | Business Analyst | B | v0.1 |
| 1.2.2.1 | D | SRS và Use case phân hệ HS / GV / Parent / Admin | Business Analyst | C | v0.2 |
| 1.2.2.2 | E | Đặc tả AI Tutor và AI Development Assistant | AI Engineer | C | v0.2 |
| 1.2.2.3 | F | Duyệt AC, MoSCoW và phê duyệt Scope Baseline | Project Manager | D;E | v0.2 |
| 1.2.3.1 | G | Thiết kế CSDL và Curriculum Versioning | Database Designer | F | v0.3 |
| 1.2.3.2 | H | Thiết kế UI/UX wireframe và prototype | UI/UX Designer | F | v0.3 |
| 1.2.3.3 | I | Thiết kế kiến trúc C4, ADR và API specification | Solution Architect | F | v0.3 |
| 1.2.3.4 | J | PoC Ollama và chọn mô hình ứng viên | AI Engineer | I | v0.3 |
| 1.2.3.5 | K | Khởi tạo repo, Prisma migration, skeleton FE/BE/AI và CI | Backend Developer | G;I | v0.4 |
| 1.3.1.1 | L | BE – Auth JWT/refresh, RBAC và audit log | Backend Developer | K | v0.5 |
| 1.3.1.2 | M | FE – Đăng nhập, layout theo vai trò, quản lý người dùng | Frontend Developer | H;L | v0.5 |
| 1.3.1.3 | N | BE+FE – Lớp học, thành viên, phân công GV, nhập CSV | Developer | L | v0.5 |
| 1.3.1.4 | AS | BE – Xác minh liên kết phụ huynh–học sinh | Backend Developer | L;N | v0.5 |
| 1.3.2.1 | O | BE – Textbook, Version, Unit, Lesson; clone/validate/publish | Backend Developer | K;G | v0.5 |
| 1.3.2.2 | P | BE – Từ vựng, knowledge point, learning resources | Backend Developer | O | v0.5 |
| 1.3.2.3 | Q | FE – Admin quản lý nội dung và phiên bản | Frontend Developer | H;O | v0.5 |
| 1.3.2.4 | R | FE – Bản đồ Unit và màn học Lesson cho HS | Frontend Developer | H;P | v0.5 |
| 1.3.3.1 | S | BE – Exercise/Question/Option và template sinh bài từ vựng | Backend Developer | P | v0.7 |
| 1.3.3.2 | T | BE – Quiz attempt: bắt đầu, lưu tạm, nộp bài | Backend Developer | S;N | v0.7 |
| 1.3.3.3 | U | BE – Scoring 5 loại câu hỏi | Backend Developer | T | v0.7 |
| 1.3.3.4 | V | FE – Màn làm bài và kết quả | Frontend Developer | R;T | v0.7 |
| 1.3.4.1 | W | BE – Progress, Leitner, streak lớp, Proactive Help Rule | Backend Developer | U | v0.7 |
| 1.3.4.2 | X | FE – Dashboard học sinh và ôn tập hôm nay | Frontend Developer | V;W | v0.7 |
| 1.3.4.3 | Y | BE+FE – Dashboard giáo viên và heatmap knowledge point | Developer | W;N | v0.7 |
| 1.3.4.4 | AT | BE+FE – Dashboard phụ huynh chỉ đọc | Developer | AS;W | v0.7 |
| 1.3.5.1 | Z | AI – FastAPI service, provider adapter, prompts, Answer Guard, validator | AI Engineer | J;K | v0.9 |
| 1.3.5.2 | AA | BE – AI Integration: Context Bundle, fallback, lưu hội thoại | Backend Developer | Z;U | v0.9 |
| 1.3.5.3 | AB | FE – Panel AI Tutor gợi ý 3 bậc | Frontend Developer | AA;V | v0.9 |
| 1.3.6.1 | AC | Agent core, repository indexer và công cụ chỉ đọc | AI Engineer | J;K | v0.9 |
| 1.3.6.2 | AD | Policy Engine, Human Approval và Audit Log | AI Engineer | AC | v0.9 |
| 1.3.7.1 | AE | Tích hợp E2E trên môi trường demo/staging | Tech Lead | AB;X;Y;Q;M;AD;AM;AT | v1.0-rc |
| 1.4.1.1 | AF | Test plan và test case lõi (Auth, Scoring, Versioning, Security) | QA Engineer | D;F | v0.3 |
| 1.4.1.2 | AG | Bộ đánh giá AI: golden set và bộ tấn công lộ đáp án | QA Engineer | E;J | v0.3 |
| 1.4.2.1 | AH | Thực thi unit, integration, E2E Playwright và hồi quy | QA Engineer | AE;AF | v1.0-rc |
| 1.4.2.2 | AI | Kiểm thử bảo mật RBAC/IDOR và hiệu năng | QA Engineer | AE;L | v1.0-rc |
| 1.4.2.3 | AJ | Chạy đánh giá AI và chốt mô hình chính thức | AI Engineer | AE;AG | v1.0-rc |
| 1.4.3.1 | AK | Chuẩn bị kịch bản/dữ liệu UAT và tổ chức phiên UAT | Business Analyst | AH;AI;AJ | v1.0-rc |
| 1.4.3.2 | AL | UAT sign-off và sửa lỗi ưu tiên | Product Owner | AK | v1.0-rc |
| 1.5.1.1 | AM | Biên soạn và nhập học liệu Unit 1–2 (seed) | Content Editor | P;S | v0.7 |
| 1.5.1.2 | AN | Dry-run phát hành phiên bản B và đối soát lịch sử | Backend Developer | AM;O | v0.7 |
| 1.5.2.1 | AO | Kế hoạch triển khai và phương án dự phòng | Deployment Lead | AL | v1.0 |
| 1.5.2.2 | AP | Triển khai v1.0.0, smoke test và gắn tag phát hành | Deployment Lead | AO;AN;AQ | v1.0 |
| 1.6.1.1 | AQ | Hướng dẫn cài đặt, hướng dẫn sử dụng, runbook demo | Technical Writer | AL | v1.0 |
| 1.6.1.2 | AR | Báo cáo đồ án, slide và diễn tập bảo vệ | Project Manager | AP | v1.0 |

Ví dụ chuỗi phụ thuộc lõi: **O** BE phiên bản học liệu → **P** từ vựng/knowledge point → **S** câu hỏi → **T** attempt → **U** Scoring → **AA** AI Integration → **AB** panel AI → **AE** tích hợp E2E → **AH** kiểm thử → **AK/AL** UAT → **AO/AP** triển khai v1.0.0.

## 4.4. WBS Dictionary (10 Work Package quan trọng)

### WP 1.1.1 / A — Khởi tạo và lập kế hoạch dự án
| Trường | Nội dung |
|---|---|
| Sản phẩm bàn giao | Charter BT01 v1.0, RACI, quy ước repo |
| Mô tả công việc | Kick-off với GVHD, tạo repo + board, thống nhất Hybrid, lịch họp |
| Owner | Project Manager |
| Tiêu chí nghiệm thu | GVHD duyệt Charter; 3 thành viên xác nhận RACI |
| Phụ thuộc | Điểm bắt đầu; là Pred của B |

### WP 1.2.2.3 / F — Duyệt AC, MoSCoW và phê duyệt Scope Baseline
| Trường | Nội dung |
|---|---|
| Sản phẩm bàn giao | DOC-005 + WBS.csv **v1.0 (Baseline)** |
| Mô tả công việc | Họp PO/GVHD chốt Must/Should/Could, Out-of-scope; ký duyệt |
| Owner | Project Manager |
| Tiêu chí nghiệm thu | GVHD phê duyệt; mọi thay đổi sau đó phải qua CR |
| Phụ thuộc | Sau D (SRS) và E (đặc tả AI) — **cổng Baseline phạm vi** |

### WP 1.2.3.1 / G — Thiết kế CSDL và Curriculum Versioning
| Trường | Nội dung |
|---|---|
| Sản phẩm bàn giao | DB-001 ERD, DB-002 Data Dictionary, ADR-002 |
| Mô tả công việc | 4 nhóm bảng, `stable_key`, vòng đời DRAFT/PUBLISHED/ARCHIVED, index |
| Owner | Database Designer |
| Tiêu chí nghiệm thu | Review đạt; mọi FK có ràng buộc; kịch bản đổi phiên bản không mất lịch sử |
| Phụ thuộc | Sau F |

### WP 1.2.3.5 / K — Khởi tạo repo, migration, skeleton và CI (Walking Skeleton)
| Trường | Nội dung |
|---|---|
| Sản phẩm bàn giao | Repo chạy được 4 thành phần, CI xanh, tag `v0.4.0` |
| Mô tả công việc | Cấu trúc thư mục C_APPLICATION_SOURCE, migration đầu, `/health` cho BE và AI, FE gọi BE |
| Owner | Backend Developer |
| Tiêu chí nghiệm thu | `npm test`, `pytest` chạy trong CI; FE hiển thị trạng thái BE + AI |
| Phụ thuộc | Sau G và I — tránh Big-Bang Integration |

### WP 1.3.2.1 / O — BE phiên bản học liệu (clone / validate / publish)
| Trường | Nội dung |
|---|---|
| Sản phẩm bàn giao | Module Curriculum với vòng đời phiên bản |
| Mô tả công việc | CRUD trên DRAFT, clone sâu giữ stable_key, validate, publish bất biến, gán lớp |
| Owner | Backend Developer |
| Tiêu chí nghiệm thu | TC-VER-01..04 pass; sửa nội dung PUBLISHED trả 409 |
| Phụ thuộc | Sau K và G |

### WP 1.3.3.3 / U — BE Scoring 5 loại câu hỏi
| Trường | Nội dung |
|---|---|
| Sản phẩm bàn giao | Module Scoring |
| Mô tả công việc | Chấm phía máy chủ, chuẩn hóa đáp án điền từ, transaction cùng Progress |
| Owner | Backend Developer |
| Tiêu chí nghiệm thu | TC-SCO-01..05 pass; coverage ≥ 80%; từ chối `isCorrect` từ client |
| Phụ thuộc | Sau T |

### WP 1.3.5.1 / Z — AI Service (FastAPI, provider, Answer Guard)
| Trường | Nội dung |
|---|---|
| Sản phẩm bàn giao | `ai-service` với 5 chế độ trả lời |
| Mô tả công việc | Provider Adapter Ollama/Mock, prompt có version, lọc đầu vào, validator đầu ra |
| Owner | AI Engineer |
| Tiêu chí nghiệm thu | pytest pass với MockProvider; TC-AI-02 pass |
| Phụ thuộc | Sau J (PoC) và K |

### WP 1.3.6.2 / AD — Policy Engine, Human Approval, Audit Log
| Trường | Nội dung |
|---|---|
| Sản phẩm bàn giao | Lớp an toàn của AI Dev Assistant |
| Mô tả công việc | Đánh giá allow/ask/deny theo policy.yaml, duyệt từng diff, log JSONL chuỗi băm |
| Owner | AI Engineer |
| Tiêu chí nghiệm thu | TC-DEV-01..04 pass |
| Phụ thuộc | Sau AC |

### WP 1.4.2.1 / AH — Thực thi kiểm thử chức năng, E2E và hồi quy
| Trường | Nội dung |
|---|---|
| Sản phẩm bàn giao | Báo cáo test, defect log |
| Mô tả công việc | Vitest, pytest, Playwright E2E 4 vai trò, hồi quy sau sửa lỗi |
| Owner | QA Engineer |
| Tiêu chí nghiệm thu | ≥ 95% test Must pass; 0 Critical; coverage lõi ≥ 70% |
| Phụ thuộc | Sau AE và AF |

### WP 1.5.2.2 / AP — Triển khai v1.0.0, smoke test, tag phát hành
| Trường | Nội dung |
|---|---|
| Sản phẩm bàn giao | Bản `v1.0.0` trên máy demo + GitHub Release |
| Mô tả công việc | Cài đặt sạch, seed, smoke test, gắn tag, release note |
| Owner | Deployment Lead |
| Tiêu chí nghiệm thu | Smoke Must pass; rollback về `v1.0.0-rc.N` đã diễn tập |
| Phụ thuộc | Sau AO, AN, AQ |

## 4.5. Quy tắc 100%

Công việc của mỗi nút cha được phân rã hết thành các nút con, không thiếu, không trùng. Nút Summary/ControlAccount chỉ tổng hợp, không mang việc riêng. WBS chỉ chứa In-Scope; mọi hạng mục ở §4.1.6 nếu muốn làm phải đi qua **Change Request** ([CR_TEMPLATE](templates/CR_TEMPLATE.md)) và được xếp vào một phiên bản trong [VER-001](VER-001_VERSION_ARCHITECTURE.md). Mỗi Work Package lá có đúng **một OwnerRole**, kích thước nằm trong ngưỡng 8/80 giờ. `EffortPersonDays` được cộng dồn lên nút cha; `DurationDays` **không** cộng dồn vì nhiều gói chạy song song.

> Khi GVHD phê duyệt: đổi phiên bản tài liệu này và WBS.csv thành **v1.0 (Scope Baseline)**, gắn tag Git `baseline/scope-v1.0`, ghi vào CHANGE_LOG.
