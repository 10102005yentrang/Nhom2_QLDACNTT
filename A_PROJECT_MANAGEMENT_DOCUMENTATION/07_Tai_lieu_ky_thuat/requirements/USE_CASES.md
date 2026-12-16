# DOC-004 — Use Cases

| Thuộc tính | Giá trị |
|---|---|
| Phiên bản | v0.2 — bổ sung use case Parent/Guardian; chờ nhóm/GVHD duyệt · 2026-12-05 |
| Liên quan | [DOC-002 SRS](SRS.md), [ARC-004](../architecture/ARC-004_SEQUENCE_ACTIVITY.md) |

## 1. Sơ đồ use case tổng quát

```mermaid
flowchart LR
    HS([Học sinh])
    GV([Giáo viên])
    PH([Phụ huynh / Người giám hộ])
    AD([Quản trị viên])
    DEV([Thành viên nhóm])
    OL[[Ollama]]

    subgraph LF[LinguaFlow]
        S01((UC-S01 Đăng nhập))
        S02((UC-S02 Xem bản đồ Unit))
        S03((UC-S03 Học Lesson))
        S04((UC-S04 Ôn từ vựng))
        S05((UC-S05 Làm Quiz))
        S06((UC-S06 Xem kết quả & tiến độ))
        S07((UC-S07 Hỏi AI Tutor))
        T01((UC-T01 Xem lớp))
        T02((UC-T02 Xem heatmap))
        T03((UC-T03 Xem bài làm HS))
        P01((UC-P01 Xem tiến độ con))
        P02((UC-P02 Liên kết phụ huynh với HS đã xác minh))
        A01((UC-A01 Quản lý người dùng))
        A02((UC-A02 Quản lý lớp))
        A03((UC-A03 Soạn nội dung Draft))
        A04((UC-A04 Phát hành phiên bản))
        A05((UC-A05 Bật/tắt AI))
    end
    subgraph DA[AI Dev Assistant]
        D01((UC-D01 Hỏi về mã))
        D02((UC-D02 Phân tích lỗi))
        D03((UC-D03 Duyệt patch))
    end

    HS --- S01 & S02 & S03 & S04 & S05 & S06 & S07
    GV --- S01 & T01 & T02 & T03
    PH --- S01 & P01
    GV --- P02
    AD --- S01 & A01 & A02 & A03 & A04 & A05
    AD --- P02
    DEV --- D01 & D02 & D03
    S07 -.include.-> OL
    D02 -.include.-> OL
```

## 2. Đặc tả các use case chính

### UC-S05 — Làm Quiz
| Mục | Nội dung |
|---|---|
| Tác nhân | Học sinh |
| Tiền điều kiện | Đã đăng nhập; lớp của HS được gán phiên bản chương trình đã Published |
| Luồng chính | 1. HS chọn Quiz trong Lesson. 2. Hệ thống tạo attempt, hiện câu hỏi không kèm đáp án. 3. HS trả lời từng câu (lưu tạm). 4. HS nộp. 5. Backend chấm, cập nhật tiến độ. 6. Hiện kết quả và giải thích. |
| Luồng phụ | 3a. Mất mạng → câu trả lời lưu localStorage, gửi lại khi có mạng. 4a. Hết giờ → tự nộp. |
| Hậu điều kiện | `quiz_attempts.status = SUBMITTED`, có điểm; `student_progress` cập nhật |
| Quy tắc | FR-QZ-02, ADR-003 |

### UC-S07 — Hỏi AI Tutor
| Mục | Nội dung |
|---|---|
| Tác nhân | Học sinh; hệ thống phụ: Ollama |
| Tiền điều kiện | AI đang bật (FR-AI-06) |
| Luồng chính | 1. HS bấm "Gợi ý" hoặc thẻ Proactive. 2. Backend kiểm tra quyền, dựng Context Bundle. 3. AI Service sinh gợi ý theo bậc. 4. Hiện câu trả lời kèm nhãn knowledge point, 3 nút (Gợi ý tiếp / Ví dụ khác / Luyện thêm). |
| Luồng phụ | 3a. AI lỗi/chậm → giải thích tĩnh. 1a. Attempt chưa nộp và HS chọn "Giải thích đầy đủ" → hệ thống báo "Nộp bài để xem giải thích đầy đủ". |
| Ngoại lệ | Câu hỏi ngoài chủ đề học tập → AI từ chối nhẹ nhàng, gợi ý quay lại bài |
| Quy tắc | FR-AI-02, ADR-005 |

