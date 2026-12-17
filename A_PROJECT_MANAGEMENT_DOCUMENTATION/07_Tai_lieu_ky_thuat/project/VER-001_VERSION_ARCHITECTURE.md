# VER-001 — Kiến trúc phiên bản và lộ trình nâng cấp

| Thuộc tính | Giá trị |
|---|---|
| Phiên bản tài liệu | v0.2 — cập nhật lộ trình Parent/Guardian; chờ nhóm/GVHD duyệt · 2026-12-05 |
| Căn cứ | Baseline_README và WBS_README của GVHD (MAN104); [DOC-001](DOC-001_BT01_KHOI_TAO_DU_AN.md); [DOC-005 + WBS.csv](DOC-005_BT02_SCOPE_BASELINE.md); [ADR-001..007](../architecture/adr/README.md) |
| Mục đích | Mỗi phiên bản là một **bậc thang**: chạy được, kiểm chứng được, được duyệt, rồi mới nâng tiếp — không "big bang" |

---

## 1. Sáu trục phiên bản — đừng nhầm lẫn

Một đồ án có nhiều thứ cùng gọi là "phiên bản". LinguaFlow tách chúng thành 6 trục độc lập:

| # | Trục | Ví dụ | Ai tăng | Quy tắc |
|---|---|---|---|---|
| 1 | **Tài liệu / Baseline** (QLDA) | Charter `v0.1` → `v1.0` (Baseline) → `v1.1` | PM sau khi GVHD duyệt hoặc CR được duyệt | `v0.x` = nháp; `v1.0` = Baseline đã phê duyệt; mỗi CR được duyệt tăng số phụ (`v1.1`) — theo PM Toolchain trong Baseline_README §6 |
| 2 | **Phần mềm** (release) | `v0.4.0`, `v1.0.0-rc.1`, `v1.0.0`, `v1.1.0` | Tech Lead khi qua cổng | **SemVer**: MAJOR khi phá tương thích API/dữ liệu; MINOR khi thêm tính năng; PATCH khi sửa lỗi |
| 3 | **Học liệu** (curriculum) | Global Success 6 — phiên bản `A`, `B`, `A.1` | Admin trên giao diện | Độc lập với phần mềm; bất biến sau Publish ([ADR-002](../architecture/adr/ADR-002_curriculum-versioning.md)) |
| 4 | **API** | `/api/v1`, sau này `/api/v2` | Backend | Chỉ tăng khi phá tương thích; giữ song song bản cũ ≥ 1 phiên bản MINOR |
| 5 | **Lược đồ CSDL** | Prisma migration `20261215_add_class_streaks` | Backend | Chỉ thêm migration mới, không sửa migration đã chạy; thay đổi phá vỡ dùng *expand → migrate → contract* |
| 6 | **AI** (prompt + mô hình) | `hint_v1` → `hint_v2`; mô hình 3B → 4B | AI Engineer | Chỉ đổi khi bộ [AI-003](../../../E_TESTING_QUALITY_ASSURANCE/ai-evaluation/AI-003_AI_EVALUATION_PLAN.md) cho kết quả không kém hơn; `ai_messages` lưu `prompt_version`, `model` |

> Câu hỏi hay gặp khi bảo vệ: *"Sách đổi thì phần mềm có phải lên phiên bản không?"* — **Không.** Sách đổi là trục 3 (Admin tạo phiên bản học liệu B), phần mềm vẫn là `v1.0.0`.

## 2. Lộ trình phiên bản phần mềm

### 2.1. Trong MVP (10 tuần) — gắn với WBS.csv

