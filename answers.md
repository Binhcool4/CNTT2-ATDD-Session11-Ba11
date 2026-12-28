# Phân tích điểm dừng cho kế hoạch sáu task (`docs/plans/attendees.md`)

> Trạng thái: Đã khởi tạo Git tại commit gốc `eb711ac`. Baseline test (`npm test`): **9/9 pass**.

## 1. Đề xuất hai cách chia lô

### Cách A — Chia đều theo số lượng (2 lô × 3 task)

- **Lô 1:** Task 1 (`server/db.js`), Task 2 (`src/attendees.js`), Task 3 (`server/index.js` — đặt một lịch).
- **Lô 2:** Task 4 (`server/index.js` — đặt lặp), Task 5 (`src/BookingForm.jsx`), Task 6 (`src/MyBookingsView.jsx`).

| Tiêu chí | Cách A — Chia đều (2 lô: [1–2–3] · [4–5–6]) |
|---|---|
| **Số lần phải kiểm** | **2 lần** (điểm dừng sau Task 3 và sau Task 6). |
| **Lỗi ở task nào lan sang đâu** | - Lỗi ở **Task 1** (sai migration, `NOT NULL` không có default hoặc mất cột) làm hỏng luôn **Task 3** vì API `POST /api/bookings` ghi vào cột `attendees`.<br>- Lỗi ở **Task 2** (hàm kiểm biên `< 1`, `> capacity`, không phải số nguyên) lan sang **Task 3**.<br>- Ở lô 2, lỗi ở **Task 4** (API đặt lặp không lưu hoặc không kiểm `attendees`) trộn lẫn với lỗi **Task 5** (UI form) và **Task 6** (hiển thị lịch cũ), khó khoanh vùng backend vs frontend. |
| **Lúc nào nhìn thấy web đổi** | Chỉ thấy web đổi ở **điểm dừng 2** (cuối lô 2, sau khi xong cả 6 task). Điểm dừng 1 chỉ kiểm được ở tầng DB/API. |

### Cách B — Chia theo rủi ro (3 lô × 2 task)

- **Lô 1 (rủi ro dữ liệu & quy tắc lõi):** Task 1 (`server/db.js`), Task 2 (`src/attendees.js`).
- **Lô 2 (rủi ro API & transaction):** Task 3 (`server/index.js` — đặt một lịch + trả cột `attendees` khi đọc), Task 4 (`server/index.js` — đặt lặp hằng tuần).
- **Lô 3 (rủi ro thấp — giao diện):** Task 5 (`src/BookingForm.jsx`), Task 6 (`src/MyBookingsView.jsx`).

| Tiêu chí | Cách B — Chia theo rủi ro (3 lô: [1–2] · [3–4] · [5–6]) |
|---|---|
| **Số lần phải kiểm** | **3 lần** (sau Task 2, sau Task 4, sau Task 6). |
| **Lỗi ở task nào lan sang đâu** | - Lỗi ở **Task 1** (hỏng schema DB cũ, crash khi khởi động) bị chặn ngay ở điểm dừng 1, **không lan sang** Task 3–6.<br>- Lỗi ở **Task 2** (sai logic kiểm số người/sức chứa) bị chặn ngay bằng unit test ở điểm dừng 1, **không lan sang** API hay UI.<br>- Lỗi ở **Task 3/4** (sai HTTP status, quên kiểm đặt lặp, vỡ test cũ) bị cô lập ở điểm dừng 2 trong `server/index.js`, **không lan sang** UI.<br>- Lỗi ở **Task 5/6** chỉ ảnh hưởng giao diện hiển thị, DB và API đã kiểm xong trước đó. |
| **Lúc nào nhìn thấy web đổi** | Thấy web đổi ở **điểm dừng 3** (cuối lô 3). Ở điểm dừng 1 kiểm qua test đơn vị + chạy server trên DB cũ; ở điểm dừng 2 kiểm qua test API. |

---

## 2. Cách được chọn và lý do

**Chọn Cách B — Chia theo rủi ro (3 lô: [1–2] · [3–4] · [5–6]).**

