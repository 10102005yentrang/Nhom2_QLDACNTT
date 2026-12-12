# Nhom2_QLDACNTT
Nhóm 2 - Quản lý đồ án công nghệ thông tin
# LinguaFlow — Tiếng Anh lớp 6

Điểm bắt đầu cho người dùng, thành viên nhóm và phiên AI tiếp quản dự án.
Cập nhật ngày **07/12/2026**. Các lệnh dưới đây dùng PowerShell trên Windows.

LinguaFlow hướng tới hệ thống học tiếng Anh lớp 6 theo Global Success, ưu tiên
chạy nội bộ, có học sinh, giáo viên, phụ huynh và quản trị viên.
AI Tutor hỗ trợ học tập; AI Development Assistant hỗ trợ nhóm phát triển.

| Thông tin | Nội dung |
|---|---|
| Nhóm | Nhóm 2 — K23 HUTECH |
| Thành viên | Đoàn Nguyễn Yến Trang (PM/BA), Nguyễn Đức Hậu (Developer), Nguyễn Hoàng Huy (UI/UX & QA) |
| Kế hoạch | 3 sinh viên, 4 tuần, MVP, ưu tiên miễn phí và chạy cục bộ |
| Tài liệu baseline | v0.2 Scope Baseline đề xuất; trạng thái phê duyệt xem hồ sơ gốc |
| Bản nhóm hiện có | app/package.json ghi 0.1.0; chạy ở cổng 4100 |
| Skeleton trước đó | 0.4.0-skeleton; chạy ở cổng 4000 |
| Mức hoàn thiện | Có luồng chạy và kiểm thử; chưa xác nhận nghiệm thu 90% hoặc hoàn thành toàn bộ MVP |

Số phiên bản của bản nhóm và skeleton thuộc hai gói khác nhau, không dùng để suy ra
gói nào đầy đủ hơn. Theo lựa chọn của người dùng ngày 07/12/2026, chỉ phát triển
một ứng dụng chung tại C_APPLICATION_SOURCE/app. Cả kho cha và kho nhóm dùng `npm start`
để mở cùng URL 4100 và cùng database. Skeleton chỉ được giữ để tham khảo qua lệnh legacy.
README ghi nhận trạng thái tại thời điểm cập nhật,
không khẳng định máy chủ đang chạy ở phiên làm việc tiếp theo.

## Mục lục

