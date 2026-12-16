# DOC-002 — Software Requirements Specification (SRS)

| Thuộc tính | Giá trị |
|---|---|
| Dự án | LinguaFlow English Grade 6 (LF-G6-2026) |
| Phiên bản | v0.2 — đề xuất bổ sung Parent/Guardian, chờ nhóm/GVHD duyệt |
| Ngày | 2026-12-05 |
| Liên quan | [DOC-001 Charter](../project/DOC-001_BT01_KHOI_TAO_DU_AN.md), [DOC-003](../research/COMPETITOR_ANALYSIS.md), [DOC-004](USE_CASES.md) |

## 1. Giới thiệu
LinguaFlow là ứng dụng web giúp học sinh lớp 6 học tiếng Anh bám chương trình Global Success, có AI Tutor giải thích theo đúng bài đang học, dashboard giáo viên và dashboard phụ huynh đã xác minh. Phạm vi: MVP 10 tuần, 3 thành viên.

### 1.1 Đối tượng sử dụng, trách nhiệm và nhu cầu

| Đối tượng | Trách nhiệm | Nhu cầu chính |
|---|---|---|
| Học sinh (`STUDENT`) | Học Lesson, luyện tập, làm quiz, xem tiến độ và dùng AI Tutor | Nội dung đúng chương trình; giải thích phù hợp lớp 6; chỉ xem dữ liệu của mình; AI gợi ý chứ không làm hộ |
| Giáo viên (`TEACHER`) | Theo dõi lớp được phân công, xem tiến độ/điểm kiến thức, hỗ trợ học sinh | Nhận biết phần kiến thức lớp yếu; dữ liệu đúng và chỉ trong lớp phụ trách |
| Phụ huynh/người giám hộ (`PARENT`) | Theo dõi tiến độ tổng hợp và bài học đã hoàn thành của con có liên kết ACTIVE | Biết tình hình học tập; không xem bài làm chi tiết, hội thoại AI hoặc dữ liệu trẻ khác |
| Quản trị viên (`ADMIN`) | Quản lý tài khoản, lớp, học liệu/phiên bản và công tắc AI | Kiểm soát thay đổi, quyền truy cập và audit history |
| Thành viên nhóm phát triển | Dùng AI Development Assistant để tìm hiểu mã, phân tích lỗi, đề xuất test/diff | Bằng chứng từ code; đề xuất kiểm tra được; mọi thay đổi có duyệt và audit |
| AI Tutor *(thành phần hệ thống)* | Giải thích, gợi ý theo bậc và sinh bài luyện theo bài đang học | Chỉ nhận ngữ cảnh tối thiểu; không nhận đáp án trước khi nộp, không ghi điểm |

**Mức ưu tiên (MoSCoW):** **M** = bắt buộc cho MVP · **S** = nên có · **C** = có thì tốt · **W** = không làm trong MVP.

## 2. Yêu cầu chức năng

### 2.1 Tài khoản và phân quyền
| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| FR-AUTH-01 | Đăng nhập bằng email/username + mật khẩu; mật khẩu băm (bcrypt/argon2) | M |
| FR-AUTH-02 | 4 vai trò: `STUDENT`, `TEACHER`, `PARENT`, `ADMIN`; Admin tạo tài khoản GV và phụ huynh | M |
| FR-AUTH-03 | GV tạo tài khoản HS hàng loạt cho lớp (CSV) hoặc mã tham gia lớp | S |
| FR-AUTH-04 | Access token 15 phút + refresh token cookie httpOnly, có thu hồi | M |
| FR-AUTH-05 | Khóa tạm sau 5 lần đăng nhập sai trong 15 phút | S |
| FR-AUTH-06 | Admin hoặc GV được phân công xác minh và liên kết phụ huynh với HS; lưu người xác minh và thời điểm | M |
| FR-AUTH-07 | Thu hồi liên kết làm mất quyền xem của phụ huynh ngay; giữ audit history | M |

### 2.2 Chương trình và học liệu
| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| FR-CUR-01 | Quản lý sách (textbook) và phiên bản chương trình | M |
| FR-CUR-02 | Vòng đời phiên bản Draft → Published → Archived; Published là bất biến ([ADR-002](../architecture/adr/ADR-002_curriculum-versioning.md)) | M |
| FR-CUR-03 | Clone phiên bản để tạo phiên bản mới | M |
| FR-CUR-04 | Gán phiên bản cho lớp, có ngày hiệu lực | M |
| FR-CUR-05 | Quản lý Unit, Lesson theo cấu trúc sách (Getting Started … Looking Back & Project) | M |
| FR-CUR-06 | Từ vựng: từ, phiên âm, nghĩa tiếng Việt, ví dụ, ảnh, audio (TTS trình duyệt) | M |
| FR-CUR-07 | Điểm kiến thức (knowledge point) có giải thích tiếng Việt đã duyệt | M |

### 2.3 Luyện tập và kiểm tra
| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| FR-EX-01 | Loại câu hỏi: chọn 1, chọn nhiều, điền từ, nối, sắp xếp | M |
| FR-EX-02 | Sinh bài tập từ danh sách từ vựng (flashcard, nối, chọn nghĩa, chính tả) | S |
| FR-EX-03 | Mỗi câu hỏi gắn `knowledge_point`, `skill`, `cefr_level` | M |
| FR-QZ-01 | Bắt đầu, lưu tạm, nộp lượt làm; lưu lịch sử mọi lượt | M |
| FR-QZ-02 | Backend chấm điểm; không chấp nhận `isCorrect` từ client ([ADR-003](../architecture/adr/ADR-003_server-side-scoring.md)) | M |
| FR-QZ-03 | Sau khi nộp: hiện đúng/sai từng câu và giải thích | M |

