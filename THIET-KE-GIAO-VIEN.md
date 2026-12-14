# Thiết kế: Giáo viên – Môn học – Lớp – Học sinh

Người dùng duyệt hướng này ngày 2026-12-14. Mục tiêu: theo đúng cách tổ chức thực tế.

```
Giáo viên (tài khoản, role 'class' giữ nguyên tên trong dữ liệu)
 ├─ Kho nội dung: môn học (courses), đề kiểm tra (library, family_id = giáo viên)
 └─ Lớp (classrooms) 1..10
      ├─ Môn của lớp (room_courses): chọn từ kho; nhiều lớp dùng chung một môn
      ├─ Mã lớp riêng: ba mẹ nối con vào lớp; sinh viên tự đăng ký
      └─ Học sinh: hồ sơ do cô tạo (kids.room_id) + học sinh nối vào (class_links.room_id)
Ba mẹ (role 'family'): chỉ có con; mỗi con nối vào lớp bằng mã lớp.
```

## Dữ liệu (chỉ thêm, không xoá, không đổi tên)
- Bảng `classrooms(id, teacher_id, name, grade, code UNIQUE, signup, max_students, created, removed)`.
  - `signup` 1: sinh viên được tự đăng ký bằng mã; `max_students` 0 = theo giới hạn của tài khoản.
- Bảng `room_courses(room_id, course_id, pos)`: môn của lớp.
- Cột `class_links.room_id`: con của gia đình học ở lớp nào. `class_links.class_id` vẫn là id tài khoản giáo viên,
  nên các chỗ đang dùng (ảnh bài làm, chấm bài, kết quả) không đổi.
- Cột `kids.room_id`: hồ sơ học sinh do cô tạo thuộc lớp nào.
- Chuyển dữ liệu cũ (chạy một lần, khi máy chủ khởi động): mỗi tài khoản lớp chưa có lớp nào thì có một lớp tên là tên đăng nhập,
  mã = `families.class_code` cũ, gồm mọi môn đang hiện, mọi học sinh của tài khoản và mọi liên kết. Mã cũ vẫn dùng được.

## Quy tắc
- Môn thuộc về giáo viên. Sửa môn thì mọi lớp dùng môn đó thấy. "Nhân bản" tạo bản riêng để sửa cho một lớp.
- Học sinh thấy môn của mọi lớp mình đang học (gộp, không lặp). Sao lưu theo môn (`c<courseId>-<lessonId>`).
- Đề tự nhập của cô: học sinh mọi lớp của cô thấy (như cũ). Giao đề: chọn học sinh (theo lớp).
- Một con ở tối đa 3 lớp (như cũ). Một giáo viên tối đa 10 lớp.
- Đổi mã lớp: mã cũ thôi dùng, học sinh đã vào vẫn ở lại.
- Ẩn môn: tạm cất, học sinh không thấy, bật lại được. Xoá môn: môn rời kho của cô và mọi lớp, không lấy lại được trên trang
  (trong cơ sở dữ liệu là `courses.hidden = 2`, không xoá hàng, để sao của học sinh vẫn trỏ được vào bài).

## Sinh viên tự đăng ký bằng mã lớp
- Trang đăng ký có thêm cách "Tôi có mã lớp": mã lớp, tên của bạn, tên đăng nhập, mật khẩu.
- Máy chủ tạo tài khoản gia đình, một hồ sơ học sinh (tên, khối của lớp) và nối vào lớp. Không cần mã mời.
- Chỉ khi lớp bật "cho tự đăng ký" và lớp chưa đầy. Mã sai thì trả lời chậm (như mã mời).
- Tài khoản chỉ có một hồ sơ không khoá: đăng nhập xong vào thẳng hồ sơ đó.

## Trang giáo viên
- Trang đầu: lời chào; "Lớp của tôi" (mỗi lớp: số học sinh, số môn; + Tạo lớp); "Nội dung" (Chương trình / môn học,
  Đề kiểm tra); "Học sinh học trên máy này"; Tài khoản.
- Trang một lớp `#/ba-me/lop-hoc/<id>`: tên, khối; mã lớp (đổi mã, cho tự đăng ký); môn của lớp (bật / tắt từ kho);
  học sinh (hồ sơ của cô + học sinh nối vào; mở kết quả, cho rời lớp); thêm học sinh; xoá lớp.
- Hồ sơ học sinh do cô tạo: chọn lớp.

## API
- `GET /api/rooms` (giáo viên): các lớp, kèm học sinh và môn. `POST /api/rooms` tạo; `PUT /api/rooms/:id` sửa
  (tên, khối, signup, max_students, courses); `POST /api/rooms/:id/code` mã mới; `DELETE /api/rooms/:id` xoá (học sinh nối vào rời lớp).
- `GET /api/class` giữ cho trang cũ: trả lớp đầu tiên.
- `POST /api/links` (ba mẹ): mã lớp tìm trong `classrooms`.
- `POST /api/register-class`: { code, name, username, password }.
- `POST /api/courses/mine` thêm `{ copy: id }` (nhân bản). `DELETE /api/courses/mine/:id` xoá môn (rời mọi lớp).
- `GET /api/courses`: môn theo lớp; `kids` = các hồ sơ của tài khoản này học môn đó.

## Trạng thái (2026-12-14)
Đã làm xong, đẩy lên GitHub (3e19c1f): dữ liệu và API (chuyển dữ liệu cũ: mỗi tài khoản lớp đã dùng có một lớp mang tên tài khoản,
giữ mã lớp, môn, học sinh), trang lớp `js/rooms.js`, danh sách lớp ở trang đầu và trang Tài khoản của cô, chọn lớp trong hồ sơ
học sinh, nhân bản và xoá môn, "Có mã lớp" ở trang đăng nhập, phía gia đình thấy tên lớp và tên cô.
Kiểm tra: `tools/kiem-tra-api.mjs` 230 mục.
