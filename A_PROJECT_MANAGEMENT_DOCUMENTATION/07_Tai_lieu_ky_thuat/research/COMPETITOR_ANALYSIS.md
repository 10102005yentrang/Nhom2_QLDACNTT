# DOC-003 — Competitor Analysis (Phân tích đối thủ)

| Thuộc tính | Giá trị |
|---|---|
| Dự án | LinguaFlow English Grade 6 (LF-G6-2026) |
| Phiên bản | v0.1 — bản nháp nghiên cứu |
| Ngày | 2026-12-01 |
| Liên quan | DOC-002 SRS, ARC-002 Container, AI-001 AI Tutor, UX-001 Design System |

> **Quy ước độ tin cậy.** Kiến trúc nội bộ của các công ty hầu như không công bố. Mỗi nhận định được gắn nhãn:
> **[CB]** = công bố chính thức / bài báo khoa học · **[QS]** = quan sát được từ sản phẩm · **[SL]** = nhóm suy luận để tự xây dựng, *không* phải kiến trúc thật của đối thủ.
> Khi bảo vệ đồ án, chỉ trích dẫn [CB] như sự thật; [SL] trình bày là "giải pháp của nhóm lấy cảm hứng từ…".

---

## 1. Mục tiêu nghiên cứu

Trả lời 4 câu hỏi để thiết kế LinguaFlow sáng tạo hơn, không sao chép:

1. Đối thủ giải quyết **động lực học** (học sinh lớp 6 dễ bỏ cuộc) như thế nào?
2. **Trợ lý AI** của họ được thiết kế ra sao, và thất bại ở đâu?
3. **Thuật toán cá nhân hóa** nào đã được chứng minh, đủ đơn giản cho MVP 10 tuần?
4. Khoảng trống nào trên thị trường Việt Nam mà LinguaFlow có thể chiếm?

## 2. Bản đồ đối thủ

| Nhóm | Đối thủ | Vì sao chọn |
|---|---|---|
| Quốc tế — học ngôn ngữ | **Duolingo** | Chuẩn mực về gamification + thuật toán ôn tập có công bố khoa học |
| Quốc tế — AI tutor giáo dục | **Khanmigo** (Khan Academy) | AI tutor kiểu Socratic, có dữ liệu đánh giá hiệu quả công khai |
| Quốc tế — phát âm | **ELSA Speak** | AI chấm phát âm đến từng âm vị (công ty gốc Việt) |
| Quốc tế — từ vựng / trò chơi | **Quizlet**, **Wordwall**, **Kahoot** | Một nội dung → nhiều dạng hoạt động; trò chơi lớp học |
| Quốc tế — kỹ năng | **British Council LearnEnglish Teens** | Tổ chức học liệu theo 4 kỹ năng + trình độ CEFR |
| Việt Nam — bám SGK | **VOCA**, **Tiếng Anh SGK**, **GlobalSpeak**, **OLM**, **VietJack** | Bám chương trình Global Success, cạnh tranh trực tiếp |
| Việt Nam — luyện thi / AI | **Prep** | AI chấm Speaking/Writing, phòng luyện ảo |

## 3. Phân tích chi tiết từng đối thủ

### 3.1 Duolingo — Lộ trình, động lực và thuật toán ôn tập

**Hệ thống quan sát được [QS]**
- *Learning Path* tuyến tính dạng "con đường", mỗi nút là một bài ngắn 3–5 phút.
- Gamification nhiều lớp: XP, streak (chuỗi ngày), streak freeze, giải đấu (league) theo tuần, huy hiệu, nhân vật linh vật.
- Phản hồi tức thì sau từng câu, âm thanh/hoạt ảnh khi đúng.
- Gói AI (Duolingo Max): *Explain My Answer* (giải thích vì sao sai), *Roleplay* (hội thoại tình huống), *Video Call* với nhân vật.

**Kỹ thuật đã công bố [CB]**
- **Half-Life Regression (HLR)** — mô hình dự đoán xác suất nhớ một từ: `p = 2^(−Δ/h)` trong đó `Δ` là số ngày từ lần ôn cuối, `h` là "chu kỳ bán rã" trí nhớ, được học từ đặc trưng của người học (số lần đúng/sai…). Theo bài báo ACL 2016, sai số giảm gần một nửa so với hệ Leitner dùng ở phiên bản đầu.
- **Birdbrain** — mô hình ước lượng độ khó bài tập theo năng lực người học, dùng để chọn bài vừa sức (IEEE Spectrum).

