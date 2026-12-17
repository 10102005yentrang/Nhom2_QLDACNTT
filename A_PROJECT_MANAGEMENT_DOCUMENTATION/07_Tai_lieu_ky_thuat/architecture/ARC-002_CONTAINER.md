# ARC-002 — Container Architecture (C4 mức 2)

| Thuộc tính | Giá trị |
|---|---|
| Phiên bản | v0.2 — bổ sung Parent/Guardian trong giao diện; chờ nhóm/GVHD duyệt · 2026-12-05 |
| Liên quan | [ARC-001](ARC-001_SYSTEM_CONTEXT.md), [ARC-003](ARC-003_COMPONENT.md), [ADR-001](adr/ADR-001_modular-monolith.md), [ADR-004](adr/ADR-004_local-llm-provider-adapter.md) |

## 1. Sơ đồ container

```mermaid
flowchart LR
    U([Trình duyệt<br/>HS / GV / Parent / Admin])

    subgraph APP["C_APPLICATION_SOURCE"]
        FE["<b>Web App</b><br/>React + TypeScript + Tailwind<br/>Vite · cổng 5173"]
        BE["<b>API Server</b> — Modular Monolith<br/>Node.js + Express + TypeScript<br/>Prisma · cổng 4000"]
        AI["<b>AI Service</b><br/>Python + FastAPI · cổng 8000<br/>stateless"]
        DB[("<b>PostgreSQL</b><br/>cổng 5432")]
    end
    OL[["<b>Ollama</b><br/>cổng 11434"]]

    subgraph DEVTOOLS["B_AI_ASSISTANT"]
        DA["<b>lf-dev CLI</b><br/>Python · Policy Engine · Audit Log"]
    end

    U -->|HTTPS JSON| FE
    FE -->|REST /api/v1, JWT| BE
    BE -->|Prisma| DB
    BE -->|REST /v1/tutor/*, khóa nội bộ| AI
    AI -->|HTTP| OL
    DA -->|HTTP| OL
```

## 2. Trách nhiệm từng container

| Container | Trách nhiệm | **Không** được làm | Người phụ trách chính |
|---|---|---|---|
| Web App | Giao diện, điều hướng theo vai trò, gọi API | Tự quyết định quyền; tự chấm điểm | TV3 Huy (giao diện) + TV2 Hậu (logic, tích hợp API) |
| API Server | Xác thực, phân quyền, nghiệp vụ, **chấm điểm**, tiến độ, gọi AI Service | Gọi Ollama trực tiếp | TV2 Hậu |
| PostgreSQL | Nguồn sự thật duy nhất | — | TV2 Hậu |
| AI Service | Dựng prompt, Answer Guard lớp 2, gọi LLM, kiểm tra đầu ra | Truy cập DB; quyết định điểm; nhận tên/email HS | TV2 Hậu (TV3 Huy kiểm thử AI-003) |
| Ollama | Chạy mô hình local | — | TV2 Hậu |
| lf-dev CLI | Đọc/giải thích mã, đề xuất patch, đề xuất test | Ghi file khi chưa duyệt; đọc `.env`; chạy lệnh ngoài allowlist | TV2 Hậu |

## 3. Vì sao AI Service là container riêng mà phần còn lại là monolith?

| Tiêu chí | Gộp AI vào Node | **Tách AI Service (chọn)** |
|---|---|---|
| Hệ sinh thái AI (tokenizer, eval, pytest) | Yếu | Mạnh (Python) |
| Hệ thống chính chạy khi AI chết | Khó cô lập | Dễ: timeout + fallback |
| Số thứ phải vận hành | 1 | 2 (chấp nhận được) |
| Phân công | AI trộn vào API Server, khó kiểm thử riêng | TV2 làm AI Service như dịch vụ riêng; TV3 kiểm thử độc lập qua hợp đồng API |

## 4. Hợp đồng giữa các container

| Từ → Đến | Giao thức | Xác thực | Timeout | Khi lỗi |
|---|---|---|---|---|
| FE → BE | REST JSON `/api/v1` | JWT access token (15 phút) + refresh cookie httpOnly | 10 s | Hiển thị lỗi thân thiện |
| BE → AI | REST JSON `/v1/tutor/*` | Header `X-Internal-Key` (từ `.env`) | 20 s | Trả giải thích tĩnh từ `knowledge_points.explanation_vi` |
| AI → Ollama | HTTP API Ollama | Chỉ localhost | 18 s | Báo lỗi cho BE, BE dùng fallback |

Chi tiết endpoint: [API-001](API-001_API_SPEC.md).

## 5. Môi trường chạy

| Môi trường | Cách chạy |
|---|---|
| Dev (laptop từng thành viên) | PostgreSQL qua Docker hoặc cài trực tiếp; FE/BE/AI chạy `npm run dev` / `uvicorn --reload` |
| Demo bảo vệ | Một laptop chạy đủ 5 tiến trình; kịch bản dự phòng khi tắt AI — xem [F_DEPLOYMENT_AND_OPERATIONS](../../../F_DEPLOYMENT_AND_OPERATIONS/README.md) |
