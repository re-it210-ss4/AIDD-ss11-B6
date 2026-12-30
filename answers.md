# Bài 06 — Hủy được cả cuộc họp đã diễn ra (`ex06/app`)

## Quy tắc nghiệp vụ (`docs/criteria.md`)

Chỉ hủy được lịch **chưa bắt đầu** (so theo giờ của máy chạy máy chủ):

1. Hủy lịch trong tương lai thì được.
2. Hủy lịch đã bắt đầu hoặc đã qua thì bị từ chối (`409`), lịch vẫn `"Đã đặt"`.
3. `"Hủy các buổi còn lại"` chỉ hủy những buổi chưa bắt đầu.

---

## Trước khi làm (Baseline) — commit `c976659`

- Lệnh: `npm test` (tệp bằng chứng: `evidence/01-test-before.txt`)
- Kết quả: `tests 8`, `pass 8`, `fail 0` (`duration_ms 649.6479`).

---

## Bước 1 — Đỏ (Red) — commit `bce9fbf`

Đã giao viết riêng tệp test `tests/cancel-past-booking.test.js` cho cả 3 tiêu chí, chưa sửa code ứng dụng.

- Trước khi commit, `git status` hiển thị `tests/cancel-past-booking.test.js` nằm ở mục **chưa theo dõi (`Untracked files`)**.
- Đã commit riêng tệp test ở commit `bce9fbf` (`test: add failing tests for cancel-not-started rule`, `1 file changed, 71 insertions(+)`) để các bước sau đối chiếu bằng `git diff bce9fbf..HEAD -- tests` xem bộ test có bị sửa hay không.
- Lệnh: `npm test` (tệp bằng chứng: `evidence/02-test-red.txt`, exit code `1`)
- Tổng kết: `tests 11`, `pass 9`, `fail 2` (`duration_ms 772.393`).

### Bảng kết quả từng test trong bước Đỏ

| Tiêu chí | Tên test (`tests/cancel-past-booking.test.js`) | Kết quả | Dòng lỗi chính (nguyên văn) |
|---|---|---|---|
| 1 | `tiêu chí 1: hủy lịch trong tương lai thì được` | **Pass** | *(không có lỗi — qua ngay)* |
| 2 | `tiêu chí 2: hủy lịch đã bắt đầu hoặc đã qua thì bị từ chối (409), lịch vẫn "Đã đặt"` | **Fail** | `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:` / `200 !== 409` (`actual: 200, expected: 409`) |
| 3 | `tiêu chí 3: "Hủy các buổi còn lại" chỉ hủy những buổi chưa bắt đầu` | **Fail** | `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:` / `actual: [ 6, 7, 8 ], expected: [ 7, 8 ]` |

### Giải thích vì sao có test qua ngay ở bước Đỏ

- **Tiêu chí 1 (`hủy lịch trong tương lai thì được`) qua ngay** vì ở bản gốc (`c976659`), API `PATCH /api/bookings/:id/cancel` trong `server/index.js` cho phép hủy **mọi** bản ghi có `status = 'booked'` mà không kiểm tra thời gian bắt đầu. Do đó lịch ngày mai cũng bị đổi sang `'cancelled'` và trả `200` — đúng hành vi mà tiêu chí 1 mong muốn.
- **Tiêu chí 2 đỏ** vì hủy lịch hôm qua vẫn trả `200` thay vì `409`.
- **Tiêu chí 3 đỏ** vì `"Hủy các buổi còn lại"` (`scope: 'following'`) hủy luôn cả buổi hôm qua (id `6`), trả `cancelledIds = [6, 7, 8]` thay vì chỉ `[7, 8]`.

---

## Bước 2 — Xanh (Green) — commit `8ffb959`

Đã giao sửa code để cả 3 tiêu chí cùng xanh, **không sửa tệp test**.

- Thay đổi chính:
  - `server/index.js`: kiểm tra `hasStarted(booking)` dựa trên `new Date()` (giờ máy chạy máy chủ) so với `(date, startTime)` địa phương (`<= now`). Với `scope === 'single'`, từ chối `409` nếu lịch đã bắt đầu/đã qua; với `scope === 'following'`, lọc chỉ hủy các buổi chưa bắt đầu, và nếu tất cả ứng viên đều đã bắt đầu/đã qua thì trả `409`.
  - `src/MyBookingsView.jsx`: chuyển `setConfirmTarget(null)` vào `finally` để khi API trả `409`, hộp thoại xác nhận tự đóng và người dùng thấy ngay thông báo lỗi tiếng Việt.
