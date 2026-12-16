# ARC-000 — Nghiên cứu kiến trúc hệ thống của đối thủ

| Thuộc tính | Giá trị |
|---|---|
| Dự án | LinguaFlow English Grade 6 (LF-G6-2026) |
| Phiên bản | v0.2 — thêm §7 phương pháp đối chiếu nhiều CLI AI |
| Ngày | 2026-12-09 |
| Bổ sung cho | [DOC-003 Competitor Analysis](../research/COMPETITOR_ANALYSIS.md) (phân tích sản phẩm) |
| Dẫn tới | [ADR-001](adr/ADR-001_modular-monolith.md), [ADR-002](adr/ADR-002_curriculum-versioning.md), [ADR-004](adr/ADR-004_local-llm-provider-adapter.md), [AI-001](../ai/AI-001_AI_TUTOR_ARCHITECTURE.md) |

> DOC-003 trả lời câu hỏi *"đối thủ làm sản phẩm gì?"*. Tài liệu này trả lời *"đối thủ xây hệ thống như thế nào, và nhóm 3 người trong 10 tuần nên lấy gì?"*.
> Nhãn độ tin cậy giữ như DOC-003: **[CB]** công bố chính thức · **[QS]** quan sát · **[SL]** suy luận của nhóm.

---

## 1. Duolingo — từ monolith lên hàng trăm microservice

**[CB] Những gì công ty đã công bố**
- Chạy trên AWS; đã tách monolith thành **hơn 100 microservice** chạy trên Amazon ECS, viết bằng Python và các ngôn ngữ JVM, hạ tầng quản lý bằng Terraform.
- Khi viết lại "engine" sinh bài học bằng Scala, nguyên tắc chính là **bỏ bớt tài nguyên dùng chung**: dữ liệu khóa học (dùng chung cho mọi người học cùng khóa) được **xử lý offline rồi đóng gói thành file lưu trên S3**, thay vì truy vấn cơ sở dữ liệu mỗi lần sinh bài.
- Dùng DynamoDB, RDS, ElastiCache; bổ sung **request tracing** để quan sát khi nhiều service gọi nhau.
- Mô hình ML (nhận dạng giọng nói, chấm tự động) dùng PyTorch.
- Duolingo Max dùng GPT-4 của OpenAI cho *Explain My Answer* và *Roleplay*; **kịch bản Roleplay do chuyên gia con người viết**, prompt ban đầu được căn theo vị trí người học trong khóa; người dùng chấm 👍/👎 cho câu trả lời AI.

**Bài học kiến trúc cho LinguaFlow**

| Duolingo làm | Lý do của họ | LinguaFlow làm gì |
|---|---|---|
| Tách >100 microservice | Hàng chục triệu người dùng, hàng trăm kỹ sư | **Không** làm theo. Dùng *Modular Monolith* ([ADR-001](adr/ADR-001_modular-monolith.md)) — Duolingo cũng bắt đầu từ monolith và chỉ tách khi quy mô bắt buộc |
| Course data xử lý offline, đóng gói bất biến | Giảm truy vấn, an toàn khi nhiều phiên bản khóa học | **Lấy ý tưởng**: phiên bản học liệu khi *Publish* trở thành **bất biến** ([ADR-002](adr/ADR-002_curriculum-versioning.md)) |
| Request tracing | Nhiều service gọi chuỗi | Gắn `X-Request-Id` từ Frontend → Backend → AI Service, ghi log có ID này |
| Kịch bản AI do người viết + căn theo bài | Kiểm soát chất lượng AI | AI Tutor chỉ dùng **học liệu đã duyệt**, prompt luôn có Unit/Lesson hiện tại |
| Feedback 👍/👎 | Đo chất lượng AI | Bảng `ai_messages.feedback` — dữ liệu cho [AI-003](../../../E_TESTING_QUALITY_ASSURANCE/ai-evaluation/AI-003_AI_EVALUATION_PLAN.md) |

## 2. Khan Academy / Khanmigo — AI tutor có "công cụ" xác định

**[CB]**
- Khanmigo chạy trên các mô hình GPT của OpenAI, được tùy biến với các lớp bảo vệ riêng của Khan Academy.
- Prompt viết theo hướng Socratic: đặt câu hỏi dẫn dắt, có thể đưa một bước, **không đưa đáp án**.
- Vì LLM tính toán kém, họ xây **công cụ máy tính / "math agent"** chạy ngầm để kiểm tra phép tính, thay vì tin vào khả năng dự đoán của mô hình.
- Thay đổi AI được kiểm chứng bằng thí nghiệm A/B trên hàng trăm nghìn lượt hội thoại, chỉ triển khai khi xác suất tốt hơn đủ cao và không làm xấu chỉ số bảo vệ.