### UC-A04 — Phát hành phiên bản học liệu
| Mục | Nội dung |
|---|---|
| Tác nhân | Quản trị viên |
| Tiền điều kiện | Có phiên bản Draft |
| Luồng chính | 1. Admin chọn "Kiểm tra trước khi phát hành". 2. Hệ thống liệt kê lỗi (câu hỏi thiếu đáp án, thiếu knowledge point). 3. Không có lỗi → Admin xác nhận. 4. Phiên bản thành Published, ghi audit log. |
| Hậu điều kiện | Phiên bản bất biến; có thể gán cho lớp |
| Quy tắc | FR-CUR-02, ADR-002 |

### UC-T02 — Xem heatmap điểm kiến thức
| Mục | Nội dung |
|---|---|
| Tác nhân | Giáo viên |
| Tiền điều kiện | GV được phân công lớp |
| Luồng chính | 1. GV chọn lớp, chọn Unit. 2. Hệ thống hiện ma trận HS × knowledge point, màu theo tỷ lệ đúng. 3. GV bấm ô → danh sách câu sai. |
| Ngoại lệ | GV truy cập lớp không được phân công → 403 |

### UC-P01 — Xem tiến độ học tập của con
| Mục | Nội dung |
|---|---|
| Tác nhân | Phụ huynh/người giám hộ |
| Tiền điều kiện | Đăng nhập; quan hệ phụ huynh–HS ở trạng thái `ACTIVE` |
| Luồng chính | 1. Phụ huynh mở dashboard. 2. Hệ thống kiểm tra liên kết tại service. 3. Hiện tiến độ tổng hợp và bài học đã hoàn thành của HS được liên kết. |
| Ngoại lệ | Liên kết bị thu hồi hoặc HS không thuộc phụ huynh → `404`; không tiết lộ HS có tồn tại hay không |
| Giới hạn | Không xem câu trả lời chi tiết, hội thoại AI, dữ liệu HS khác; không sửa kết quả |

### UC-P02 — Xác minh và quản lý liên kết phụ huynh–học sinh
| Mục | Nội dung |
|---|---|
| Tác nhân | Admin hoặc GV được phân công lớp |
| Tiền điều kiện | Tài khoản phụ huynh và HS tồn tại; người thao tác có quyền trong phạm vi lớp |
| Luồng chính | 1. Nhân sự nhà trường xác minh quan hệ ngoài hệ thống theo quy trình nhà trường. 2. Admin hoặc GV được phân công tạo liên kết. 3. Hệ thống ghi người xác minh/thời điểm và kích hoạt quyền xem. 4. Khi cần, người có quyền thu hồi liên kết; quyền xem chấm dứt ngay. |
| Ngoại lệ | GV không được phân công lớp hoặc sai vai trò → từ chối; không tạo liên kết và ghi audit event |
| Quy tắc | Chỉ liên kết đã xác minh mới cấp quyền; không cho phụ huynh tự tìm hoặc tự liên kết HS |

### UC-D02 — Phân tích lỗi bằng AI Dev Assistant
| Mục | Nội dung |
|---|---|
| Tác nhân | Thành viên nhóm |
| Luồng chính | 1. Chạy `lf-dev analyze --log error.txt`. 2. Agent tìm file liên quan (chỉ đọc). 3. Đưa nguyên nhân + diff đề xuất. 4. Người dùng duyệt `y/N`. 5. Nếu `y`, ghi file + audit log. |
| Ngoại lệ | Diff chạm file bị cấm trong `policy.yaml` → từ chối, ghi audit |
