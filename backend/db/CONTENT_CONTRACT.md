# Content contract v0.1 (đề xuất để review)

**Task 1.3.2.1 – Unit 1.** Áp dụng cùng `schema.sql`; nguồn: SRS FR-IMP-01–03, BR-IMP-01–04, FR-EX-01–05, BR-EX-01–04, Data Dictionary (DD-01, TBD-02, TBD-05).

## 1. Data model

Giữ 15 bảng, 19 FK; bổ sung 2 cột `activity.code VARCHAR(64) NOT NULL UNIQUE` và `question.code VARCHAR(96) NOT NULL UNIQUE` (tổng 106 cột). Hai cột này thực hiện BR-IMP-02, giúp import theo mã, không dựa trên ID tự tăng. Các mã duy nhất, không rỗng; sử dụng chữ hoa ASCII, ví dụ dưới đây. Mã không đổi khi đổi thứ tự hiển thị. Không đổi khóa chính, quan hệ hoặc kiểu dữ liệu của các cột cũ.

| Dataset | MySQL | Quy ước |
|---|---|---|
| Unit | unit | code: U01; is_published mặc định false |
| Lesson | lesson | code: U01-GS; unit_id tra bằng mã Unit |
| Activity | activity | code: U01-GS-A01; lesson_id tra bằng mã Lesson; sort_order độc lập với code |
| Question | question | code: U01-GS-A01-Q01; activity_id tra bằng mã Activity |
| Answer | answer_key | question_id tra bằng mã Question; một dòng/đáp án chấp nhận; source_ref bắt buộc |
| Resource | media_asset | track_code (kèm tập); url thật; public_id khi dùng Cloudinary; license_status |
| Source / verification | activity.content_json / question.options_json / answer_key.source_ref | thông tin đối chiếu và trạng thái; không đặt đáp án trong JSON công khai |
| Vocabulary / Can Do | vocabulary / can_do_item | gắn theo Unit |

### JSON linh hoạt

`activity.content_json` phải là object; `question.options_json` là object hoặc SQL NULL. Đề xuất các key: 

- `required`, `published`: boolean tại activity; mặc định do loader đặt false nếu thiếu.
- `source_ref`: object chứa `book`, `volume`, `page`, `activity` và khi cần `question`. Dữ liệu thật phải có nguồn; không đoán trang.
- `verification_status`: VERIFIED hoặc PENDING; chỉ VERIFIED sau khi đối chiếu nguồn.
- `media_refs`: array mã resource trong manifest nội bộ; loader phân giải sang media_id thực khi có file hợp lệ, lưu các media_id trong DB. Audio chính đi vào `audio_id`. Không tạo URL giả cho media đang thiếu.
- `blocks`: nội dung hiển thị theo thứ tự (đoạn đọc, hướng dẫn, ví dụ, hình).
- `checklist` và `post_submit`: tiêu chí SELF và mẫu đối chiếu sau nộp; API không serialize toàn bộ content_json. Chỉ trả fields cho phép trước nộp; đáp án, lời thoại nghe cần ẩn, bài mẫu sau nộp phải đi qua server.
- `options_json`: object mang `choices` (array các object id/label), nguồn và trạng thái; cho phép cấu hình thêm theo dạng bài. Không lưu `correct`, `answer` hoặc đáp án trong choices.

## 2. 5 dạng bài lõi

| activity_type (đề xuất) | Question / accepted_value |
|---|---|
| MCQ | mỗi câu một lựa chọn; lưu ID option dạng text |
| TRUE_FALSE | mỗi mệnh đề một Question; lưu `TRUE` hoặc `FALSE` |
| FILL_BLANK | mỗi chỗ trống một Question; lưu văn bản, có nhiều answer_key nếu có biến thể hợp lệ |
| MATCHING | mỗi mục/cặp một Question; lưu mã đích trong accepted_value |
| CLASSIFICATION | mỗi mục cần phân loại một Question; lưu mã nhóm |
| FREE_TEXT, SPEAKING, PROJECT | grading_mode SELF, không chấm khớp chuỗi; mẫu/rubric trả sau nộp |
| READ_ONLY | grading_mode NONE; không có điểm hoặc answer_key bắt buộc |

`EXACT` cho ID và câu không chuẩn hóa; `NORMALIZED` cho text theo BR-EX-03 (chờ nhóm duyệt). Với câu nhiều thành phần, ưu tiên chia thành từng Question theo BR-EX-04; không nhét nhiều đáp án đúng vào chuỗi phân cách. Dạng bài bổ sung chưa được chốt, không tuyên bố hoàn tất mọi dạng.

