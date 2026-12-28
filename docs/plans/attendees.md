# Kế hoạch theo TDD: ghi số người dự và không vượt sức chứa

## Quy tắc

1. Mỗi lịch có số người dự là số nguyên từ 1.
2. Số người dự không vượt sức chứa của phòng.
3. Lịch cũ chưa có số người dự vẫn xem và hủy được.

## Task và điểm dừng (chia theo rủi ro — 3 lô)

| Lô | Task | Nội dung | File chính | Trạng thái |
|---|---|---|---|---|
| Lô 1 | 1 | Thêm cột `attendees INTEGER` (cho phép `NULL`) vào bảng `bookings`, cơ sở dữ liệu cũ vẫn chạy và idempotent | `server/db.js` | **Xong** (`3601c7a`) |
| Lô 1 | 2 | Hàm kiểm số người theo sức chứa (`validateAttendees(value, capacity)`) | `src/attendees.js` | **Xong** (`3601c7a`) |
| **Điểm dừng 1** | — | Chạy `npm test` (12/12 pass), đọc `git diff`, thử nâng cấp trên `server/data.db` tạo từ commit gốc `eb711ac`, quyết định sửa plan trước khi qua Lô 2 | `answers.md`, `evidence/` | **Đã kiểm** |
| Lô 2 | 3 | API `POST /api/bookings` (đặt một lịch) nhận/kiểm/lưu `attendees`; cập nhật `GET /api/bookings` trả kèm `b.attendees`; chốt quy ước tương thích với `tests/support/app-server.js` (`app.book()`) | `server/index.js` | Chưa làm |
| Lô 2 | 4 | Đặt lặp hằng tuần dùng chung `validateAttendees`, kiểm và lưu `attendees` cho từng buổi trong transaction | `server/index.js` | Chưa làm |
| **Điểm dừng 2** | — | Chạy `npm test` (API đặt đơn & đặt lặp), đọc `git diff`, thử gọi API với dữ liệu hợp lệ/vượt sức chứa/lịch cũ (`null`) | — | Chưa làm |
| Lô 3 | 5 | Ô nhập `"Số người"` trên form Đặt phòng, dùng chung `validateAttendees` để báo lỗi thân thiện trên UI | `src/BookingForm.jsx` | Chưa làm |
| Lô 3 | 6 | Hiện số người trên thẻ ở `"Lịch của tôi"`; với lịch cũ (`attendees === null`) hiển thị `"Chưa ghi số người"` (không hiện `null`/`NaN`) | `src/MyBookingsView.jsx` | Chưa làm |
| **Điểm dừng 3** | — | Chạy `npm test` + `npm run build`, đọc `git diff`, kiểm tra giao diện web trên desktop & mobile theo `AGENTS.md` | — | Chưa làm |

## Thay đổi so với bản plan gốc sau Điểm dừng 1

1. Chốt file chính của Task 2 là `src/attendees.js` (không gộp vào `src/date.js`).
2. Bổ sung vào Task 3 việc cập nhật `GET /api/bookings` để trả thêm `b.attendees` và quyết định rõ cách xử lý `tests/support/app-server.js` (`app.book()` chưa gửi `attendees`).
3. Ghi rõ yêu cầu hiển thị lịch cũ (`attendees === null`) ở Task 6.
4. Bổ sung 3 điểm dừng theo rủi ro (sau Task 2, sau Task 4, sau Task 6).
