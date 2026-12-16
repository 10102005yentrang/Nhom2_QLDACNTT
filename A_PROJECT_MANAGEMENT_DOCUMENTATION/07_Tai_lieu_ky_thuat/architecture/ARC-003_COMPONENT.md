# ARC-003 — Component Architecture (C4 mức 3)

| Thuộc tính | Giá trị |
|---|---|
| Phiên bản | v0.2 — thêm Parent Links/Dashboard; chờ nhóm/GVHD duyệt · 2026-12-05 |
| Liên quan | [ARC-002](ARC-002_CONTAINER.md), [C_APPLICATION_SOURCE/backend](../../../C_APPLICATION_SOURCE/backend/README.md), [AI-001](../ai/AI-001_AI_TUTOR_ARCHITECTURE.md) |

## 1. API Server — các module

```mermaid
flowchart TB
    subgraph HTTP["Lớp HTTP (chung)"]
        MW["Middleware: requestId · helmet · cors · rateLimit<br/>authenticate (JWT) · authorize (RBAC) · validate (zod) · errorHandler"]
    end

    subgraph CORE["Module nghiệp vụ"]
        AUTH[Auth]
        USER[User]
        ROLE[Role]
        CLASS[Class]
        CUR[Curriculum<br/>+ Versioning]
        LES[Lesson<br/>Vocabulary · Grammar]
        EX[Exercise<br/>Template Engine]
        QZ[Quiz]
        SC[Scoring]
        PR[Progress<br/>Leitner · Proactive Rule]
        TCH[Teacher<br/>Analytics]
        PL[Parent Links<br/>Verification · Revocation]
        PDB[Parent Dashboard<br/>Read-only Progress]
        ADM[Admin<br/>Content Mgmt]
        AIM[AI Integration<br/>Context Bundle · Fallback]
    end

    subgraph INFRA["Hạ tầng"]
        PRISMA[(Prisma Client)]
        AUD[Audit Logger]
        AICL[AI Service Client]
    end

    MW --> CORE
    QZ --> SC
    SC --> PR
    EX --> LES
    LES --> CUR
    TCH --> PR
    PDB --> PL
    PDB --> PR
    PL --> AUD
    ADM --> CUR
    AIM --> LES
    AIM --> QZ
    AIM --> AICL
    CORE --> PRISMA
    ADM --> AUD
    CUR --> AUD
```

### 1.1 Quy tắc phụ thuộc giữa module

1. Mỗi module có cấu trúc `routes → controller → service → repository`. Module khác **chỉ gọi `service` công khai** (file `index.ts` của module), không truy cập repository của nhau.
2. Không phụ thuộc vòng. Hướng phụ thuộc: `Curriculum ← Lesson ← Exercise ← Quiz → Scoring → Progress`.
3. `Scoring` là module duy nhất được ghi `question_attempts.is_correct` và `score`.
4. `AI Integration` chỉ **đọc** dữ liệu qua service của Lesson/Quiz; không ghi điểm.

### 1.2 Bảng trách nhiệm

| Module | Trách nhiệm chính | Bảng dữ liệu sở hữu |
|---|---|---|
| Auth | Đăng ký, đăng nhập, refresh, đăng xuất, đổi mật khẩu | `refresh_tokens` |
| User / Role | Hồ sơ, gán vai trò | `users`, `roles` |
| Class | Lớp, thành viên, phân công GV, gán phiên bản chương trình cho lớp | `classes`, `class_members`, `teacher_assignments`, `class_curriculum_assignments` |
| Parent Links | Tạo/thu hồi quan hệ phụ huynh–HS đã được nhà trường xác minh; kiểm tra phạm vi lớp | `parent_student_links` |
| Parent Dashboard | Đọc tiến độ tổng hợp qua Progress; chỉ cho liên kết ACTIVE | (chỉ đọc) |
| Curriculum | Sách, phiên bản, vòng đời Draft → Published → Archived, clone phiên bản | `textbooks`, `curriculum_versions`, `units` |
| Lesson | Bài học, học liệu, từ vựng, điểm ngữ pháp | `lessons`, `learning_resources`, `vocabulary_items`, `knowledge_points` |
| Exercise | Bài tập; sinh câu hỏi từ template (DOC-003 §3.4) | `exercises`, `questions`, `answer_options` |
| Quiz | Bắt đầu / nộp lượt làm, lịch sử | `quiz_attempts` |
| Scoring | Chấm từng câu theo loại câu hỏi | `question_attempts` |
| Progress | Tiến độ, ôn tập Leitner, streak lớp, Proactive Help Rule | `student_progress`, `vocabulary_reviews`, `class_streaks` |
| Teacher | Tổng hợp theo lớp × điểm kiến thức | (chỉ đọc) |
| Admin | CRUD nội dung trên phiên bản Draft, quản lý người dùng | (qua service) |
| AI Integration | Dựng Context Bundle, gọi AI Service, fallback, lưu hội thoại | `ai_conversations`, `ai_messages` |

## 2. AI Service — các thành phần

```mermaid
flowchart LR
    API["api/<br/>FastAPI routers"] --> SEC["security/<br/>internal key · input filter · PII scrub"]
    SEC --> AG["agents/<br/>TutorAgent: chọn chế độ hint1/hint2/explain/practice"]
    AG --> CTX["context/<br/>Context Builder + Answer Guard"]
    CTX --> RET["retrieval/<br/>tìm học liệu đã duyệt (FTS)"]
    RET --> KN["knowledge/<br/>giải thích chuẩn theo knowledge point"]
    AG --> PRM["prompts/<br/>template có version"]
    AG --> PRV["providers/<br/>Ollama · Mock · OpenAI-compatible"]
    PRV --> VAL["security/validator<br/>độ dài · tiếng Việt · không lộ đáp án"]
    VAL --> EVAL["evaluation/<br/>log để chấm offline"]
```

Chi tiết: [AI-001](../ai/AI-001_AI_TUTOR_ARCHITECTURE.md).

## 3. Web App — tổ chức theo feature

| Feature | Màn hình | Vai trò |
|---|---|---|
| `auth` | Đăng nhập, đăng ký | Tất cả |
| `student-dashboard` | Bản đồ 12 Unit, streak lớp, ôn tập hôm nay | HS |
| `lessons` | Nội dung Lesson, từ vựng, ngữ pháp | HS |
| `exercises` / `quizzes` | Làm bài, kết quả | HS |
| `ai-tutor` | Bảng gợi ý 3 bậc | HS |
| `teacher-dashboard` | Lớp, heatmap, chi tiết HS | GV |
| `parent-dashboard` | Tiến độ tổng hợp và bài học đã hoàn thành của HS đã liên kết | Parent |
| `admin` | Người dùng, sách, phiên bản, nội dung | Admin |

Chi tiết: [C_APPLICATION_SOURCE/frontend](../../../C_APPLICATION_SOURCE/frontend/README.md) và [UX-002](../design/UX-002_WIREFRAMES.md).