**Bài học cho LinguaFlow**
| Lấy | Cách làm khác / sáng tạo hơn |
|---|---|
| Bài ngắn + phản hồi tức thì | Mỗi Lesson của Global Success chia thành các "mảnh" 5 phút (Vocabulary → Grammar → Practice) |
| Streak, XP | **Streak lớp** (cả lớp 6A giữ chuỗi chung) thay vì chỉ cá nhân → giáo viên dùng được, giảm áp lực so sánh cá nhân với trẻ 11–12 tuổi |
| HLR | MVP dùng **Leitner 5 hộp** hoặc **SM-2** (vài chục dòng code, kiểm thử dễ); lưu đủ dữ liệu `learning_attempts` để sau này huấn luyện HLR |
| Explain My Answer | AI Tutor giải thích **bằng tiếng Việt, trích đúng Unit/Lesson** trong sách |

### 3.2 Khanmigo — Bài học về AI Tutor

**[CB]**
- Thiết kế Socratic: prompt hướng dẫn mô hình *đặt câu hỏi dẫn dắt*, đưa gợi ý hoặc một bước, **không đưa đáp án**.
- AI được "neo" vào học liệu do con người biên soạn của Khan Academy.
- Hạn chế được ghi nhận: Common Sense Media thấy hỏi dai thì AI vẫn lộ đáp án; một nghiên cứu lớn cho thấy hiệu quả chỉ tương đương luyện tập thường. Sal Khan thừa nhận phiên bản đầu chưa thay đổi việc học như kỳ vọng và chuyển hướng sang **huấn luyện chủ động** — học sinh không cần tự biết khi nào cần hỏi.

**Bài học cho LinguaFlow — đây là điểm sáng tạo quan trọng nhất**
1. **Guardrail ở tầng hệ thống, không chỉ ở prompt [SL].** Khi học sinh đang làm Quiz, backend **không gửi đáp án đúng vào ngữ cảnh AI** → AI không thể lộ đáp án dù bị hỏi dai. Chỉ sau khi nộp bài, ngữ cảnh mới có đáp án để giải thích.
2. **AI chủ động, không chờ hỏi [SL].** Rule engine (không cần AI) phát hiện: sai ≥ 2 lần cùng điểm ngữ pháp → hiện thẻ "Em có muốn AI giải thích *Present Simple* không?". AI chỉ được gọi khi cần → tiết kiệm tài nguyên laptop.
3. **Thang gợi ý 3 bậc [SL]:** Gợi ý 1 (câu hỏi dẫn dắt) → Gợi ý 2 (nhắc quy tắc + ví dụ khác) → Giải thích đầy đủ (chỉ sau khi nộp). Mỗi bậc dùng trừ một ít XP → học sinh có lý do tự nghĩ trước.

### 3.3 ELSA Speak — Chấm phát âm

**[CB]** Công ty công bố engine độc quyền phân tích phát âm, độ trôi chảy, ngữ điệu; điểm theo từng âm; tự báo cáo 93,88% đồng thuận với giám khảo (số liệu của công ty, chưa kiểm định độc lập). Nghiên cứu học thuật về chấm phát âm phổ biến dùng điểm **GOP (Goodness of Pronunciation)** từ mô hình nhận dạng giọng nói, hoặc mô hình tự giám sát như Whisper/HuBERT.

**Bài học cho LinguaFlow** — chấm phát âm chuyên sâu đã được xếp **ngoài phạm vi MVP** (DOC-005 §4.1.6). Phương án nhẹ cho giai đoạn mở rộng [SL]:
- Dùng **Web Speech API** của trình duyệt (miễn phí, không cần server) hoặc **Whisper chạy local** để chuyển giọng nói thành chữ, rồi so khớp với từ mục tiêu → chấm "đúng từ / chưa đúng từ". Không tuyên bố đây là chấm âm vị.

### 3.4 Quizlet, Wordwall, Kahoot — Một nội dung, nhiều hoạt động

**[QS]**
- Quizlet: một bộ thẻ từ → Flashcards, Learn, Test, Match.
- Wordwall: giáo viên nhập 1 danh sách → chuyển sang Matching, Anagram, Missing Word, Random Wheel chỉ bằng 1 cú nhấp.
- Kahoot: thi đấu trực tiếp trong lớp, màn hình chung + điện thoại học sinh.

