# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | `Đỏ: giao viết test cho ba tiêu chí trong docs/criteria.md rồi dừng, chưa sửa code.` | Tạo tệp mới `tests/cancel-past-booking.test.js` với 3 test tương ứng 3 tiêu chí, không sửa mã nguồn ứng dụng. | Chạy `git status` (thấy tệp test mới ở mục chưa theo dõi), chạy `npm test` (9 pass, 2 fail đúng ở tiêu chí 2 và 3), ghi nhận tiêu chí 1 qua ngay vì code cũ cho phép hủy mọi lịch `booked`. Commit riêng tệp test ở `bce9fbf`. |
| 2 | `Xanh: giao viết code để ba tiêu chí đều xanh, không sửa tệp test.` | Sửa `server/index.js` thêm kiểm tra thời điểm bắt đầu theo giờ máy chạy máy chủ cho cả hủy đơn và hủy các buổi còn lại; sửa `src/MyBookingsView.jsx` chuyển `setConfirmTarget(null)` vào `finally` để hiện lỗi 409 khi modal đóng. | Chạy `npm test` (11 pass, 0 fail), kiểm `git diff --stat bce9fbf 8ffb959` (`2 files changed, 28 insertions(+), 10 deletions(-)`), kiểm `git diff bce9fbf..8ffb959 -- tests` rỗng. Chấp nhận và commit `8ffb959`. |
| 3 | `Dọn: giao dọn phần vừa thêm, không đổi hành vi; chạy lại test.` | Tách `parseLocalDateTime`, `hasBookingStarted`, `cancelBooking` sang `server/cancel-booking.js` và gọi lại từ `server/index.js`. | Chạy `npm test` (11 pass, 0 fail), kiểm `git diff --stat 8ffb959 14e9229` (`2 files changed, 49 insertions(+), 41 deletions(-)`), kiểm `git diff bce9fbf..14e9229 -- tests` rỗng. Chấp nhận và commit `14e9229`. |
| 4 | `Thu thập đầy đủ evidence test (baseline, đỏ, xanh, refactor, thử làm hỏng), kiểm thử web với lịch hôm qua và lịch ngày mai kèm ảnh chụp màn hình, viết answers.md, ai-log.md và đẩy lên GitHub.` | Lưu log `evidence/01..05`, chạy kịch bản đặt/hủy trên `http://localhost:5190` bằng headless Chrome và chụp 3 ảnh PNG vào `evidence/`, hoàn thiện `answers.md` và `ai-log.md`, commit và push lên `origin`. | Đọc lại cả 5 tệp log, mở xem trực tiếp cả 3 ảnh chụp màn hình PNG, kiểm `git status` (không lọt `node_modules`, `server/data.db`, `.env`), kiểm `git ls-remote origin` khớp `HEAD`. |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `npm test` | `tests 8, pass 8, fail 0` (`duration_ms 649.6479`) | *(không có)* | `c976659` |
| Đỏ (nếu bài có) | `npm test` | `tests 11, pass 9, fail 2` (`duration_ms 772.393`, exit `1`) | Tiêu chí 2: `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: 200 !== 409`; Tiêu chí 3: `actual: [ 6, 7, 8 ], expected: [ 7, 8 ]` | `bce9fbf` |
| Xanh | `npm test` | `tests 11, pass 11, fail 0` (`duration_ms 752.7921`, exit `0`) | *(không có)* | `8ffb959` |
| Dọn (Refactor) | `npm test` | `tests 11, pass 11, fail 0` (`duration_ms 658.3077`, exit `0`) | *(không có)* | `14e9229` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Trong `server/cancel-booking.js`, tạm đổi hàm `hasBookingStarted` từ `return parseLocalDateTime(booking.date, booking.startTime) <= now;` thành `return false;` (xem `evidence/05-test-mutation-check.txt`). | **Đỏ** (`tests 11, pass 9, fail 2`, exit `1`). Đúng 2 test bị đỏ: tiêu chí 2 (`200 !== 409`) và tiêu chí 3 (`actual: [ 6, 7, 8 ], expected: [ 7, 8 ]`). | Khôi phục ngay bằng `git checkout -- server/cancel-booking.js`, chạy lại `npm test` xác nhận xanh trở lại (`tests 11, pass 11, fail 0`, exit `0`). |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- **Lệch gì:**
  1. Ở giao diện `src/MyBookingsView.jsx` bản gốc, `setConfirmTarget(null)` nằm trong khối `try` nên nếu server trả `409`, hộp thoại xác nhận vẫn mở che mất thông báo lỗi tiếng Việt (được sửa trong commit `8ffb959` bằng cách chuyển vào `finally`).
  2. Tệp `package-lock.json` có diff ngoài ý muốn (thêm block `"engines": { "node": ">=22.13.0" }`) sau khi chạy `npm install`.
  3. Test tiêu chí 2 hiện kiểm tra ngày hôm qua (`date = today - 1`), chưa kiểm tra sát biên cùng ngày (`date = today`, `startTime <= now`).