**Bài học kiến trúc cho LinguaFlow**
1. **Phần đúng/sai do code quyết định, không do LLM** ([ADR-003](adr/ADR-003_server-side-scoring.md)). Tương tự "calculator" của Khanmigo, LinguaFlow có *Scoring Module* xác định đáp án; LLM chỉ **giải thích**.
2. **Guardrail ở tầng hệ thống** (Answer Guard — [ADR-005](adr/ADR-005_answer-guard.md)) vì guardrail chỉ nằm trong prompt đã bị vượt qua khi người dùng hỏi dai (xem DOC-003 §3.2).
3. **Đánh giá có bộ dữ liệu chuẩn** trước khi đổi prompt/model: nhóm không có traffic để A/B, nên thay bằng *golden set* + chấm theo rubric ([AI-003](../../../E_TESTING_QUALITY_ASSURANCE/ai-evaluation/AI-003_AI_EVALUATION_PLAN.md)).

## 3. Quizlet — chuyển dần, dùng dịch vụ có sẵn

**[CB]**
- Chuyển từ nhà cung cấp cũ sang Google Cloud năm 2015; sau đó đưa web service lên Kubernetes (GKE), thay cụm Memcached tự quản bằng dịch vụ có quản lý, dùng BigQuery cho pipeline dữ liệu sự kiện.
- Đội kỹ sư nhỏ, nên một kỹ sư đã dựng pipeline dữ liệu bằng dịch vụ có sẵn thay vì tự xây hệ thống lớn.
- Tách dần từng "mảnh" ra khỏi monolith khi gặp giới hạn mở rộng.

**Bài học:** ưu tiên công cụ có sẵn, miễn phí, đơn giản (PostgreSQL làm mọi thứ trong MVP: dữ liệu, log học tập, cả tìm kiếm văn bản). Thiết kế ranh giới module rõ để *nếu cần* thì tách sau.

## 4. ELSA Speak — engine giọng nói độc quyền

**[CB]** Engine phân tích phát âm riêng, chấm theo từng âm. **[SL]** Cần dữ liệu giọng nói lớn và hạ tầng GPU → ngoài khả năng nhóm. LinguaFlow để phát âm ở giai đoạn mở rộng (DOC-005 §4.1.6).

## 5. Ứng dụng Việt Nam bám SGK

**[QS]** Đa số là app di động/web nội dung, kiến trúc không công bố. Điểm có thể học: tổ chức nội dung theo **Unit → Lesson** đúng như sách, giúp học sinh và giáo viên định vị ngay. LinguaFlow giữ đúng cấu trúc này nhưng thêm **phiên bản chương trình** và **điểm kiến thức**.

## 6. Tổng hợp: kiến trúc tham chiếu → kiến trúc LinguaFlow

```mermaid
flowchart TB
    subgraph REF["Đối thủ (quy mô hàng chục triệu người)"]
        R1[Microservices trên cloud]
        R2[Course data offline, bất biến]
        R3[LLM thương mại GPT-4]
        R4[Tool xác định: calculator]
        R5[A/B test AI]
    end
    subgraph LF["LinguaFlow MVP (3 SV, 10 tuần, laptop 16GB)"]
        L1[Modular Monolith Node/Express]
        L2[Curriculum Version Publish = bất biến]
        L3[Ollama local qua Provider Adapter]
        L4[Scoring Module + Answer Guard]
        L5[Golden set + rubric]
    end
    R1 -.->|thu nhỏ| L1
    R2 -.->|lấy nguyên lý| L2
    R3 -.->|thay bằng miễn phí| L3
    R4 -.->|lấy nguyên lý| L4
    R5 -.->|thay bằng| L5
```

| Quyết định | Ghi lại tại |
|---|---|
| Modular Monolith + AI Service tách riêng | [ADR-001](adr/ADR-001_modular-monolith.md) |
| Phiên bản học liệu bất biến sau Publish | [ADR-002](adr/ADR-002_curriculum-versioning.md) |
| Backend chấm điểm | [ADR-003](adr/ADR-003_server-side-scoring.md) |
| LLM local qua Provider Adapter | [ADR-004](adr/ADR-004_local-llm-provider-adapter.md) |
| Answer Guard | [ADR-005](adr/ADR-005_answer-guard.md) |
| Leitner trước, HLR sau | [ADR-006](adr/ADR-006_leitner-before-hlr.md) |
| Tách AI Tutor và AI Dev Assistant | [ADR-007](adr/ADR-007_separate-ai-systems.md) |

## 7. Phương pháp đối chiếu nhiều CLI AI