**Bài học — Exercise Engine dạng "template" [SL]**
```
Vocabulary item (word, meaning_vi, ipa, image, example, unit_id)
        │
        ├─► Flashcard      ├─► Matching (từ ↔ nghĩa)
        ├─► Multiple choice├─► Spelling / Anagram
        └─► Listening (TTS) └─► Fill-in-the-blank (dùng câu example)
```
Giáo viên/Admin chỉ nhập dữ liệu một lần; mỗi dạng bài là một hàm sinh câu hỏi + một component React. Thêm dạng bài mới không cần sửa database. Đây là cách giảm khối lượng nhập học liệu — rủi ro lớn nhất của nhóm 3 người.

### 3.5 British Council LearnEnglish Teens — Tổ chức theo kỹ năng

**[QS]** Học liệu phân theo Reading / Listening / Writing / Speaking + Grammar / Vocabulary, có cấp độ CEFR.
**Bài học:** gắn thẻ `skill` và `cefr_level` (A1/A2 cho lớp 6) cho mỗi `exercise` → dashboard giáo viên vẽ được biểu đồ năng lực theo kỹ năng (như wireframe UX-002) mà không cần AI.

### 3.6 Đối thủ Việt Nam bám SGK (VOCA, Tiếng Anh SGK, GlobalSpeak, OLM, VietJack)

**[QS]**
- Nội dung đã bám theo Unit của Global Success; nhiều app có AI phát âm hoặc "AI" trong mô tả.
- OLM: nền tảng giáo viên giao bài cho lớp, nhiều môn, thu phí.
- VietJack: kho lời giải/đề cương lớn, dạng web tĩnh, chủ yếu đọc đáp án.
- Điểm yếu thường gặp: AI là chatbot chung, không biết học sinh sai ở đâu; báo cáo giáo viên ở mức điểm số, chưa đến "điểm kiến thức yếu"; chưa xử lý vấn đề **phiên bản sách** (sách được chỉnh sửa theo năm học).

**Bài học:** LinguaFlow không thắng bằng số lượng nội dung. Thắng bằng **chất lượng vòng lặp**: làm bài → phát hiện lỗi theo điểm kiến thức → AI giải thích đúng bài → ôn lại đúng lúc → giáo viên thấy được.

### 3.7 Prep — AI chấm bài tự luận

**[QS]** AI chấm Speaking/Writing theo tiêu chí bài thi, phòng luyện nói ảo, lộ trình theo mục tiêu điểm.
**Bài học [SL]:** với lớp 6, dùng AI nhận xét **câu tự viết ngắn** (vd. "Viết 3 câu về trường mới của em", Unit 1) theo rubric nhỏ: đúng chủ đề / đúng thì / chính tả. Điểm chính thức vẫn do rule hoặc giáo viên quyết định — đúng nguyên tắc "AI không quyết định điểm" đã chốt.

## 4. Ma trận so sánh tính năng

✅ có · ◐ một phần · ❌ không · 🎯 LinguaFlow MVP · 🔭 giai đoạn mở rộng

| Năng lực | Duolingo | Khanmigo | ELSA | Quizlet/Wordwall | App VN bám SGK | **LinguaFlow** |
|---|---|---|---|---|---|---|
| Bám sát SGK Global Success | ❌ | ❌ | ❌ | ◐ (do GV tự nhập) | ✅ | 🎯 |
| Phiên bản chương trình (A/B) | ❌ | ❌ | ❌ | ❌ | ❌ | 🎯 |
| Lộ trình + gamification | ✅ | ◐ | ◐ | ◐ | ◐ | 🎯 |
| Ôn tập ngắt quãng | ✅ | ❌ | ❌ | ✅ | ◐ | 🎯 (Leitner/SM-2) |
| AI tutor có ngữ cảnh bài học | ◐ | ✅ | ❌ | ◐ | ◐ | 🎯 |
| AI không lộ đáp án (guardrail hệ thống) | ❌ | ◐ (prompt) | — | — | ❌ | 🎯 |
| AI chạy local, không phí | ❌ | ❌ | ❌ | ❌ | ❌ | 🎯 (Ollama) |
| Dashboard GV theo điểm kiến thức | ❌ | ✅ | ❌ | ◐ | ◐ | 🎯 |
| Chấm phát âm | ◐ | ❌ | ✅ | ❌ | ◐ | 🔭 |
| Một nội dung → nhiều dạng bài | ◐ | ❌ | ❌ | ✅ | ◐ | 🎯 |