**Lý do:**
1. **Cô lập rủi ro cao nhất ngay đầu:** Quy tắc nghiệp vụ bắt buộc *“Cơ sở dữ liệu đang có lịch cũ phải chạy tiếp được”*. Task 1 chạm trực tiếp vào schema SQLite thật (`bookings`), nên phải có điểm dừng kiểm tra migration riêng trên tệp `server/data.db` tạo từ commit gốc trước khi viết API ghi/đọc cột mới.
2. **Xác nhận hàm kiểm quy tắc lõi trước khi nhân rộng:** Task 2 là nền tảng dùng chung cho cả đặt đơn (Task 3), đặt lặp (Task 4) và form UI (Task 5). Kiểm đỏ → xanh hàm thuần ở lô 1 rẻ hơn nhiều so với sửa lỗi lan trên cả server lẫn frontend.
3. **Diff nhỏ, dễ review ở mỗi điểm dừng:** Chỉ 2 task/lô giúp việc đọc `git diff` nhanh, rõ, và nếu phát hiện thiết kế thiếu (ví dụ `GET /api/bookings` chưa trả `attendees`, hoặc test cũ chưa gửi `attendees`) thì sửa plan kịp trước khi làm tiếp.
4. **Đánh đổi chấp nhận được:** Mất thêm 1 lần dừng (3 thay vì 2) và chưa thấy giao diện đổi sớm, nhưng với bài toán có ràng buộc tương thích DB cũ thì an toàn dữ liệu quan trọng hơn tốc độ lên giao diện.

### Kế hoạch kiểm tra cụ thể tại mỗi điểm dừng

| Điểm dừng | Lô | Kiểm gì cụ thể |
|---|---|---|
| **Điểm dừng 1** | Task 1, Task 2 | 1. Chạy `npm test`: tất cả test mới (migration + hàm kiểm `validateAttendees`) đỏ trước khi sửa mã, xanh sau khi sửa; 9 test cũ trong `tests/booking-basics.test.js` vẫn pass.<br>2. Đọc `git diff` và `git status`: kiểm `ALTER TABLE bookings ADD COLUMN attendees INTEGER` cho phép `NULL` để lịch cũ hợp lệ, không xóa/sửa dữ liệu cũ, không chạm vào `tests/` sau commit đỏ.<br>3. Thử thật với DB cũ: chạy server ở commit gốc `eb711ac` để tạo `server/data.db`, rồi chạy bản mới trên đúng tệp đó; kiểm tra schema có cột `attendees`, các lịch cũ còn nguyên và xem/hủy được qua API.<br>4. Quyết định: đi tiếp sang Lô 2 hay sửa plan trước. |
| **Điểm dừng 2** | Task 3, Task 4 | 1. Chạy `npm test`: API đặt một lịch và đặt lặp từ chối `attendees` không hợp lệ (`0`, `-1`, `1.5`, vượt `capacity`, chuỗi rác) với mã `400`; nhận giá trị từ `1` đến `capacity` và lưu đúng vào DB; `GET /api/bookings` trả kèm `attendees` (lịch cũ trả `null`).<br>2. Đọc `git diff`: đảm bảo đặt lặp dùng chung hàm kiểm Task 2 và vẫn rollback sạch khi có tuần trùng.<br>3. Thử thật: gọi `POST /api/bookings` (đơn & lặp) và `GET /api/bookings` bằng dữ liệu thật.<br>4. Quyết định: kiểm lại có cần cập nhật plan trước khi làm UI. |
| **Điểm dừng 3** | Task 5, Task 6 | 1. Chạy `npm test` + `npm run build` đều xanh.<br>2. Đọc `git diff`: kiểm không đổi định dạng `DD/MM/YYYY`, không thêm `<table>`, giữ màu chủ đạo `#b3121b` theo `AGENTS.md`.<br>3. Thử thật trên trình duyệt (máy tính & di động): đặt phòng với số người hợp lệ và vượt sức chứa, mở `Lịch của tôi` thấy đúng số người với lịch mới và không lỗi với lịch cũ (`attendees = null`).<br>4. Quyết định: chốt bàn giao toàn bộ tính năng. |

---

## 3. Giao lô đầu (Task 1 + Task 2) — Bốn việc ở điểm dừng 1

Commit TDD:
- Baseline: `eb711ac` (`chore: baseline ex11/app before attendees feature`)
- Đỏ (test riêng): `83a60d3` (`test(batch1): add red tests for attendees DB migration and validator`)
- Xanh (mã nguồn): `3601c7a` (`feat(batch1): add nullable attendees column migration and validator`)

