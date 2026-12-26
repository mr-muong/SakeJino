# Ba khu người lớn: gia đình, cô giáo, quản trị

Quyết định của người dùng, 2026-12-15.

Trước đây tài khoản cô giáo dùng chung Góc Ba Mẹ (`#/ba-me/...`), nên trang và đường dẫn của hai loại tài khoản lẫn vào nhau. Từ đợt này, mỗi loại tài khoản có khu riêng.

| Khu | Đường dẫn | Mã | Mục |
|---|---|---|---|
| Gia đình | `#/ba-me/...` | `js/parents.js` | Tổng quan bé, tiến độ, bài thi, ôn thêm, cài đặt, gia đình (các bé, lớp của bé, đề tự nhập, tài khoản) |
| Cô giáo | `#/co/...` | `js/teacher/` | Tổng quan · Lớp học · Học sinh · Kho của tôi · Tài khoản |
| Quản trị | `#/quan-tri/...` | `js/admin.js` | Tổng quan · Chờ duyệt · Tài khoản · Thư viện · Hệ thống (THIET-KE-QUAN-TRI.md) |

## Khu cô giáo (`#/co`)

**Thanh điều hướng:** bên trái trên máy tính, dưới đáy trên điện thoại.

**Các mục:**
- `#/co`: **Tổng quan**.
  - Việc cần làm: bài sắp hết hạn, học sinh chưa có lớp, đề xuất khung đã có kết quả.
  - Thẻ các lớp và nút "＋ Lớp mới".
- `#/co/lop`: danh sách lớp. Mỗi hàng có **Sửa** (tên, khối, số học sinh tối đa, tự đăng ký) và **Xoá**.
  - Xoá: lớp có học sinh hoặc sổ điểm thì phải gõ tên lớp. Học sinh rời lớp; em do cô cấp tài khoản nằm ở trang Học sinh, mục "Chưa xếp lớp" (đường API: lớp số 0).
  - **Lớp đã xoá** (gấp lại ở cuối trang, 20 lớp gần nhất): Khôi phục đưa về môn, sổ điểm và các em chưa sang lớp khác của cô.
  - `#/co/lop/<id>`: trang một lớp, 5 tab **Học sinh · Môn học · Bài giao · Sổ điểm · Cài đặt**.
  - `#/co/lop/<id>.<sổ>`: một sổ điểm.
  - `#/co/lop/moi`: tạo lớp mới.
- `#/co/hoc-sinh`: bảng học sinh của mọi lớp.
- `#/co/kho/mon`: môn học. `#/co/kho/de`: đề kiểm tra. `#/co/kho/khung`: khung sổ điểm.
- `#/co/tai-khoan`: tên, xưng hô, mật khẩu, ứng dụng, đăng xuất.

**Chuyển hướng tự động:**
- Đường dẫn cũ `#/ba-me/lop-hoc`, `chuong-trinh`, `de`, `hoc-sinh` của tài khoản cô tự chuyển sang `#/co/...`.
- Cô mở `#/ba-me` thì về `#/co`.
- Gia đình mở `#/co` thì về `#/`.

## Quản trị (`#/quan-tri`)
Dựng lại ngày 2026-12-15, xem `THIET-KE-QUAN-TRI.md`.
- Menu: Tổng quan · Chờ duyệt · Tài khoản (tab, bảng, trang chi tiết) · Thư viện (Đề có bộ lọc, Khung giáo trình, Khung sổ điểm) · Hệ thống.
- Tài khoản admin không có bé. Admin không vào được phần chơi, chỉ xem qua "Xem như bé".

## Mã dùng chung
`js/adult/paths.js` giữ đường dẫn theo vai trò. Các trang dùng chung (môn học, sổ điểm, lớp, đề) lấy đường dẫn ở đây, không ghi cứng `#/ba-me`.

## Trạng thái (2026-12-15)
Đã làm, chưa đẩy lên:
- Khu cô `js/teacher/index.js` với khung chung `js/adult/shell.js`: thanh điều hướng bên trái trên máy tính, dưới đáy trên điện thoại.
- Tổng quan gồm: việc cần làm (bài sắp / quá hạn, đề xuất đã được trả lời, học sinh chưa có lớp) và thẻ lớp.
- Trang lớp có thêm tab **Bài giao**.
- Quản trị chia 4 mục. Tổng quan có số liệu và việc chờ duyệt; số việc chờ hiện trên thanh điều hướng.
- Các link `#/ba-me` cứng trong rooms / gradebook / course-edit / school/course / admin-import đã đổi sang `R.*`.
- Còn lại: các nhánh `isClass()` cũ trong `parents.js` (hubPage, familyPage, teacherStartHtml) không còn được gọi tới, vì cô bị chuyển sang `#/co`. Sẽ xoá ở lần dọn sau.