## 5. Định vị khác biệt (Value proposition)

> **LinguaFlow = "Duolingo bám đúng sách giáo khoa, có gia sư AI biết em đang học bài nào — và không làm bài hộ em."**

Bốn trụ cột khác biệt (khớp với quyết định kiến trúc đã chốt):

1. **Curriculum Versioning** — dữ liệu học tập cũ không mất khi sách đổi phiên bản. Chưa đối thủ nào nêu rõ.
2. **Context-aware, Answer-safe AI Tutor** — ngữ cảnh lấy từ Unit/Lesson/lỗi sai; đáp án bị chặn ở tầng backend trong khi làm bài.
3. **Knowledge-point Analytics** — mỗi câu hỏi gắn `knowledge_point` (vd. `present_simple_3rd_person`) → GV thấy "lớp yếu ở đâu", không chỉ điểm trung bình.
4. **Local-first AI, 0 đồng** — chạy Ollama trên laptop; hệ thống học vẫn hoạt động khi tắt AI.

## 6. Hệ quả lên kiến trúc & dữ liệu (đề xuất bổ sung vào baseline)

Các thay đổi **nhỏ** dưới đây biến kết quả nghiên cứu thành thiết kế, không thêm service mới:

| # | Bổ sung | Vị trí | Lấy cảm hứng từ |
|---|---|---|---|
| 1 | Bảng `knowledge_points` + cột `questions.knowledge_point_id` | DB-001 ERD | Khanmigo, British Council |
| 2 | Cột `exercises.skill`, `exercises.cefr_level` | DB-001 ERD | British Council |
| 3 | Bảng `vocabulary_reviews (user_id, vocab_id, box, due_at, last_result)` | DB-001 ERD | Duolingo, Quizlet |
| 4 | Exercise Engine dạng template sinh câu hỏi từ `vocabulary` | backend `modules/exercises` | Wordwall, Quizlet |
| 5 | **Answer Guard** trong Context Builder: bỏ `correct_answer` khi attempt chưa nộp | `ai-service/app/context` | Bài học thất bại của Khanmigo |
| 6 | **Proactive Help Rule**: sai ≥ 2 lần cùng knowledge point → gợi ý mở AI | backend `modules/progress` | Hướng đi mới của Khanmigo |
| 7 | Bảng `class_streaks` (streak tập thể) | DB-001 ERD | Duolingo (biến tấu) |

Luồng AI Tutor sau khi bổ sung:

```mermaid
flowchart LR
    A[Học sinh sai câu hỏi] --> B{Proactive Rule<br/>sai ≥2 cùng knowledge point?}
    B -- Không --> Z[Tiếp tục bài]
    B -- Có --> C[Hiện thẻ: Hỏi AI?]
    C --> D[Context Builder<br/>unit, lesson, knowledge_point, câu trả lời của HS]
    D --> E{Attempt đã nộp?}
    E -- Chưa --> F[Answer Guard: xoá đáp án đúng<br/>chế độ Gợi ý 1→2]
    E -- Rồi --> G[Chế độ Giải thích đầy đủ]
    F --> H[Ollama Local LLM]
    G --> H
    H --> I[Validator: độ dài, tiếng Việt, không chứa đáp án khi chưa nộp]
    I --> J[Hiển thị + nút Luyện thêm]
```

Thuật toán ôn từ vựng MVP (Leitner 5 hộp, dễ giải thích khi bảo vệ):

| Hộp | Ôn lại sau | Trả lời đúng | Trả lời sai |
|---|---|---|---|
| 1 | 1 ngày | → hộp 2 | ở hộp 1 |
| 2 | 2 ngày | → hộp 3 | → hộp 1 |
| 3 | 4 ngày | → hộp 4 | → hộp 1 |
| 4 | 7 ngày | → hộp 5 | → hộp 1 |
| 5 | 14 ngày | đã thuộc | → hộp 1 |

## 7. Ý tưởng giao diện rút ra