Ngày 2026-12-09 nhóm dùng các CLI AI có sẵn trên máy làm "trợ lý nghiên cứu" cho phần đối thủ của AI Dev Assistant ([AI-002 §1](../../../B_AI_ASSISTANT/architecture/AI-002_AI_DEV_ASSISTANT_ARCHITECTURE.md#1-nghiên-cứu-đối-thủ-các-agent-lập-trình)).

**Cách làm**
1. Viết **một câu hỏi chung** (so sánh 8 agent lập trình theo: vòng lặp, quyền/sandbox, quản lý ngữ cảnh, ý tưởng cho nhóm sinh viên), yêu cầu đánh dấu `(?)` chỗ không chắc.
2. Chạy câu hỏi trong **thư mục tạm ngoài repo**, không đính kèm mã nguồn hay dữ liệu dự án, ở chế độ chỉ đọc: `gemini -p`, `copilot -p --deny-tool shell --deny-tool write`, `codex exec -s read-only`, `ollama run qwen2.5:7b`.
3. So sánh chéo câu trả lời, rồi đối chiếu với tài liệu chính thức. Chỉ đưa vào AI-002 những điểm có nguồn [CB] hoặc nhóm tự chạy thử [QS].

**Kết quả**

| CLI | Kết quả | Nhận xét |
|---|---|---|
| Gemini CLI | Trả lời đủ 8 công cụ | Một số điểm **lỗi thời**: mô tả Copilot CLI như bản `gh copilot` đời đầu; cho rằng Claude Code không có sandbox — trái với tài liệu chính thức |
| Copilot CLI | Trả lời đủ, tự gắn `(?)` nhiều chỗ | Kết luận gần trùng Gemini → hai nguồn trùng nhau **không** có nghĩa là đúng |
| Codex CLI | Không chạy được | Hết hạn mức sử dụng của tài khoản |
| Ollama `qwen2.5:7b` | Trả lời chung chung, **bịa chi tiết** | Bằng chứng trực tiếp cho thiết kế bên dưới |

**Bài học kiến trúc cho LinguaFlow**
1. **LLM chỉ diễn đạt, không làm nguồn sự thật.** Model 7B local bịa khi trả lời bằng kiến thức của nó. Đây cùng nguyên lý với "calculator" của Khanmigo (§2): AI Tutor chỉ dùng học liệu đã duyệt ([AI-001](../ai/AI-001_AI_TUTOR_ARCHITECTURE.md)); `lf-dev` chỉ trả lời có trích `file:dòng`.
2. **Đối chiếu nhiều model vẫn cần nguồn gốc.** Các model có thể sai giống nhau; kết quả CLI chỉ dùng để *tìm hướng*, tài liệu chính thức mới dùng để *kết luận*.
3. **Chế độ chỉ đọc của các CLI chính là mẫu cho `lf-dev`.** Nhóm đã tự dùng `read-only` (Codex) và `--deny-tool` (Copilot) để chạy an toàn — đúng mô hình chế độ `ask` và Policy Engine của AI-002.

## 8. Nguồn

- InfoQ — [Duolingo push notification architecture, QCon London 2024](https://www.infoq.com/news/2024/04/qcon-london-duolingo-super-bowl/)
- PagerDuty — Duolingo tách monolith thành hơn 100 microservice: <https://pagerduty.com/?p=59132>
- Duolingo Blog — [Rewriting Duolingo's engine in Scala](https://blog.duolingo.com/rewriting-duolingos-engine-in-scala); [Request tracing](https://blog.duolingo.com/improving-the-duolingo-experience-with-request-tracing); [Introducing Duolingo Max](https://blog.duolingo.com/duolingo-max)
- AWS — [Duolingo DynamoDB case study (lưu trữ)](https://webarchive.library.unt.edu/web/20170120025459/http://aws.amazon.com/solutions/case-studies/duolingo-case-study-dynamodb); [Duolingo ML on AWS](https://aws.amazon.com/machine-learning/customers/innovators/duolingo)
- TechCrunch — [Duolingo Max, GPT-4](https://techcrunch.com/2023/03/14/duolingo-launches-new-subscription-tier-with-access-to-ai-tutor-powered-by-gpt-4)
- Khan Academy Blog — [Math computation updates](https://blog.khanacademy.org/khanmigo-math-computation-and-tutoring-updates/); [Building a better AI tutor](https://blog.khanacademy.org/?p=21314); [7-step prompt engineering](https://blog.khanacademy.org/khan-academys-7-step-approach-to-prompt-engineering-for-khanmigo)
- Common Sense Media — [Khanmigo AI rating](https://www.commonsensemedia.org/ai-ratings/khanmigo)
- Google Cloud Blog — [Quizlet on GCP (2016)](https://cloud.google.com/blog/products/gcp/free-online-learning-tool-serves-200000-requests-per-minute-on-google-cloud-platform); [Quizlet Memorystore](https://cloud.google.com/blog/products/databases/memorystore-helps-cut-costs-and-improve-sre/)
- Agent lập trình (tài liệu chính thức, dùng cho AI-002 §1): [Claude Code docs](https://docs.anthropic.com/en/docs/claude-code/overview); [OpenAI Codex CLI](https://github.com/openai/codex); [Gemini CLI](https://github.com/google-gemini/gemini-cli); [GitHub Copilot CLI](https://docs.github.com/en/copilot/how-tos/use-copilot-agents/use-copilot-cli); [Aider repo map](https://aider.chat/docs/repomap.html); [OpenHands](https://docs.all-hands.dev/); [opencode](https://opencode.ai/docs/); [Continue](https://docs.continue.dev/)
- Quizlet Tech — [Data pipeline with BigQuery](https://medium.com/@awinograd/287-million-events-day-and-1-engineer-how-i-built-quizlet-s-data-pipeline-with-bigquery-and-go-70ffaba1222e); [Migrating monolith chunks to microservices](https://medium.com/tech-quizlet/migrating-two-chunks-of-our-monolith-and-100-billion-database-rows-to-microservices-3fc6ac244a4f)
