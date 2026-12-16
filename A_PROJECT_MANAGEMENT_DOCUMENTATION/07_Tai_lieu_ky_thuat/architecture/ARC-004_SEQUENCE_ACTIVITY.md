# ARC-004 — Sequence & Activity Diagrams

| Thuộc tính | Giá trị |
|---|---|
| Phiên bản | v0.1 — 2026-12-01 |
| Liên quan | [DOC-004 Use Cases](../requirements/USE_CASES.md), [API-001](API-001_API_SPEC.md) |

## SD-01 — Làm bài Quiz và chấm điểm ở Backend (UC-S05)

```mermaid
sequenceDiagram
    actor HS as Học sinh
    participant FE as Web App
    participant BE as API Server
    participant SC as Scoring
    participant PR as Progress
    participant DB as PostgreSQL

    HS->>FE: Bấm "Bắt đầu" bài Quiz
    FE->>BE: POST /quizzes/{id}/attempts
    BE->>DB: tạo quiz_attempts (status=IN_PROGRESS, curriculum_version_id)
    BE-->>FE: attemptId + câu hỏi (KHÔNG kèm đáp án đúng)
    loop Mỗi câu
        HS->>FE: Chọn / nhập câu trả lời
        FE->>BE: PUT /attempts/{id}/answers/{questionId} {response}
        BE->>DB: lưu response (chưa chấm)
    end
    HS->>FE: Nộp bài
    FE->>BE: POST /attempts/{id}/submit
    BE->>SC: score(attempt)
    SC->>DB: đọc đáp án đúng, ghi is_correct, score
    SC->>PR: onAttemptScored(attempt)
    PR->>DB: cập nhật student_progress, vocabulary_reviews, class_streaks
    PR-->>BE: proactiveHints[] (knowledge point sai ≥ 2 lần)
    BE-->>FE: điểm, từng câu đúng/sai, gợi ý mở AI
```

> Frontend gửi `response`, **không bao giờ** gửi `isCorrect` ([ADR-003](adr/ADR-003_server-side-scoring.md)).

## SD-02 — Hỏi AI Tutor khi đang làm bài (UC-S07)

```mermaid
sequenceDiagram
    actor HS as Học sinh
    participant FE as Web App
    participant BE as API Server (AI Integration)
    participant AI as AI Service
    participant OL as Ollama

    HS->>FE: Bấm "Gợi ý 1" tại câu 3
    FE->>BE: POST /ai/tutor/hint {attemptId, questionId, level:1}
    BE->>BE: kiểm tra quyền sở hữu attempt (chống IDOR)
    BE->>BE: dựng Context Bundle — attempt chưa nộp ⇒ BỎ correct_answer
    BE->>AI: POST /v1/tutor/hint {bundle, studentRef: "s_7f3a"}
    AI->>AI: Answer Guard lớp 2 + lọc prompt injection
    AI->>OL: generate(prompt hint_v1)
    alt Ollama trả lời kịp
        OL-->>AI: văn bản
        AI->>AI: Validator: độ dài, tiếng Việt, không chứa đáp án
        AI-->>BE: {text, mode:"hint1", promptVersion}
    else Timeout / lỗi / không qua Validator
        AI-->>BE: lỗi có mã
        BE->>BE: fallback = knowledge_points.explanation_vi (rút gọn)
    end
    BE->>BE: lưu ai_messages
    BE-->>FE: nội dung gợi ý + nhãn knowledge point
```

## SD-03 — Admin phát hành phiên bản học liệu mới (UC-A04)

```mermaid
sequenceDiagram
    actor AD as Admin
    participant BE as API Server (Curriculum)
    participant DB as PostgreSQL

    AD->>BE: POST /curriculum-versions/{A}/clone {label:"B"}
    BE->>DB: copy units/lessons/exercises/questions sang version B (status=DRAFT), giữ stable_key
    AD->>BE: chỉnh sửa nội dung trên B (A không đổi)
    AD->>BE: POST /curriculum-versions/{B}/publish
    BE->>BE: kiểm tra: mọi exercise có câu hỏi, mọi question có đáp án, có knowledge_point
    BE->>DB: B.status = PUBLISHED, published_at = now (bất biến từ đây)
    AD->>BE: POST /classes/{6A}/curriculum {versionId: B, effectiveFrom}
    BE->>DB: đóng assignment cũ (effective_to), mở assignment mới
    Note over DB: quiz_attempts cũ vẫn trỏ version A ⇒ lịch sử không đổi
```

## AD-01 — Activity: vòng lặp học tập của học sinh

```mermaid
flowchart TD
    A([Mở ứng dụng]) --> B{Có từ vựng đến hạn ôn?}
    B -- Có --> C[Ôn tập Leitner 5 phút]
    B -- Không --> D[Chọn Unit trên bản đồ]
    C --> D
    D --> E[Học Lesson: từ vựng → ngữ pháp]
    E --> F[Làm bài luyện tập]
    F --> G{Sai ≥ 2 lần cùng knowledge point?}
    G -- Có --> H[Thẻ gợi ý: Hỏi AI Tutor?]
    H --> I[Gợi ý 1 → Gợi ý 2]
    I --> F
    G -- Không --> J[Nộp bài Quiz]
    J --> K[Backend chấm, cập nhật tiến độ]
    K --> L[Xem kết quả + Giải thích đầy đủ]
    L --> M{Đạt ≥ 70%?}
    M -- Có --> N[Mở khóa Lesson tiếp, +XP, streak lớp]
    M -- Không --> O[Đề xuất luyện thêm cùng knowledge point]
    O --> F
    N --> P([Kết thúc phiên])
```