- **Phát hiện bằng cách nào:**
  1. Đọc mã nguồn `src/MyBookingsView.jsx` khi kiểm tra hành vi hiển thị lỗi `409` trên web.
  2. Chạy `git status` và `git diff package-lock.json`.
  3. Đọc lại `tests/cancel-past-booking.test.js` và đối chiếu với câu mô tả *"đã bắt đầu hoặc đã qua"* trong `docs/criteria.md`.
- **Đã xử lý và kiểm lại ra sao:**
  1. Xác nhận trên trình duyệt (`evidence/web-03-cancel-yesterday-rejected.png`): modal đóng ngay sau khi bấm `Xác nhận hủy`, thông báo đỏ `"Không thể hủy lịch đã bắt đầu hoặc đã qua"` hiện rõ ràng, thẻ lịch vẫn là `Đã đặt`.
  2. Hoàn tác thay đổi lockfile bằng `git checkout -- package-lock.json` trước khi commit bài nộp.
  3. Giữ nguyên tệp test từ commit Đỏ `bce9fbf` để tuân thủ kỷ luật TDD (không sửa test sau khi đã commit Đỏ), đồng thời ghi nhận khoảng trống biên cùng ngày ở mục 5 bên dưới.

## 5. Giải thích bằng lời của mình

- **Test nào canh quy tắc, nó gửi gì và mong gì?**
  1. **`tiêu chí 1: hủy lịch trong tương lai thì được`**: đặt 1 lịch vào ngày mai (`localTodayISO() + 1`), gửi `PATCH /api/bookings/:id/cancel` với `{scope: 'single'}`, mong nhận `200` và bản ghi trong danh sách chuyển trạng thái thành `'cancelled'`.
  2. **`tiêu chí 2: hủy lịch đã bắt đầu hoặc đã qua thì bị từ chối (409), lịch vẫn "Đã đặt"`**: đặt 1 lịch vào ngày hôm qua (`localTodayISO() - 1`), gửi `PATCH /api/bookings/:id/cancel` với `{scope: 'single'}`, mong nhận `409`, có `body.error` không rỗng, và trạng thái trong CSDL vẫn là `'booked'`.
  3. **`tiêu chí 3: "Hủy các buổi còn lại" chỉ hủy những buổi chưa bắt đầu`**: đặt một chuỗi lặp 3 tuần bắt đầu từ hôm qua (1 buổi đã qua + 2 buổi tương lai), gửi `PATCH /api/bookings/:idBuoiDau/cancel` với `{scope: 'following'}`, mong nhận `200`, `cancelledIds` chỉ chứa id của 2 buổi tương lai, buổi hôm qua vẫn `'booked'`, 2 buổi tương lai đổi thành `'cancelled'`.
- **Bộ test còn chưa canh điều gì?**
  - Chưa test sát biên **cùng ngày**: cuộc họp diễn ra hôm nay nhưng vừa bắt đầu (`startTime === now` hoặc nhỏ hơn vài phút) so với cuộc họp hôm nay nhưng chưa bắt đầu.
  - Chưa test trường hợp gọi `scope: 'following'` trên chuỗi mà **tất cả** các buổi còn lại đều đã bắt đầu/đã qua (phải trả `409` và không đổi buổi nào).
  - Chưa test phương thức `POST /api/bookings/:id/cancel` (mặc dù server chấp nhận cả `PATCH` và `POST`).
  - Chưa có test tự động đầu-cuối (E2E) kiểm tra hộp thoại xác nhận và thông báo lỗi trên giao diện `Lịch của tôi` (hiện đã kiểm chứng thủ công và lưu ảnh ở `evidence/`).
