# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | `tôi có đề bài này, bạn hoàn thiện giúp tôi bài làm` (kèm đề bài `[Phân tích] Đặt điểm dừng ở đâu cho sáu task`, `ex11/app`, `docs/plans/attendees.md`, và `templates/ai-log.md`) | Phân tích 2 cách chia lô (Cách A chia đều [1–2–3]·[4–5–6], Cách B chia theo rủi ro [1–2]·[3–4]·[5–6]), chọn Cách B, chạy TDD cho Lô 1 (Task 1–2), thử nghiệm nâng cấp DB cũ từ commit gốc `eb711ac`, cập nhật `docs/plans/attendees.md`, `answers.md`, `ai-log.md` và `evidence/`. | Kiểm từng bước qua `npm test`, `git diff -- tests`, log nâng cấp `server/data.db` từ commit gốc `eb711ac`, và mutation test. Quyết định dừng đúng sau Lô 1 để cập nhật plan trước khi qua Lô 2. |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `npm test` | `tests 9, pass 9, fail 0` | Không có | `eb711ac` |
| Đỏ (Lô 1) | `npm test` | `tests 12, pass 9, fail 3` | `Bảng bookings phải có cột attendees`; `DB cũ sau nâng cấp phải có cột attendees`; `ERR_MODULE_NOT_FOUND: src/attendees.js` | `83a60d3` |
| Xanh (Lô 1) | `npm test` | `tests 12, pass 12, fail 0` | Không có | `3601c7a` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Đổi `normalized > capacity` thành `normalized >= capacity` trong `src/attendees.js` (biên bằng đúng sức chứa phòng 6) | **Đỏ** (`tests 12, pass 11, fail 1` — `Task 2: validateAttendees kiểm số nguyên từ 1 đến sức chứa phòng`) | Xác nhận test bắt đúng biên sức chứa, hoàn nguyên lại `normalized > capacity` (xem `evidence/05-mutation-check.txt`). |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- **Lệch gì:** Lần chạy đầu tiên của test Đỏ (`tests/attendees-batch1.test.js`) trên Windows, khi `assert.ok(attendeesCol)` thất bại trước `db.close()`, khối `finally { rmSync(tempDir) }` ném lỗi `EPERM` che mất dòng lỗi assertion thật.
- **Phát hiện bằng cách nào:** Đọc output `evidence/02-batch1-red.txt`, thấy lỗi chính ở Task 1 là `EPERM, Permission denied` thay vì `AssertionError`.
- **Đã xử lý và kiểm lại ra sao:** Bọc `db.close()` và `upgraded.close()` trong `try ... finally` lồng bên trong trước khi `rmSync(tempDir)`, chạy lại `npm test` thấy rõ 3 lỗi đúng kỳ vọng (2 `AssertionError` của Task 1 và 1 `ERR_MODULE_NOT_FOUND` của Task 2), rồi mới commit test đỏ (`83a60d3`).

## 5. Giải thích bằng lời của mình

- **Test nào canh quy tắc, nó gửi gì và mong gì?**
  - `tests/attendees-batch1.test.js` — test 1: khởi tạo DB mới qua `server/db.js`, đọc `PRAGMA table_info(bookings)` và mong có cột `attendees` kiểu `INTEGER`, `notnull = 0` (cho phép `NULL` cho lịch cũ).
  - `tests/attendees-batch1.test.js` — test 2: tạo DB cũ không có cột `attendees` kèm 1 lịch mẫu, chạy `server/db.js` 2 lần liên tiếp (idempotent), mong DB tự thêm cột `attendees`, không lỗi, không mất lịch cũ và `attendees === null`.
  - `tests/attendees-batch1.test.js` — test 3: gọi `validateAttendees(value, 6)` với biên hợp lệ (`1`, `6`, `'4'`), biên sai (`0`, `-1`, `1.5`, `'abc'`, `''`, `null`, `undefined`, `NaN`) và vượt sức chứa (`7`); mong nhận `{ok: true, value}` cho giá trị hợp lệ và `{ok: false, error}` cho giá trị sai.
  - Ngoài ra `evidence/04-legacy-db-check.txt` kiểm trực tiếp trên `server/data.db` do server commit gốc `eb711ac` tạo ra.
- **Bộ test còn chưa canh điều gì?**
  - Chưa canh lớp API (`POST /api/bookings` đặt đơn/đặt lặp và `GET /api/bookings` trả kèm `attendees`) — sẽ làm ở **Lô 2 (Task 3–4)**.
  - Chưa canh giao diện người dùng (form nhập `"Số người"` và hiển thị `"Chưa ghi số người"` cho lịch cũ trên thẻ `"Lịch của tôi"`) — sẽ làm ở **Lô 3 (Task 5–6)**.
  - Chưa canh giá trị `capacity` không hợp lệ (ví dụ phòng có `capacity <= 0`).