### Ví dụ dev tự tạo (không phải SGK)

```json
{
  "unit_code": "U01",
  "lesson_code": "U01-GS",
  "activity": {
    "code": "U01-GS-A01",
    "sort_order": 1,
    "skill": "VOCAB",
    "activity_type": "MCQ",
    "grading_mode": "AUTO",
    "instruction": "Choose the school object.",
    "content_json": {
      "required": true,
      "published": false,
      "verification_status": "PENDING",
      "source_ref": {"book": "DEV_FIXTURE"},
      "media_refs": [],
      "blocks": []
    },
    "questions": [{
      "code": "U01-GS-A01-Q01",
      "sort_order": 1,
      "prompt": "Which object can you write with?",
      "options_json": {"choices": [{"id": "A", "label": "pencil"}, {"id": "B", "label": "chair"}]},
      "points": 1,
      "answers": [{"accepted_value": "A", "match_rule": "EXACT", "is_primary": true, "source_ref": "DEV_FIXTURE"}]
    }]
  }
}
```

Đây chỉ là minh họa mapping (không phải JSON Schema chính thức, không phải dữ liệu nhập sản xuất).

## 3. Quy tắc import và publish (backend/loader cần triển khai)

1. Validate JSON theo type, mã, quan hệ, nguồn, trạng thái, quyền sử dụng; từ chối file lỗi toàn bộ. Bảo đảm mỗi AUTO có ít nhất một question và đúng một answer chính đã đối chiếu. Không xem đáp án chưa kiểm tra là đúng.
2. Mã Unit/Lesson/Activity/Question bất biến, lookup và upsert trong transaction. Kiểm tra mã con không chuyển cha ngoài ý muốn, xung đột sort_order, tham chiếu media, điểm; không xóa lịch sử. Việc đổi thứ tự hoặc đáp án đã dùng phải có quy trình version/review để tránh làm thay đổi lịch sử kết quả. Không dùng SQL `ON DUPLICATE KEY UPDATE` mù với cả hai unique key mã và sort_order.
3. Câu chưa xác minh/thiếu audio hoặc hình được ghi trong manifest/dataset staging, không publish. Chỉ đưa answer đã xác minh vào answer_key sản xuất; chỉ bật Unit khi đầy đủ, đối soát SGK Activity Map và quyền sử dụng. Log mỗi lần nhập; chạy lại không sinh bản ghi trùng.
4. Không push SGK/SGV/audio hoặc đáp án nguồn vào repo public khi chưa có quyền sử dụng; không ghi URL/secret giả. Không đưa đáp án thật lên frontend.
5. Quy tắc này là contract đề xuất, chưa phải import script, API renderer, data chuẩn chính thức hoặc AI model.

## 4. Nâng cấp và kiểm tra

- Database trống: dùng `schema.sql` như hiện tại; seed_dev.sql không thay đổi và chỉ có Unit/Lesson thử.
- Database đã có schema cũ: backup, chạy hai SELECT tiền kiểm trong `migrations/001_content_codes.sql` riêng; nếu có dòng, dừng và xử lý JSON bất tương thích. Sau đó chạy migration một lần bằng MySQL 8.4. Không mount migration vào thư mục init Docker; không dùng `docker compose down -v` để cập nhật DB đang có dữ liệu.
- Backfill lấy mã Lesson + sort_order hiện tại; cần đối chiếu lại trước lần nạp đầu tiên (không đổi mã đã được dùng).
- DDL MySQL tự commit. Chạy thử trên bản sao trước và không chạy lại mù nếu migration dở dang.
- Chạy `smoke_schema.sql` trên database phát triển sạch bằng MySQL client để kiểm tra đường ghi và đọc. Fixture hoàn toàn tự tạo, rollback cuối file. Kiểm tra cả thông tin schema (15 bảng/106 cột/19 FK); smoke chỉ kiểm tra happy-path, chưa bao phủ hết ràng buộc.
- Data Dictionary v0.2 và ERD v0.5 trên nhánh fix/database-schema đã đồng bộ 15 bảng, 106 cột, 19 FK, hai mã code và ràng buộc JSON với schema đã PASS CI. Đây vẫn là bản draft chờ nhóm review; không tự đóng các quyết định nghiệp vụ DD-01/TBD-02.


## Addendum: content import v2.2

See [content_import/CONTRACT_V2_2.md](content_import/CONTRACT_V2_2.md) for the implementation contract and codec mapping that supersedes the earlier proposed grading representation. The SQL schema remains unchanged. Phase 1 dry-runs real staged data; writes synthetic fixtures only into a disposable DB. Do not import or publish real content yet.