- [LinguaFlow — Tiếng Anh lớp 6](#linguaflow--tiếng-anh-lớp-6)
  - [Mục lục](#mục-lục)
  - [1. Chọn đúng thư mục và bản ứng dụng](#1-chọn-đúng-thư-mục-và-bản-ứng-dụng)
  - [2. Chạy bản nhóm để dùng thử](#2-chạy-bản-nhóm-để-dùng-thử)
    - [Chuẩn bị](#chuẩn-bị)
    - [Tài khoản](#tài-khoản)
    - [Kiểm tra và dừng](#kiểm-tra-và-dừng)
  - [3. Hướng dẫn sử dụng chính](#3-hướng-dẫn-sử-dụng-chính)
    - [Học sinh](#học-sinh)
    - [Giáo viên, phụ huynh và quản trị viên](#giáo-viên-phụ-huynh-và-quản-trị-viên)
    - [Nhập học liệu](#nhập-học-liệu)
  - [4. Dịch vụ AI và skeleton cũ](#4-dịch-vụ-ai-và-skeleton-cũ)
    - [Dịch vụ gợi ý tùy chọn ở cổng 8000](#dịch-vụ-gợi-ý-tùy-chọn-ở-cổng-8000)
    - [Skeleton cũ ở cổng 4000](#skeleton-cũ-ở-cổng-4000)
  - [5. Kiểm thử và bằng chứng](#5-kiểm-thử-và-bằng-chứng)
    - [Kiểm thử bản nhóm](#kiểm-thử-bản-nhóm)
    - [Kiểm thử skeleton](#kiểm-thử-skeleton)
    - [Bằng chứng gần nhất ngày 07/12/2026](#bằng-chứng-gần-nhất-ngày-07122026)
  - [6. Bản đồ tài liệu và mã nguồn](#6-bản-đồ-tài-liệu-và-mã-nguồn)
  - [7. Bàn giao cho phiên AI khác](#7-bàn-giao-cho-phiên-ai-khác)
    - [Thứ tự đọc tối thiểu](#thứ-tự-đọc-tối-thiểu)
    - [Khôi phục trạng thái trước khi sửa](#khôi-phục-trạng-thái-trước-khi-sửa)
    - [Những điều phiên tiếp theo cần biết](#những-điều-phiên-tiếp-theo-cần-biết)
    - [Nội dung có thể gửi cho phiên AI tiếp quản](#nội-dung-có-thể-gửi-cho-phiên-ai-tiếp-quản)
  - [8. Graphify và công cụ CLI](#8-graphify-và-công-cụ-cli)
    - [Truy vấn đồ thị mã](#truy-vấn-đồ-thị-mã)
    - [Huy động công cụ AI](#huy-động-công-cụ-ai)
  - [9. Dữ liệu, bảo mật và xử lý lỗi](#9-dữ-liệu-bảo-mật-và-xử-lý-lỗi)
    - [Bảo toàn dữ liệu](#bảo-toàn-dữ-liệu)
    - [Lỗi thường gặp](#lỗi-thường-gặp)
  - [10. Việc còn lại và điều kiện nghiệm thu](#10-việc-còn-lại-và-điều-kiện-nghiệm-thu)
  - [Nhật ký README](#nhật-ký-readme)

## 1. Chọn đúng thư mục và bản ứng dụng

| Vị trí tính từ thư mục gốc | Vai trò | Công nghệ thực tế / trạng thái |
|---|---|---|
| C_APPLICATION_SOURCE/app | Bản nhóm để trình diễn các luồng hiện tại | Node HTTP, JavaScript, SQLite, cookie phiên, HTML/CSS/JS |
| C_APPLICATION_SOURCE/backend | Lệnh start/dev chuyển đến ứng dụng chung; giữ mã skeleton để tham khảo | legacy:dev mới mở bản JSON cũ |
| C_APPLICATION_SOURCE/ai-service | Dịch vụ gợi ý dùng chung | Python/FastAPI, mock provider |
| C_APPLICATION_SOURCE/database | Thiết kế và bản nháp database đích | PostgreSQL/Prisma chưa tích hợp vào bản nhóm |
| A_PROJECT_MANAGEMENT_DOCUMENTATION | Yêu cầu, WBS, kiến trúc và lịch sử quyết định | Nguồn chuẩn của tài liệu dự án |
| B_AI_ASSISTANT | Tài liệu và cấu phần trợ lý phát triển | Tách biệt với AI Tutor của học sinh |

Kiến trúc đích là React, TypeScript, Tailwind, Express, PostgreSQL/Prisma,
FastAPI và hướng tích hợp Ollama. Không xem danh sách này là các công nghệ
đã triển khai đầy đủ. Độ lệch của bản local được ghi tại
[ADR LOCAL 001](C_APPLICATION_SOURCE/app/ADR-LOCAL-001.md).

**Có hai kho Git lồng nhau.** Trước khi sửa, tạo nhánh hoặc chuẩn bị commit, kiểm tra cả hai.

~~~powershell
Set-Location 'D:\English-Grade6-Learning-App'
git rev-parse --show-toplevel
git status --short
~~~

Mã ứng dụng nằm trong repo này tại `C_APPLICATION_SOURCE/app`. Thư mục `Nhom2_QLDACNTT`
(kho Git nhóm) chỉ có trên máy, bị `.gitignore` bỏ qua và không thuộc repo này.
Giữ nguyên thay đổi chưa commit và trạng thái xóa đã có từ trước.

## 2. Chạy bản nhóm để dùng thử

### Chuẩn bị

Node.js **22.23.5** là phiên bản đã kiểm thử. Package khai báo Node từ 22.13.0.
SQLite tích hợp được Node 22 đánh dấu experimental. Trình duyệt Chrome đã được kiểm thử.
Ứng dụng chính không cần cài npm dependencies, Docker hoặc PostgreSQL để khởi động.

Từ thư mục gốc, chạy một trong hai lệnh start dưới đây.

~~~powershell
Set-Location 'D:\English-Grade6-Learning-App'
node --version
npm.cmd start
~~~

Lệnh tương đương là `node C_APPLICATION_SOURCE/app/server.mjs`.
Tại thư mục ứng dụng cũng dùng cùng lệnh, chọn một vị trí khởi động.

~~~powershell
Set-Location 'D:\English-Grade6-Learning-App\C_APPLICATION_SOURCE\app'
npm.cmd start
~~~

Không chạy đồng thời hai lần vì cùng dùng cổng 4100. Kho cha cần có thư mục con
và mã app trên máy; khi chỉ clone riêng kho cha, phải chuẩn bị kho nhóm tại đúng vị trí.
Giữ terminal mở và truy cập [http://127.0.0.1:4100/](http://127.0.0.1:4100/).
Dùng đúng 127.0.0.1; host localhost và IP mạng LAN hiện bị máy chủ từ chối.
Không mở index.html trực tiếp để dùng các chức năng cần API.

### Tài khoản

Lần đầu máy chủ tạo tài khoản mẫu và mật khẩu ngẫu nhiên trong
[C_APPLICATION_SOURCE/app/data/demo-accounts.txt](C_APPLICATION_SOURCE/app/data/demo-accounts.txt).
Người sử dụng mở tệp trên máy, chọn đúng tài khoản rồi nhập mật khẩu.
Phiên AI không cần đọc hoặc đưa nội dung tệp mật khẩu vào chat/log để kiểm tra ứng dụng.

| Tài khoản | Quyền sử dụng mẫu |
|---|---|
| student | Minh, học sinh lớp 6A |
| teacher | Cô Lan, giáo viên lớp 6A |
| parent | Phụ huynh được liên kết mẫu với Minh |
| admin | Quản lý trạng thái tài khoản, liên kết và học liệu |

Phiên có hiệu lực 15 phút. Đăng nhập lại cùng tài khoản làm mất hiệu lực phiên trước.
Nhập sai 5 lần sẽ khóa tạm 15 phút. Nút **Tài khoản** cho phép đổi tên hiển thị
và đổi mật khẩu của chính mình. Mật khẩu mới cần 12–128 ký tự, khác mật khẩu cũ.
Đổi mật khẩu thu hồi phiên và yêu cầu đăng nhập lại. Tệp demo ban đầu không được
cập nhật theo mật khẩu mới. Chưa có đăng ký hoặc phục hồi mật khẩu.

### Kiểm tra và dừng

Trong terminal thứ hai, chạy lệnh đọc trạng thái.

~~~powershell
Invoke-RestMethod 'http://127.0.0.1:4100/api/health'
~~~

Kết quả mong đợi là `ok = True`. Endpoint này xác nhận SQLite, không xác nhận AI.
API /api/state trả 401 nếu chưa đăng nhập là hành vi đúng.

Nhấn Ctrl+C ở terminal chạy ứng dụng để dừng. Mở lại bằng cùng lệnh start.
Không xóa app/data để khởi động lại.

## 3. Hướng dẫn sử dụng chính

### Học sinh

Chọn Học kỳ 1/Tập 1 hoặc Học kỳ 2/Tập 2, mở chương đang sáng, ôn từ vựng/ngữ pháp,
nghe đoạn văn và đọc theo. Điền sổ học tập rồi bấm lưu. Sổ gồm bài viết, Communication,
Project và Now I Can; phần chưa bấm lưu có thể mất khi chuyển trang.

Làm ba câu kiểm tra, chọn đáp án, bấm **Câu tiếp theo** và **Nộp bài** ở câu cuối.
Đúng 3/3 mới hoàn thành chương và mở mục kế tiếp trong cùng học kỳ.
Có thể làm lại hoặc ôn chương đã hoàn thành.

| Học kỳ | Nội dung | unitId nội bộ |
|---|---|---|
| Học kỳ 1, Tập 1 | Unit 1–3, Review 1, Unit 4–6, Review 2 | 1–8 |
| Học kỳ 2, Tập 2 | Unit 7–9, Review 3, Unit 10–12, Review 4 | 9–16 |

unitId đếm cả Review nên không luôn bằng số Unit trong sách.
Hai học kỳ mở độc lập. Giao bài và luyện thêm không bỏ qua điều kiện mở chương.
Đèn phân biệt Đã xong, Đang mở và Chưa mở.

Có 48 câu kiểm tra chính, 34 câu luyện thêm cho Unit 1–2 và 10 dạng bài luyện mẫu
cho Unit 1. Dạng nối, sắp xếp, phân nhóm và ô chữ hiện nhập văn bản/số theo hướng dẫn.
Bài luyện thêm lưu kết quả đúng/sai. Giao diện hiển thị riêng 50 lần nộp bài chính
và 50 lần luyện gần nhất. Học sinh và giáo viên có mục tra từ Anh–Việt, hỗ trợ tiếng Việt không dấu.

### Giáo viên, phụ huynh và quản trị viên

- Giáo viên giao chương cho lớp 6A, xem tiến độ, điểm và sổ học tập của lớp phụ trách.
- Phụ huynh chỉ xem số mục và tên bài hoàn thành khi liên kết hợp lệ. Không thấy bài viết
  hoặc đáp án chi tiết. Bấm cập nhật để lấy tiến độ mới.
- Admin khóa/mở tài khoản, thu hồi/xác minh liên kết mẫu, xem audit, nhập và phát hành học liệu.
  Sau khi thu hồi liên kết, yêu cầu mới từ phụ huynh không được trả tiến độ học sinh.
- Để demo nhiều vai trò đồng thời, dùng hồ sơ trình duyệt hoặc cửa sổ riêng tư khác nhau.
  Các tab cùng hồ sơ chia sẻ cookie.

Liên kết và lớp ban đầu là dữ liệu giả. Bản hiện tại chưa có quản lý nhiều lớp hoàn chỉnh.

### Nhập học liệu

Admin nhập bằng biểu mẫu hoặc JSON chứa `items`, mỗi dòng có đúng
`stable_key, unitId, title, text, source`. Lô tối đa 50 dòng và 200.000 byte.
Có lỗi thì cả lô bị từ chối. Đọc bản nháp trước khi phát hành.

Nhập lại stable_key tạo phiên bản mới. Bản đã phát hành không bị sửa/xóa/ghi đè.
Học sinh thấy phiên bản đã phát hành mới nhất trong chương tương ứng.
Nội dung nhập là tài liệu bổ sung, chưa thay thế ngân hàng câu hỏi chính.

Xem **[hướng dẫn nhóm chi tiết, mẫu JSON, giới hạn trường và xử lý lỗi](C_APPLICATION_SOURCE/app/README.md)**.

## 4. Dịch vụ AI và skeleton cũ

### Dịch vụ gợi ý tùy chọn ở cổng 8000

Bản nhóm vẫn dùng được khi dịch vụ AI tắt, nhờ gợi ý tại chỗ.
Dịch vụ Python hiện dùng mock provider, chưa có LLM/RAG hoàn chỉnh.

~~~powershell
Set-Location 'D:\English-Grade6-Learning-App\C_APPLICATION_SOURCE\ai-service'
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
~~~

Nếu đã có .venv hợp lệ thì bỏ qua bước tạo. Cài thư viện cần mạng.
Kiểm tra bằng `Invoke-RestMethod 'http://127.0.0.1:8000/v1/health'`.
Bản nhóm chỉ gửi nhãn chủ đề sang dịch vụ này; AI không có quyền thay đổi điểm.

### Skeleton cũ ở cổng 4000

Chỉ chạy khi cần đối chiếu hoặc phát triển skeleton.

~~~powershell
Set-Location 'D:\English-Grade6-Learning-App'
npm.cmd run legacy:start
~~~

Xem [runbook skeleton](F_DEPLOYMENT_AND_OPERATIONS/DEMO_LOCAL_SKELETON.md).
Skeleton dùng header quyền demo và JSON tiến độ, không có xác thực thật như bản nhóm.
Skeleton không được mở bởi lệnh start/dev mặc định. Dữ liệu JSON cũ được giữ nguyên,
không tự nhập vào SQLite và không dùng để phát triển chức năng mới song song.

## 5. Kiểm thử và bằng chứng

### Kiểm thử bản nhóm

Từ thư mục gốc, chạy lệnh sau.

~~~powershell
Set-Location 'D:\English-Grade6-Learning-App'
npm.cmd test
~~~

Tests dùng database trong bộ nhớ hoặc tệp tạm, không reset dữ liệu app/data.
Không cần website hoặc dịch vụ Python đang chạy.

Kiểm thử Chrome cần Chrome và Playwright. Trên máy đã có thư viện đi kèm CLI,
dùng đường dẫn hiện có như sau.

~~~powershell
$env:NODE_PATH = "$env:APPDATA\npm\node_modules\@playwright\cli\node_modules"
npm.cmd --prefix C_APPLICATION_SOURCE/app run test:e2e
~~~

Máy chưa có Playwright xem cách chuẩn bị trong [hướng dẫn app](C_APPLICATION_SOURCE/app/README.md).
Bài test tạo máy chủ và tài khoản tạm, không dùng hồ sơ Chrome hay mật khẩu thật.
Chưa có script lint/typecheck trong gói app JavaScript; đừng báo các kiểm tra này đạt
hoặc gọi script không tồn tại.

### Kiểm thử skeleton

Lệnh `npm.cmd --prefix C_APPLICATION_SOURCE/backend run smoke` cần dịch vụ AI ở 8000.
Smoke mở backend riêng và tệp tiến độ tạm. Đây là bộ kiểm thử của skeleton,
không thay thế tests của bản nhóm.

### Bằng chứng gần nhất ngày 07/12/2026

| Kiểm tra | Kết quả đã ghi nhận | Giới hạn |
|---|---|---|
| Unit/API/storage/security/content/glossary/account | 12/12 đạt | Chỉ phạm vi tests hiện có |
| Chrome E2E rộng 390 px | Bốn vai trò, nhật ký, quiz, mở khóa, nhập/phát hành đạt | Không thay UAT với người thật |
| 20 phiên riêng biệt | GET p95 380,1 ms; 20 lần lưu nhật ký đọc lại đúng | Một đợt local, không tính đăng nhập/tải dài hạn |
| Graphify mã bản nhóm | 117 nút, 269 liên kết | Graph có thể cũ sau các lần sửa tiếp |

Không coi kết quả cũ là kết quả chạy trong phiên hiện tại.
Chi tiết tại [STATUS](C_APPLICATION_SOURCE/app/STATUS.md).

## 6. Bản đồ tài liệu và mã nguồn

~~~text
English-Grade6-Learning-App/
├── README.md
├── AGENTS.md
├── CLAUDE.md
├── CONTRIBUTING.md
├── A_PROJECT_MANAGEMENT_DOCUMENTATION/
│   └── 07_Tai_lieu_ky_thuat/
│       ├── project/       WBS, VER-001, baseline, change log
│       ├── architecture/  C4, ADR, database, API
│       ├── research/      Phân tích đối thủ
│       └── design/        Prototype
├── B_AI_ASSISTANT/         Trợ lý phát triển, policy, prompts
├── C_APPLICATION_SOURCE/  Ứng dụng chạy được (app/), skeleton backend, frontend, ai-service, database
├── D_EDUCATIONAL_CONTENT/ Cấu trúc học liệu và nguồn
├── E_TESTING_QUALITY_ASSURANCE/  Test plan, test cases, UAT
├── F_DEPLOYMENT_AND_OPERATIONS/ Hướng dẫn và runbook
├── G_Luu_Tru/              Lưu trữ
├── graphify-out/           Đồ thị tài liệu chung
└── Nhom2_QLDACNTT/         Kho Git nhóm — chỉ trên máy, không thuộc repo này
    ├── README.md
    ├── AGENTS.md
    ├── TaiLieuThanhVienTrongNhom/
    ├── Nguyễn_Hoàng_Huy_2380612877_v1/
    └── app/               Bản ứng dụng cổng 4100
~~~

Trong app, auth.mjs phụ trách phiên; school.mjs phụ trách lớp, quyền và tiến độ;
learning.mjs/exercises.mjs chấm bài; content.mjs quản lý phiên bản học liệu;
server.mjs nối API; public chứa giao diện. Mỗi module có các tests liên quan.

Các tài liệu nên đọc theo nhu cầu gồm
[hồ sơ quản lý](A_PROJECT_MANAGEMENT_DOCUMENTATION/README.md),
[mục lục kỹ thuật](A_PROJECT_MANAGEMENT_DOCUMENTATION/07_Tai_lieu_ky_thuat/README.md),
[Scope Baseline](A_PROJECT_MANAGEMENT_DOCUMENTATION/07_Tai_lieu_ky_thuat/project/DOC-005_BT02_SCOPE_BASELINE.md),
[lộ trình phiên bản](A_PROJECT_MANAGEMENT_DOCUMENTATION/07_Tai_lieu_ky_thuat/project/VER-001_VERSION_ARCHITECTURE.md),
[WBS chuẩn](A_PROJECT_MANAGEMENT_DOCUMENTATION/07_Tai_lieu_ky_thuat/project/WBS.csv),
[ADR](A_PROJECT_MANAGEMENT_DOCUMENTATION/07_Tai_lieu_ky_thuat/architecture/adr/README.md)
và [Change Log](A_PROJECT_MANAGEMENT_DOCUMENTATION/07_Tai_lieu_ky_thuat/project/CHANGE_LOG.md).

Tài liệu nghiệp vụ thành viên nằm trong
`Nhom2_QLDACNTT/TaiLieuThanhVienTrongNhom` (chỉ có trên máy).
Giữ nguồn gốc, ghi nhận khác biệt với baseline. Không tự sửa tài liệu thành viên cho khớp mã.

## 7. Bàn giao cho phiên AI khác

### Thứ tự đọc tối thiểu

1. Yêu cầu mới nhất của người dùng và README này.
2. [AGENTS gốc](AGENTS.md), `Nhom2_QLDACNTT/AGENTS.md` nếu làm trong kho nhóm trên máy.
3. [Hồ sơ quản lý](A_PROJECT_MANAGEMENT_DOCUMENTATION/README.md), VER-001 và WBS liên quan.
4. [hướng dẫn app](C_APPLICATION_SOURCE/app/README.md), [STATUS](C_APPLICATION_SOURCE/app/STATUS.md)
   và [ADR local](C_APPLICATION_SOURCE/app/ADR-LOCAL-001.md).
5. Truy vấn Graphify, sau đó đọc module và test thực tế liên quan.
   Skill dự án cục bộ ở [.agents/skills/linguaflow-project/SKILL.md](.agents/skills/linguaflow-project/SKILL.md).

Đọc thêm tài liệu nghiệp vụ phù hợp nếu thay đổi chức năng. Không cần nạp toàn bộ
thư mục tài liệu hoặc dataset vào một lần. Tránh suy luận rằng file thiết kế đồng nghĩa với chức năng đã chạy.

### Khôi phục trạng thái trước khi sửa

- Kiểm tra cwd, Git status của cả kho cha và kho nhóm.
- Xác định yêu cầu đang nhắm bản 4100, skeleton 4000 hay tài liệu.
- Đọc package.json và script trước khi chọn lệnh kiểm chứng.
- Kiểm tra endpoint health với timeout nếu cần trạng thái runtime.
  PID được ghi ở chat cũ có thể đã đổi; không dừng tiến trình chỉ dựa vào PID cũ.
- Truy vết WBS và đọc phần đã có trước khi thêm module mới.
- Đọc danh sách việc còn lại trong STATUS; dùng code/test để giải quyết khác biệt.
- Thực hiện phạm vi đã được người dùng cho phép. Không yêu cầu duyệt lại thao tác đã được
  cấp quyền, nhưng phải xin phép cho hành động rủi ro cao hoặc vượt phạm vi.
- Sau thay đổi, chạy kiểm chứng liên quan, ghi kết quả thật, cập nhật tài liệu và đồ thị khi cần.
  Chỉ sửa tài liệu thì kiểm tra liên kết/định dạng, không ghi rằng ứng dụng vừa được chạy thử.

### Những điều phiên tiếp theo cần biết

- Chỉ phát triển mã ứng dụng tại C_APPLICATION_SOURCE/app. Kho cha, kho nhóm và lệnh
  start/dev ở C_APPLICATION_SOURCE/backend đều trỏ đến mã này, cổng 4100, cùng SQLite.
  Không tạo bản sao hoặc tách thêm kho dữ liệu. Skeleton 4000 chỉ mở qua lệnh legacy.
- Hai kho đang có thay đổi chưa commit và các đường dẫn bị xóa từ trước.
  Không dùng reset/clean/restore để làm sạch hiện trạng.
- PostgreSQL, JWT, React và LLMProvider là mục tiêu kiến trúc chưa được đáp ứng đầy đủ
  trong app. Quyết định local không tự chuyển thành phê duyệt kiến trúc production.
- Điểm chính do backend tính. Hoàn thành chương cần 3/3, hai học kỳ độc lập.
- Phụ huynh chỉ nhận dữ liệu tổng hợp khi liên kết hoạt động.
- Học liệu PUBLISHED bất biến, sửa bằng phiên bản mới có cùng stable_key.
- Mật khẩu demo và DB nằm trong app/data, không đọc để đưa vào prompt hoặc gửi cho CLI AI.
- Bài luyện bổ sung đã lưu lịch sử đúng/sai, không thay đổi điều kiện mở chương.
  Học liệu nhập chưa thay thế câu hỏi chính.
- AI gợi ý mẫu không chứng minh đã có RAG/LLM. Chưa đạt nghiệm thu 90%.

### Nội dung có thể gửi cho phiên AI tiếp quản

~~~text
Tiếp tục dự án LinguaFlow tại D:\English-Grade6-Learning-App.
Đọc README.md, AGENTS.md và hướng dẫn trong Nhom2_QLDACNTT trước khi thao tác.
Kiểm tra cả hai kho Git, giữ nguyên dữ liệu và thay đổi chưa commit.

Một ứng dụng chung ở C_APPLICATION_SOURCE/app, cổng 4100, Node/SQLite.
Chạy npm start từ kho cha hoặc kho con đều mở ứng dụng này.
Skeleton 4000 là bản tham khảo qua lệnh legacy. AI mẫu vẫn ở cổng 8000.
Đọc STATUS.md và ADR-LOCAL-001.md trong app để biết bằng chứng và giới hạn.
Truy vấn Graphify nếu khả dụng, rồi mở mã nguồn/test liên quan.

Đối chiếu nhiệm vụ tôi giao trong phiên này với WBS và tái sử dụng code có sẵn.
Làm từng phần nhỏ trong quyền đã cấp, chạy kiểm thử phù hợp, sửa lỗi và cập nhật tài liệu.
Không đọc .env hoặc mật khẩu, không xóa dữ liệu, không push/merge/deploy khi chưa được phép.
Không tự công bố 90% hoặc hoàn thành MVP dựa trên số file, màn hình hay test.
Báo cáo tiếng Việt: thay đổi, đường dẫn, lệnh kiểm chứng, kết quả và việc còn thiếu.
~~~

Mẫu trên cung cấp ngữ cảnh. Người dùng vẫn cần nêu nhiệm vụ cụ thể hoặc yêu cầu tiếp tục
đối với phiên mới; tài liệu không thay thế quyền truy cập công cụ/hệ điều hành.

## 8. Công cụ CLI

### Truy vấn đồ thị mã

Từ thư mục gốc, dùng môi trường thư viện đã có trên máy này.

~~~powershell
Set-Location 'D:\English-Grade6-Learning-App'
$env:PYTHONPATH = (Resolve-Path 'graphify-out\.deps').Path
$env:PYTHONUTF8 = '1'
graphify query school_school --graph C_APPLICATION_SOURCE/app/graphify-out/graph.json --budget 600
~~~

Đồ thị chung ở [graphify-out/graph.json](graphify-out/graph.json).
Đồ thị riêng của app ở
[C_APPLICATION_SOURCE/app/graphify-out/graph.html](C_APPLICATION_SOURCE/app/graphify-out/graph.html).

Sau nhóm thay đổi mã trong app, cập nhật giới hạn tại thư mục đó.

~~~powershell
Set-Location 'D:\English-Grade6-Learning-App\C_APPLICATION_SOURCE\app'
graphify update .
~~~

Các lệnh trên cần Graphify và .deps đã cài. Nếu thiếu, đọc skill Graphify đã cài và
`graphify --help` trước khi dùng hoặc chuẩn bị môi trường. Không bịa tham số.
Không quét toàn kho nhóm, tài liệu cá nhân, dataset nhị phân hoặc tệp bí mật.
Không ghi đè đồ thị tài liệu chung bằng đồ thị mã app.

### Huy động công cụ AI

Đã từng tìm thấy Codex, Claude, Gemini, Copilot, AGY và OmniRoute trên máy.
Phiên mới phải kiểm tra lại bằng Get-Command và --help; có executable chưa có nghĩa
đã đăng nhập, cấu hình đúng hoặc có dịch vụ chạy.

Giao nhiệm vụ hẹp cho từng tác nhân, xác định file được sửa, tránh cùng sửa một file.
Ưu tiên tác vụ độc lập như rà soát, UI, test hoặc đối chiếu yêu cầu.
Không gửi dữ liệu học sinh, mật khẩu hoặc cấu hình bí mật cho tác nhân ngoài.
Không tắt cơ chế quyền hoặc vượt chặn công cụ để gọi thêm AI.

Kết quả CLI là đầu vào để kiểm chứng. Đã có cảnh báo rà soát không đúng vì chưa thấy
lớp xác thực; phải đối chiếu mã thực tế trước khi áp dụng. Không thay test bằng nhận xét của AI.

## 9. Dữ liệu, bảo mật và xử lý lỗi

### Bảo toàn dữ liệu

DB bản nhóm ở `C_APPLICATION_SOURCE/app/data/school.sqlite`.
Muốn sao lưu, dừng máy chủ và sao chép toàn bộ app/data vào nơi riêng có ngày rõ ràng.
Bản sao có tệp mật khẩu, cần bảo vệ như dữ liệu gốc.
Trước khi phục hồi, giữ bản sao dữ liệu đang có.

Không đọc/in .env*, khóa hoặc token. Không đưa dữ liệu học sinh thật vào demo/AI.
Dataset là tài liệu tham khảo, không được sao chép toàn bộ SGK/audio để phát hành.
Tài liệu thành viên, bản sao cá nhân và thay đổi Git có sẵn phải được giữ nguyên.

### Lỗi thường gặp

| Hiện tượng | Hướng xử lý |
|---|---|
| npm.ps1 bị chặn | Dùng npm.cmd |
| node:sqlite không có | Đối chiếu Node; bản đã kiểm thử là 22.23.5 |
| Cổng 4100 đang dùng | Kiểm tra đúng ứng dụng đang chạy; dừng ở terminal của nó nếu cần mở lại |
| localhost trả 403 | Dùng http://127.0.0.1:4100/ |
| API state trả 401 | Đăng nhập, hoặc kiểm tra phiên đã hết 15 phút |
| Mật khẩu sai/khóa | Người dùng đối chiếu tệp local; chờ khóa tạm hoặc nhờ admin mở khóa |
| Không có tiếng đọc | Kiểm tra âm lượng, giọng tiếng Anh và speechSynthesis |
| Graphify thiếu networkx | Kiểm tra PYTHONPATH trỏ graphify-out/.deps đúng như trên |
| Bản 4000 khác 4100 | Hai dữ liệu và luồng riêng; dùng đúng bản cần kiểm tra |
| Thiếu script typecheck/lint | Đọc package.json, không áp lệnh từ thiết kế vào gói local |
| Không thấy bài vừa nhập | Phải phát hành bản nháp, chọn đúng chương, tải lại dữ liệu |

Hướng dẫn chi tiết hơn nằm trong [hướng dẫn app](C_APPLICATION_SOURCE/app/README.md).

## 10. Việc còn lại và điều kiện nghiệm thu

Công việc tiếp theo phải được chọn theo WBS và yêu cầu hiện tại, không tự mở rộng toàn bộ hệ thống.

| Nhóm việc | Bằng chứng còn cần |
|---|---|
| Hoạt động học | Đối soát từng hoạt động, nguồn, mẫu luyện và rubric với tài liệu nhóm |
| Bài tập | Đủ ngân hàng theo SRS, trải nghiệm tương tác của các dạng bài |
| AI Tutor | Provider thực, truy xuất kiến thức, kiểm chứng Answer Guard và chất lượng gợi ý |
| Kiến trúc | Kế hoạch chuyển và kiểm thử PostgreSQL/Prisma, phiên, API/module đích |
| Vận hành | Staging, migration, sao lưu/phục hồi được diễn tập, tải trang và tải kéo dài |
| Nghiệm thu | Danh sách Must có mẫu số rõ, kết quả từng kịch bản, người thử và biên bản |

Theo tiêu chí được đối chiếu trong STATUS, mốc 90% cần ≥90% kịch bản bắt buộc đạt,
không còn lỗi chặn và ≥90% người thử hoàn thành luồng học–làm bài–xem kết quả trong 5 phút.
AI không được tự tạo kết quả UAT, phê duyệt giáo viên hoặc tỷ lệ hoàn thành.

## Nhật ký README

Ngày 07/12/2026, cập nhật hướng dẫn gốc và bàn giao AI, phân biệt bản nhóm/skeleton,
bổ sung lệnh chạy, dữ liệu, test, Graphify và phần chưa đạt. Giữ thông tin nhóm và liên kết
tài liệu gốc. Lần sửa README này không đổi mã nguồn, không di chuyển dữ liệu và không
chạy lại kiểm thử ứng dụng.