| Ý tưởng | Nguồn cảm hứng | Áp dụng |
|---|---|---|
| Lộ trình dạng bản đồ, mỗi Unit là một "trạm" | Duolingo Path | Trang chủ học sinh: 12 Unit Global Success thành bản đồ "Ngôi trường mới" |
| Phản hồi tức thì có màu + âm thanh + câu giải thích 1 dòng | Duolingo | Màn hình Quiz |
| Nút chuyển dạng bài trên cùng bộ từ | Wordwall | Màn hình Vocabulary |
| Bong bóng AI có nhãn "Kiến thức: Present Simple" + 3 nút (Gợi ý / Ví dụ khác / Luyện thêm) | Khanmigo, Duolingo Max | Màn hình AI Tutor (UX-002 §8.3) |
| Heatmap lớp × knowledge point | Khanmigo teacher tools | Teacher Dashboard |
| Chế độ "trình chiếu lớp" thi đấu nhanh | Kahoot | 🔭 giai đoạn mở rộng |

Lưu ý thiết kế cho trẻ 11–12 tuổi: chữ ≥ 16px, nút ≥ 44px, tránh bảng xếp hạng công khai toàn trường, không quảng cáo, không thu thập dữ liệu không cần thiết.

## 8. Những gì **không** sao chép

- Không bảng xếp hạng cá nhân công khai (giải đấu kiểu Duolingo) — tạo áp lực, nhạy cảm với học sinh nhỏ.
- Không để AI chấm điểm chính thức (khác Prep).
- Không dùng tên, logo, linh vật, màu nhận diện hay nội dung của đối thủ; nội dung sách chỉ dùng trong phạm vi được phép và ghi nguồn tại `D_EDUCATIONAL_CONTENT/sources-and-licenses/`.

## 9. Việc cần làm tiếp

- [ ] Mỗi thành viên dùng thử 2 app (Duolingo, VOCA/Tiếng Anh SGK, OLM) 30 phút, chụp màn hình luồng chính vào `A_PROJECT_MANAGEMENT_DOCUMENTATION/07_Tai_lieu_ky_thuat/research/competitor-screens/`.
- [ ] Xác minh lại các mục [QS] của app Việt Nam (tính năng thay đổi theo thời gian).
- [x] Cập nhật ERD (DB-001) với 7 bổ sung ở §6 → [ERD.md v1.1](../architecture/ERD_v1.1_ban_truoc.md).
- [ ] Viết ADR: "Leitner trong MVP, HLR khi có dữ liệu".

## 10. Nguồn tham khảo

- Duolingo — [How we learn how you learn](https://blog.duolingo.com/how-we-learn-how-you-learn); Settles & Meeder 2016, [A Trainable Spaced Repetition Model (ACL)](https://preview.aclanthology.org/fix_video/P16-1174.pdf); [IEEE Spectrum — How Duolingo's AI Learns What You Need to Learn](https://spectrum.ieee.org/duolingo); [Duolingo Research](https://research.duolingo.com/); [Revisiting Half-Life Regression (2026)](https://proceedings.mlr.press/v339/ilidio26a.html)
- Khanmigo — [How We Built AI Tutoring Tools](https://blog.khanacademy.org/how-we-built-ai-tutoring-tools); [Sal Khan: Khanmigo's First Chapter](https://blog.khanacademy.org/khanmigos-first-chapter-changed-how-i-think-about-ai-a-note-from-sal-khan/); [Common Sense Media rating](https://www.commonsensemedia.org/ai-ratings/khanmigo); [KQED MindShift](https://www.kqed.org/mindshift/66662/students-didnt-get-answers-from-khanmigo-they-didnt-want-its-questions-either); [Edutopia — AI tutors & guardrails](https://www.edutopia.org/article/ai-tutors-work-guardrails/)
- ELSA — [ELSA efficacy](https://elsaspeak.com/en/efficacy); [MultiPA (arXiv)](https://ar5iv.labs.arxiv.org/html/2308.12490); [ELSA Speech Analyzer, SLaTE 2023](https://www.isca-archive.org/slate_2023/anguera23_slate.pdf)
- Việt Nam — [Giáo Dục: công nghệ hỗ trợ phụ huynh (GlobalSpeak)](https://giaoduc.net.vn/cong-nghe-ho-tro-go-roi-cho-phu-huynh-dong-hanh-cung-con-hoc-tieng-anh-post262085.gd); [VOCA (App Store)](https://apps.apple.com/app/id1046416446); [Tiếng Anh SGK (App Store)](https://apps.apple.com/us/app/id1597618483); [Prep — học trực tuyến tiếng Anh lớp 6](https://prepedu.com/vi/blog/hoc-truc-tuyen-tieng-anh-lop-6)