### 2.4 Tiến độ và động lực
| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| FR-PR-01 | Tiến độ theo Unit/Lesson, % hoàn thành, điểm cao nhất | M |
| FR-PR-02 | Ôn từ vựng Leitner 5 hộp, danh sách "cần ôn hôm nay" | S |
| FR-PR-03 | XP cá nhân, streak lớp (không xếp hạng cá nhân công khai) | C |
| FR-PR-04 | Proactive Help Rule: sai ≥ 2 lần cùng knowledge point → gợi ý mở AI | S |

### 2.5 Giáo viên
| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| FR-T-01 | Xem danh sách lớp được phân công và học sinh | M |
| FR-T-02 | Xem kết quả từng HS, từng lượt làm | M |
| FR-T-03 | Heatmap lớp × knowledge point (tỷ lệ đúng) | S |
| FR-T-04 | Giao bài (exercise) cho lớp với hạn nộp | C |

### 2.6 Phụ huynh / Người giám hộ
| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| FR-P-01 | Xem tiến độ tổng hợp và bài học đã hoàn thành của HS có liên kết đang ACTIVE | M |
| FR-P-02 | Không xem câu trả lời chi tiết, hội thoại AI, hồ sơ học sinh khác hoặc sửa điểm/nội dung | M |
| FR-P-03 | Chỉ Admin hoặc GV được phân công mới xác minh/thu hồi quan hệ; không tìm và tự liên kết HS | M |

### 2.7 AI Tutor
| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| FR-AI-01 | Giải thích từ vựng/ngữ pháp theo Lesson hiện tại, tiếng Việt | M |
| FR-AI-02 | Thang gợi ý 3 bậc; không lộ đáp án khi chưa nộp ([ADR-005](../architecture/adr/ADR-005_answer-guard.md)) | M |
| FR-AI-03 | Tạo 3 câu luyện thêm cùng knowledge point (không tính điểm chính thức) | S |
| FR-AI-04 | Fallback giải thích tĩnh khi AI không sẵn sàng | M |
| FR-AI-05 | HS đánh giá 👍/👎 câu trả lời | S |
| FR-AI-06 | Admin bật/tắt AI toàn hệ thống | M |

### 2.8 AI Development Assistant
| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| FR-DEV-01 | Đọc, tìm kiếm, giải thích mã trong workspace cho phép | M |
| FR-DEV-02 | Phân tích log lỗi/stack trace, đề xuất sửa dưới dạng diff | M |
| FR-DEV-03 | Đề xuất test case | S |
| FR-DEV-04 | Ghi file chỉ khi người dùng duyệt từng diff; ghi audit log | M |

### 2.9 Ngoài phạm vi MVP (W)
Chấm phát âm theo âm vị, app di động native, thanh toán, đa môn học/đa cấp học, thi đấu trực tiếp kiểu Kahoot, chat giữa học sinh. Xem DOC-005 §4.1.6.

## 3. Yêu cầu phi chức năng
| ID | Nhóm | Yêu cầu đo được |
|---|---|---|
| NFR-01 | Hiệu năng | API học tập p95 < 500 ms với 50 người dùng đồng thời trên máy demo |
| NFR-02 | Hiệu năng AI | Gợi ý AI p95 < 15 s; quá 20 s → fallback |
| NFR-03 | Sẵn sàng | Tắt AI Service/Ollama: 100% chức năng học tập vẫn chạy |
| NFR-04 | Bảo mật | Không lỗi IDOR trong bộ test [SEC-001](../security/SEC-001_SECURITY_DESIGN.md); OWASP Top 10 cơ bản |
| NFR-05 | Riêng tư | Prompt gửi LLM không chứa tên, email, lớp thật |
| NFR-06 | Khả dụng | Chữ ≥ 16 px, vùng chạm ≥ 44 px, tương phản WCAG AA |
| NFR-07 | Tương thích | Chrome, Edge, Firefox bản hiện hành; màn hình ≥ 360 px |
| NFR-08 | Bảo trì | Backend coverage ≥ 70% cho Scoring, Auth, Curriculum |
| NFR-09 | Toàn vẹn | Lịch sử làm bài không đổi khi phát hành phiên bản mới |
| NFR-10 | Quyền phụ huynh | Mọi truy vấn dashboard phải xác thực liên kết ACTIVE tại service; ID chưa thuộc phụ huynh trả `404`; thu hồi có hiệu lực ngay |

## 4. Ràng buộc
- Công nghệ: React/TS/Tailwind · Node/Express/TS · PostgreSQL/Prisma · Python/FastAPI · Ollama.
- Không dùng API trả phí cho chức năng cốt lõi; không dùng dữ liệu học sinh thật khi thử AI.
- Không sao chép toàn bộ SGK; nội dung do nhóm biên soạn, ghi nguồn tại [D_EDUCATIONAL_CONTENT/sources-and-licenses](../../../D_EDUCATIONAL_CONTENT/sources-and-licenses/README.md).

## 5. Tiêu chí nghiệm thu MVP
1. Demo đủ 4 vai trò trên dữ liệu mẫu ≥ 2 Unit; Parent chỉ xem HS có liên kết ACTIVE.
2. Kịch bản [SD-01](../architecture/ARC-004_SEQUENCE_ACTIVITY.md) chạy được end-to-end, có test E2E Playwright.
3. Phát hành phiên bản B, lịch sử phiên bản A còn nguyên (test `TC-VER-03`).
4. Tắt Ollama giữa buổi demo, hệ thống vẫn học/làm bài được.
5. AI Dev Assistant phân tích một lỗi thật của dự án và đề xuất diff, có audit log.