| Phiên bản | Tuần | Tên bậc | Work Package (ScheduleID) | Kiến trúc có thêm gì | Cổng (Gate) để lên bậc tiếp | Tag Git |
|---|---|---|---|---|---|---|
| **v0.1** | 1 | Khởi tạo | A, B, C | Chưa có mã — chỉ Charter, phân tích đối thủ, cây chương trình | GVHD duyệt BT01 → Charter `v1.0` | `baseline/charter-v1.0` |
| **v0.2** | 1–2 | Scope Baseline | D, E, F | SRS, đặc tả AI | GVHD duyệt BT02 + WBS → Scope Baseline `v1.0` | `baseline/scope-v1.0` |
| **v0.3** | 2–3 | Design Baseline | G, H, I, J, AF, AG | ERD, C4, ADR, API, prototype UI, PoC Ollama, test plan | Nhóm review thiết kế; PoC AI đạt ≤ 15 s | `baseline/design-v1.0` |
| **v0.4** | 3 | Walking Skeleton | K | FE ↔ BE ↔ DB ↔ AI Service chạy `/health`, CI | CI xanh; demo 4 container gọi được nhau | `v0.4.0` |
| **v0.5** | 4–5 | Sprint 1 — Nền tảng học | L, M, N, O, P, Q, R, AS | Auth/RBAC 4 vai trò, xác minh Parent–Student, lớp, **Curriculum Versioning**, nội dung Lesson | Demo sprint với PO; TC-VER, TC-SEC-01/03/06/08 pass | `v0.5.0` |
| **v0.7** | 6–7 | Sprint 2 — Luyện tập và chấm điểm | S, T, U, V, W, X, Y, AM, AN, AT | Exercise/Quiz/**Scoring**, Progress, dashboard HS/GV/Parent, học liệu Unit 1–2, diễn tập phiên bản B | Demo sprint; TC-SCO pass; Parent chỉ xem HS đã xác minh; dry-run phiên bản B giữ nguyên lịch sử | `v0.7.0` |
| **v0.9** | 7–8 | Sprint 3 — AI | Z, AA, AB, AC, AD | **AI Tutor** + **AI Dev Assistant** | Demo sprint; tắt AI hệ thống vẫn chạy; TC-AI, TC-DEV pass | `v0.9.0` |
| **v1.0-rc** | 9 | Feature freeze + Kiểm thử + UAT | AE, AH, AI, AJ, AK, AL | Không thêm tính năng; chỉ sửa lỗi | 0 Critical; UAT ≥ 90% Must; biên bản ký | `v1.0.0-rc.1`, `rc.2`… |
| **v1.0** | 10 | Phát hành MVP + Bảo vệ | AO, AP, AQ, AR | Bản demo ổn định, tài liệu đầy đủ | Smoke pass; GVHD chấp nhận | `v1.0.0` |

```mermaid
gantt
    title LinguaFlow — phiên bản theo tuần (ước lượng sơ bộ, chưa phải Baseline lịch)
    dateFormat  YYYY-MM-DD
    axisFormat  T%W
    section Baseline (Predictive)
    v0.1 Khởi tạo            :a1, 2026-12-07, 5d
    v0.2 Scope Baseline      :a2, after a1, 4d
    v0.3 Design Baseline     :a3, after a2, 5d
    v0.4 Walking Skeleton    :a4, after a3, 3d
    section Sprint (Agile)
    v0.5 Sprint 1 Nền tảng   :s1, after a4, 10d
    v0.7 Sprint 2 Chấm điểm  :s2, after s1, 8d
    v0.9 Sprint 3 AI         :s3, after s2, 6d
    section Bàn giao (Predictive)
    v1.0-rc Kiểm thử + UAT   :r1, after s3, 5d
    v1.0 Phát hành + Bảo vệ  :r2, after r1, 4d
```
> Ngày bắt đầu `2026-12-07` chỉ là giả định để vẽ; nhóm thay bằng ngày kick-off thật. Lịch chính thức (CPM, cân bằng tài nguyên) lập ở bài tiếp theo từ WBS.csv.

### 2.2. Sau MVP — nâng cấp từng phiên bản (Out-of-scope hiện tại, chỉ là định hướng)

| Phiên bản | Chủ đề | Nội dung chính | Thay đổi kiến trúc | Loại nâng cấp |
|---|---|---|---|---|
| **v1.1** | Hoàn thiện | Should/Could còn lại (giao bài có hạn nộp, CSV nâng cao), sửa lỗi sau bảo vệ | Không đổi kiến trúc | MINOR |
| **v1.2** | Học liệu đầy đủ | Nhập đủ 12 Unit + 4 Review | Không đổi; thêm công cụ nhập hàng loạt | MINOR |
| **v2.0** | Kỹ năng nói & di động | Phát âm (Web Speech API / Whisper local), PWA cài trên điện thoại | Thêm `speech` module trong AI Service; Service Worker ở FE | MINOR nếu API cũ giữ nguyên |
| **v2.1** | AI thông minh hơn | RAG bằng embedding + `pgvector`; HLR thay Leitner ([ADR-006](../architecture/adr/ADR-006_leitner-before-hlr.md)) | Thêm bảng embedding; `ReviewScheduler` đổi cài đặt | MINOR |
| **v2.2** | Nhiều khối lớp | Lớp 7, 8, 9 (cùng bộ Global Success) | Chỉ thêm `textbooks` + phiên bản học liệu — **không đổi schema** vì đã có `textbooks.grade` | MINOR |
| **v3.0** | Hệ sinh thái | Nhiều môn, nhiều trường (multi-tenant), đăng nhập SSO trường học | Thêm `organizations`, `subjects`; có thể tách AI Service/Analytics thành service độc lập | **MAJOR** (đổi quyền, đổi API) |

## 3. Kiến trúc qua từng bậc

```mermaid
flowchart LR
    subgraph V04["v0.4 Skeleton"]
        a1[FE] --> a2[BE /health] --> a3[(DB)]
        a2 --> a4[AI /health]
    end
    subgraph V10["v1.0 MVP — Modular Monolith"]
        b1[FE React] --> b2["BE: Auth · Class · Curriculum(versioned)<br/>Exercise · Quiz · Scoring · Progress<br/>Teacher · Admin · AI Integration"]
        b2 --> b3[(PostgreSQL)]
        b2 --> b4[AI Service] --> b5[[Ollama]]
        b6[lf-dev CLI] --> b5
    end
    subgraph V2["v2.x — Mở rộng trong cùng kiến trúc"]
        c1[FE + PWA] --> c2[BE + module mới]
        c2 --> c3[(PostgreSQL + pgvector)]
        c2 --> c4["AI Service<br/>+ speech + RAG"]
    end
    subgraph V3["v3.0 — Tách khi cần"]
        d1[FE đa tenant] --> d0[API Gateway]
        d0 --> d2[Core Learning]
        d0 --> d4[AI Platform]
        d0 --> d5[Analytics]
        d2 --> d3[(DB theo tenant)]
    end
    V04 ==> V10 ==> V2 ==> V3
```

**Nguyên tắc:** Đi từ trái sang phải chỉ khi có lý do đo được. Modular Monolith của v1.0 đã chia ranh giới module rõ ([ARC-003](../architecture/ARC-003_COMPONENT.md)), nên ở v3.0 có thể tách module thành service mà không viết lại — đúng con đường Duolingo/Quizlet đã đi ([ARC-000](../architecture/ARC-000_COMPETITOR_ARCHITECTURE_STUDY.md)).

### 3.1. Điểm mở rộng đã cài sẵn trong v1.0 (để nâng cấp không phải đập đi)

| Điểm mở rộng | Có sẵn ở v1.0 | Phục vụ phiên bản |
|---|---|---|
| `textbooks.grade`, `textbooks.code` | ✅ | v2.2 nhiều khối lớp |
| `curriculum_versions` + `stable_key` | ✅ | Mọi lần sách đổi |
| `skill`, `cefr_level` trên exercise | ✅ | v2.0 kỹ năng nói, báo cáo theo kỹ năng |
| `LLMProvider` interface | ✅ | Đổi mô hình, thêm nhà cung cấp |
| `ReviewScheduler` interface | ✅ | v2.1 HLR |
| API có tiền tố `/api/v1` | ✅ | v3.0 `/api/v2` chạy song song |
| `question_attempts` lưu đủ đặc trưng | ✅ | v2.1 huấn luyện HLR |
| Cột `subject`, bảng `organizations` | ❌ cố ý chưa làm (YAGNI) | v3.0 thêm bằng expand → migrate → contract |

## 4. Quy tắc nâng cấp an toàn

### 4.1. Nhánh và tag (Git)
```
main ──●───────────●─────────────●──────────►  (chỉ nhận merge từ release/*, hotfix/*; mỗi merge = 1 tag)
        \         / \           /
develop  ●──●──●─●───●──●──●───●──────────►   (tích hợp hằng ngày, CI bắt buộc xanh)
            \  /        \ /
feature/*    ●●          ●●                    (mỗi WP một nhánh: feature/U-scoring)
release/1.0.0 ─────────────●──●  (chỉ sửa lỗi, tag rc.N)
hotfix/1.0.1  ──────────────────●  (sửa lỗi gấp trên main)
```
- Tên nhánh gắn ScheduleID trong WBS: `feature/U-scoring`, `feature/Z-ai-service` → truy vết WBS ↔ mã.
- PR bắt buộc 1 người duyệt, CI xanh, mô tả liên kết Issue.
- Tag baseline tài liệu: `baseline/<loại>-v1.0`; tag phần mềm: `vMAJOR.MINOR.PATCH`.

### 4.2. Cơ sở dữ liệu
1. Không sửa migration đã merge vào `develop`.
2. Thay đổi phá vỡ (đổi tên cột, tách bảng) làm 3 bước qua ≥ 2 phiên bản: **expand** (thêm cột mới, ghi cả hai) → **migrate** (chép dữ liệu, đọc cột mới) → **contract** (xóa cột cũ).
3. Trước mỗi tag: `prisma migrate deploy` trên DB sạch + DB có dữ liệu phiên bản trước.

### 4.3. API
- Thêm trường mới vào response là tương thích (MINOR). Xóa/đổi nghĩa trường là phá vỡ → `/api/v2`, giữ `/api/v1` ít nhất một phiên bản MINOR, trả header `Deprecation`.

### 4.4. AI
- Đổi prompt hoặc mô hình = PR riêng, kèm kết quả chạy AI-003 trước/sau. Không đạt ngưỡng → không merge.
- Công tắc Admin tắt AI tức thời — phương án quay lui không cần triển khai lại.

### 4.5. Tài liệu (Baseline)
- `v0.x` sửa tự do trong nhóm. Sau `v1.0` (đã duyệt) **mọi thay đổi phạm vi/lịch phải qua CR** ([CR_TEMPLATE](templates/CR_TEMPLATE.md)) → được duyệt thì tăng `v1.1`, ghi [CHANGE_LOG](../../00_Quan_ly_chung/CHANGE_LOG.md).

## 5. Definition of Done cho một phiên bản phần mềm

- [ ] Mọi WP thuộc phiên bản trong WBS.csv đạt AcceptanceCriteria
- [ ] CI xanh: lint, typecheck, Vitest, pytest; E2E Playwright cho luồng đã có
- [ ] Không lỗi Critical/High mở
- [ ] Migration chạy trên DB sạch và DB phiên bản trước
- [ ] Demo cho PO/GVHD, có biên bản
- [ ] Release note (thêm gì, sửa gì, cách nâng cấp, cách quay lui)
- [ ] Tài liệu liên quan cập nhật số phiên bản
- [ ] Tag Git đúng quy ước

## 6. Mẫu release note

```markdown
## LinguaFlow v0.7.0 — Sprint 2: Luyện tập và chấm điểm (YYYY-MM-DD)
WBS: S, T, U, V, W, X, Y, AM, AN
### Thêm
- Quiz 5 loại câu hỏi, Backend chấm điểm (ADR-003)
### Sửa
- ...
### Nâng cấp từ v0.5.0
1. `git checkout v0.7.0` 2. `npx prisma migrate deploy` 3. `npm run seed:unit1-2`
### Quay lui
`git checkout v0.5.0` + khôi phục bản sao DB `backup_v0.5.0.sql`
### Kiểm thử
TC-SCO-01..05 ✅ · TC-VER-01..04 ✅ · coverage Scoring 84%
```