| Việc ở điểm dừng 1 | Kết quả thực tế | Bằng chứng |
|---|---|---|
| **1. Chạy test (đỏ → xanh)** | - Baseline: **9/9 pass**.<br>- Đỏ (sau khi viết `tests/attendees-batch1.test.js`): **9 pass, 3 fail** (thiếu cột `attendees` ở DB mới, DB cũ chưa migrate, thiếu `src/attendees.js`).<br>- Xanh (sau khi sửa `server/db.js` và tạo `src/attendees.js`): **12/12 pass**.<br>- Thử làm hỏng (`>` thành `>=` ở `src/attendees.js`): **11 pass, 1 fail** (bắt đúng biên `6/6`), sau đó đã hoàn nguyên. | [01-baseline-test.txt](evidence/01-baseline-test.txt), [02-batch1-red.txt](evidence/02-batch1-red.txt), [03-batch1-green.txt](evidence/03-batch1-green.txt), [05-mutation-check.txt](evidence/05-mutation-check.txt) |
| **2. Đọc diff / kiểm code** | - `git diff -- tests` trống: không sửa test sau commit đỏ `83a60d3`.<br>- `server/db.js` chỉ thêm cột `attendees INTEGER` (cho phép `NULL`) trong `CREATE TABLE` và khối `ALTER TABLE` có kiểm tra tồn tại cột (idempotent), không xóa/đụng dữ liệu cũ.<br>- `src/attendees.js` là hàm thuần `validateAttendees(value, capacity)`, dùng chung được cho cả server Node và React UI. | Commit `3601c7a` |
| **3. Thử thật với DB cũ** | Chạy server ở commit gốc `eb711ac` tạo `server/data.db` (4 dòng lịch, chưa có cột `attendees`), rồi chạy server bản mới `3601c7a` trên đúng tệp đó. DB tự nâng cấp thêm cột `attendees:INTEGER(notnull=0)`, giữ nguyên 4 dòng lịch (`attendees=null`), `GET /api/rooms` và `GET /api/bookings?owner=Nam` trả `200`, `PATCH /api/bookings/4/cancel` trả `200` và đổi trạng thái thành `cancelled`. | [04-legacy-db-check.txt](evidence/04-legacy-db-check.txt) |
| **4. Quyết định** | **Dừng đúng kế hoạch sau Lô 1 để cập nhật plan** trước khi giao Lô 2 (Task 3–4). Chi tiết ở mục 5. | `docs/plans/attendees.md` |

---

## 4. Thử riêng với dữ liệu cũ (commit gốc `eb711ac` → bản mới `3601c7a`)

| Bước | Thao tác | Kết quả |
|---|---|---|
| 1 | Tạo git worktree tách rời ở commit gốc `eb711ac`, chạy `server/index.js` để sinh `server/data.db` và tạo thêm 1 lịch tương lai (`#4`, `Lich cu tu commit goc`, `2099-12-20 09:00-10:00`). | Tạo thành công (`201`). DB gốc có 4 dòng (`#1`, `#2`, `#3` seed + `#4`). Cột `bookings`: `id, room_id, owner, title, date, start_time, end_time, status, series_id` (chưa có `attendees`). |
| 2 | Sao chép nguyên vẹn `server/data.db` đó sang `ex11/app/server/data.db` và chạy server bản mới `3601c7a` trên đúng tệp đó. | Server khởi động bình thường, không crash. `GET /api/rooms` → `200`, `GET /api/bookings?owner=Nam` → `200` (đủ 3 lịch của Nam: `#1`, `#2`, `#4`). |
| 3 | Gọi `PATCH /api/bookings/4/cancel` với `{scope: "single"}` trên lịch cũ tương lai. | Trả `200`: `{"ok":true,"id":4,"status":"cancelled","cancelledIds":[4]}`. |
| 4 | Đọc trực tiếp SQLite bằng `node:sqlite`. | Bảng `bookings` có thêm cột `attendees:INTEGER(notnull=0)`. Đủ 4 dòng, `#1`–`#3` giữ `status=booked`, `#4` đổi `status=cancelled`, tất cả lịch cũ có `attendees=null`. |

Chi tiết log đầy đủ: [evidence/04-legacy-db-check.txt](evidence/04-legacy-db-check.txt).

---

## 5. Sau lô đầu, plan có cần đổi gì không?

**Có — cần chỉnh 4 điểm trước khi giao Lô 2** (đã cập nhật trực tiếp vào `docs/plans/attendees.md`):

1. **Chốt file chính cho Task 2:** đổi từ `"src/date.js hoặc file mới trong src"` thành `src/attendees.js` vì kiểm số người không liên quan xử lý ngày tháng.
2. **Bổ sung việc cập nhật `GET /api/bookings` vào Task 3:** câu SQL hiện tại trong `server/index.js` liệt kê tường minh các cột (`SELECT b.id, ..., b.series_id`) nên **chưa trả `attendees`**. Cần thêm `b.attendees` ở Task 3 để Task 6 hiển thị được.
3. **Làm rõ tương thích với test cũ `tests/booking-basics.test.js` ở Task 3:** hàm helper `app.book()` trong `tests/support/app-server.js` hiện chưa gửi trường `attendees`. Khi bắt đầu Lô 2 cần thống nhất rõ: bắt buộc `attendees` (và cập nhật helper `app.book()` có chủ đích) thay vì vô tình làm hỏng 9 test cũ.
4. **Quy định rõ hiển thị lịch cũ (`attendees === null`) ở Task 6:** với lịch cũ chưa có số người dự, UI hiển thị `"Chưa ghi số người"` (không hiện `null`, `undefined`, hay `0 người`).
