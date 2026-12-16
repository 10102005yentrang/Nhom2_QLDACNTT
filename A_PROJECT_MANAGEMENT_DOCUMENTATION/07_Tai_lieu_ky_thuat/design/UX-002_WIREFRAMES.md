# UX-002 — Wireframes và luồng màn hình

| Thuộc tính | Giá trị |
|---|---|
| Phiên bản | v0.2 — thêm dashboard Parent; chờ nhóm/GVHD duyệt · 2026-12-05 |
| Prototype tương tác | [prototype/index.html](prototype/index.html) (mở bằng trình duyệt) |
| Liên quan | [UX-001](UX-001_DESIGN_SYSTEM.md), [ARC-004 AD-01](../architecture/ARC-004_SEQUENCE_ACTIVITY.md) |

## 1. Bản đồ màn hình

```mermaid
flowchart LR
    L[Đăng nhập] --> HS[Trang chủ HS<br/>Bản đồ Unit]
    L --> GV[Trang chủ GV]
    L --> PH[Dashboard phụ huynh<br/>liên kết ACTIVE]
    L --> AD[Trang chủ Admin]
    HS --> LS[Lesson] --> QZ[Làm Quiz + AI Tutor] --> RS[Kết quả + Giải thích]
    HS --> RV[Ôn tập hôm nay]
    GV --> CL[Lớp] --> HM[Heatmap] --> ST[Chi tiết HS]
    PH --> PD[Tiến độ tổng hợp của con]
    AD --> CV[Phiên bản học liệu] --> ED[Soạn nội dung DRAFT]
    AD --> US[Người dùng & lớp]
```

## 2–9. Danh sách màn hình

| § | Màn hình | Vai trò | Phiên bản (VER-001) |
|---|---|---|---|
| 2 | Đăng nhập | Tất cả | v0.5 |
| 3 | Trang chủ HS — bản đồ "Ngôi trường mới" 12 Unit | HS | v0.5 |
| 4 | Lesson — từ vựng (thẻ, nghe TTS) và ngữ pháp | HS | v0.5 |
| 5 | Ôn tập hôm nay (Leitner) | HS | v0.7 |
| 6 | Trang chủ GV, heatmap | GV | v0.7 |
| 7 | Admin — phiên bản học liệu | Admin | v0.5 |
| 8 | Học tập: Quiz, Kết quả, AI Tutor | HS | v0.7 / v0.9 |
| 9 | Dashboard tiến độ tổng hợp của con | Parent, chỉ HS có liên kết ACTIVE | v0.7 |

## 3. Trang chủ học sinh

```
┌──────────────────────────────────────────────────────────┐
│ LinguaFlow            🔥 Lớp 6A: 12 ngày      👤 Minh     │
├──────────────────────────────────────────────────────────┤
│ Chào Minh! Hôm nay ôn 6 từ ⏱ 5 phút   [ Ôn ngay ]        │
│                                                          │
│   (1)✓──(2)●──(3)🔒──(R1)🔒──(4)🔒 ...                   │
│  My New  My     My                                       │
│  School  House  Friends                                  │
│                                                          │
│ Đang học: Unit 2 · A Closer Look 2 · 60%  [ Học tiếp → ] │
└──────────────────────────────────────────────────────────┘
```

## 6. Heatmap giáo viên

```
Lớp 6A · Unit 1 · Phiên bản học liệu A          [Unit ▾] [Xuất CSV]
                 HT đơn   -s/-es  do/does  HT tiếp diễn  Từ vựng
Học sinh 01       92%      40% ▲   75%      88%           95%
Học sinh 02       85%      55%     60%      70%           90%
...
TB lớp            86%      48%     68%      81%           91%
▲ = điểm yếu của lớp → bấm để xem câu sai phổ biến
```

## 7. Admin — phiên bản học liệu

```
Global Success 6
┌────────┬────────────┬────────────┬──────────┬─────────────────────┐
│ Nhãn   │ Trạng thái │ Phát hành  │ Lớp dùng │ Thao tác            │
├────────┼────────────┼────────────┼──────────┼─────────────────────┤
│ A      │ PUBLISHED  │ 2026-12-20 │ 6A, 6B   │ Clone · Xem         │
│ B      │ DRAFT      │ —          │ —        │ Sửa · Kiểm tra · Phát hành │
└────────┴────────────┴────────────┴──────────┴─────────────────────┘
⚠ Phiên bản đã phát hành không sửa được. Muốn sửa → Clone.
```

## 8. Học tập

### 8.1 Làm Quiz
```
Unit 1 · Quiz: Present simple            Câu 3/6   ●●●○○○
┌────────────────────────────────────────────────┐
│ My teacher ___ (watch) the news every evening. │
│ [ watch                     ]                  │
└────────────────────────────────────────────────┘
[💡 Gợi ý 1 (−1 XP)]                [Câu tiếp →]
```

### 8.2 Kết quả
Điểm, danh sách câu ✓/✗, giải thích chuẩn từng câu, nút **"Hỏi AI vì sao"** và **"Luyện thêm 3 câu"** (không tính điểm).

### 8.3 AI Tutor panel
```
┌─ 🤖 Gia sư LinguaFlow ─────────── Kiến thức: Hiện tại đơn (-s/-es) ─┐
│ Em để ý chủ ngữ "My teacher" nhé — đó là một người hay nhiều người? │
│ Với chủ ngữ như vậy, động từ ở thì hiện tại đơn có thay đổi gì không? │
│                                                                      │
│ [Gợi ý tiếp (−2 XP)]  [Ví dụ khác]  [Luyện thêm]      👍  👎          │
└──────────────────────── AI gợi ý · không có đáp án ─────────────────┘
```
- Trước khi nộp: chỉ có Gợi ý 1 → Gợi ý 2; nút "Giải thích đầy đủ" bị khóa với nhãn "Nộp bài để mở".
- Khi AI tắt/chậm: nội dung lấy từ giải thích chuẩn, nhãn đổi thành "Giải thích chuẩn".
- Thẻ **Proactive** xuất hiện khi sai ≥ 2 lần cùng knowledge point: "Có vẻ phần *-s/-es* hơi khó. Em muốn gia sư gợi ý không?"

## 9. Kiểm tra khả dụng
Thử với 3 HS lớp 6 (con em người quen, có sự đồng ý của phụ huynh, không ghi hình, không thu dữ liệu cá nhân) hoặc 3 sinh viên đóng vai: hoàn thành nhiệm vụ "làm Quiz Unit 1 và dùng gợi ý" không cần hướng dẫn ≥ 2/3 người.

## 10. Dashboard phụ huynh / người giám hộ

Chỉ hiển thị tiến độ tổng hợp và bài học đã hoàn thành của HS được nhà trường xác minh liên kết. Không hiển thị đáp án, câu trả lời chi tiết, hội thoại AI hoặc dữ liệu HS khác. Mọi request phải được kiểm tra liên kết ACTIVE ở Backend; thu hồi liên kết có hiệu lực ngay.

```text
┌──────────────────────────────────────────────────────┐
│ LinguaFlow       Tiến độ học tập của con       👤 PH  │
├──────────────────────────────────────────────────────┤
│ Học sinh: Minh (liên kết đã xác minh)                 │
│ Unit đã hoàn thành: 5 / 12                            │
│ Bài học gần đây: My New School · 3 bài đã hoàn thành  │
│ Gợi ý đồng hành: Ôn lại từ vựng Unit 2                │
│                                  [Đăng xuất]           │
└──────────────────────────────────────────────────────┘
```