- Kết quả `git diff --stat bce9fbf 8ffb959`:
  ```text
   server/index.js        | 36 +++++++++++++++++++++++++++---------
   src/MyBookingsView.jsx |  2 +-
   2 files changed, 28 insertions(+), 10 deletions(-)
  ```
- Kiểm tra `git diff bce9fbf..8ffb959 -- tests`: **rỗng** (không sửa tệp test nào).
- Lệnh: `npm test` (tệp bằng chứng: `evidence/03-test-green.txt`, exit code `0`)
- Tổng kết: `tests 11`, `pass 11`, `fail 0` (`duration_ms 752.7921`).

---

## Bước 3 — Dọn (Refactor) — commit `14e9229`

Đã giao dọn phần logic hủy lịch vừa thêm, **không đổi hành vi**, **không sửa tệp test**.

- Thay đổi chính:
  - Tách các hàm `parseLocalDateTime`, `hasBookingStarted`, `cancelBooking` sang module riêng `server/cancel-booking.js` để `server/index.js` gọn gàng hơn và dễ đọc/dễ kiểm soát.
- Kết quả `git diff --stat 8ffb959 14e9229`:
  ```text
   server/cancel-booking.js | 46 ++++++++++++++++++++++++++++++++++++++++++++++
   server/index.js          | 44 +++-----------------------------------------
   2 files changed, 49 insertions(+), 41 deletions(-)
  ```
- Kiểm tra `git diff bce9fbf..14e9229 -- tests`: **rỗng** (không sửa tệp test nào từ lúc commit Đỏ).
- Lệnh: `npm test` (tệp bằng chứng: `evidence/04-test-refactor.txt`, exit code `0`)
- Tổng kết: `tests 11`, `pass 11`, `fail 0` (`duration_ms 658.3077`).

---

## Bước 4 — Kiểm thử thủ công trên web (`http://localhost:5190`)

Ngày hiện tại của máy chạy máy chủ: **`30/12/2026`** (hôm qua là `29/12/2026`, ngày mai là `31/12/2026`).

| Lịch đã đặt | Phòng & giờ | Thao tác trên web | Kết quả mong đợi | Kết quả thực tế |
|---|---|---|---|---|
| `Họp kế hoạch ngày mai` (`31/12/2026`) | `Phòng Sen` · `10:00–11:00` | Vào `Lịch của tôi` → bấm `Hủy lịch` → `Xác nhận hủy` | Hủy thành công, trạng thái đổi thành `Đã hủy`, ẩn nút `Hủy lịch` | **Đúng**: trạng thái đổi sang `Đã hủy`, nút `Hủy lịch` biến mất |
| `Họp đã diễn ra hôm qua` (`29/12/2026`) | `Phòng Sen` · `09:00–10:00` | Vào `Lịch của tôi` → bấm `Hủy lịch` → `Xác nhận hủy` | Bị từ chối (`409`), đóng modal, báo lỗi tiếng Việt, giữ trạng thái `Đã đặt` | **Đúng**: modal đóng, hiện thông báo lỗi `Không thể hủy lịch đã bắt đầu hoặc đã qua`, thẻ vẫn là `Đã đặt` và còn nút `Hủy lịch` |

### Ảnh chụp màn hình bằng chứng

1. Trước khi hủy cả hai lịch (`29/12/2026` và `31/12/2026` đều `Đã đặt`):
   - ![Trước khi hủy](evidence/web-01-before-cancel.png)
2. Sau khi hủy lịch ngày mai (`31/12/2026` chuyển sang `Đã hủy`, mất nút `Hủy lịch`):
   - ![Sau khi hủy lịch ngày mai](evidence/web-02-cancel-tomorrow-ok.png)
3. Sau khi bấm hủy lịch hôm qua (`29/12/2026` bị từ chối với lỗi `Không thể hủy lịch đã bắt đầu hoặc đã qua`, vẫn `Đã đặt`):
   - ![Từ chối hủy lịch hôm qua](evidence/web-03-cancel-yesterday-rejected.png)
