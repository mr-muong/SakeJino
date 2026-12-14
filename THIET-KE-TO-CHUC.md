# Thiết kế: tổ chức tài khoản (chốt 2026-12-14)

Thay cho cách cũ "học sinh nằm trong tài khoản cô". Đọc cùng THIET-KE-GIAO-VIEN.md (lớp, môn, mã lớp).

## Nguyên tắc
- **Gia đình giữ nguyên**: ba mẹ một tài khoản, các con là hồ sơ trong đó (chọn tên, mã hình). Bé nhỏ không cần tài khoản riêng.
  Ba mẹ nối con vào lớp bằng mã lớp.
- **Tài khoản cô chỉ để quản lý**: các lớp, kho môn, kho đề, kết quả của học sinh trong lớp. Không còn học sinh học trong
  tài khoản cô, không còn danh sách "chạm tên để vào học" trên trang cô.
- **Học sinh không thuộc gia đình nào** (sinh viên, học sinh lớn) có **tài khoản riêng**: tự đăng ký bằng mã lớp, hoặc cô cấp.
  Bên trong đó là một "gia đình một người". Đăng nhập là vào thẳng trang học, không thấy học sinh khác.
- Học sinh không bao giờ thấy học sinh khác (bảng xếp hạng: tên hồ sơ, tắt được, như cũ).

## Cô cấp tài khoản
- Trang lớp → "Thêm học sinh": mỗi học sinh có **Họ tên** (đầy đủ, có dấu), **Tên hiển thị** (biệt danh, có dấu; trống thì lấy
  tên cuối của họ tên), **Tên đăng nhập** (không dấu; trống thì máy tự đặt từ họ tên: tên + chữ đầu họ đệm, ví dụ
  Nguyễn Văn An → `annv`, trùng thì `annv2`...). Thêm từng em hoặc dán cả danh sách (mỗi dòng một em: `Họ tên; biệt danh; tên đăng nhập`).
- Máy tạo **mật khẩu tạm** cho từng em, hiện một lần trên **phiếu** để cô in / chép (máy chủ chỉ giữ bản băm).
- Lần đầu đăng nhập, học sinh **phải đổi mật khẩu** (nhập mật khẩu tạm, mật khẩu mới hai lần).
- Học sinh quên mật khẩu: cô bấm "Đặt lại mật khẩu" ở trang lớp → mật khẩu tạm mới, phiếu mới. Chỉ với tài khoản do cô cấp.

## Chuyển dữ liệu cũ
- Học sinh đang nằm trong tài khoản cô: ở trang lớp có nút "Cấp tài khoản riêng" cho từng em (hoặc cả lớp). Hồ sơ chuyển sang
  tài khoản mới (giữ sao, tiến độ, ảnh bài làm), ghi danh vào lớp đó. Trong lúc chưa chuyển, các em vẫn học được như cũ.

## Dữ liệu (chỉ thêm cột)
- `families.created_by`: tài khoản cô đã cấp tài khoản này (null = tự tạo). `families.must_change`: 1 = phải đổi mật khẩu.
- `kids.full_name`: họ tên đầy đủ (tên hiển thị vẫn là `kids.name`).

## API
- `POST /api/rooms/:id/students` { students: [{ fullName, name, username }] } → [{ fullName, name, username, password } | { fullName, error }].
- `POST /api/rooms/:id/students/:kid/password` → mật khẩu tạm mới (chỉ tài khoản do cô cấp).
- `POST /api/kids/:id/account` (cô, hồ sơ cũ trong tài khoản cô) → tài khoản riêng + mật khẩu tạm.
- `/api/me`: `user.mustChange`. `POST /api/password` xoá cờ phải đổi.

## Tài khoản giáo viên và trang lớp (2026-12-14)
- Tài khoản giáo viên là của riêng cô: vào các chức năng không phải nhập lại mật khẩu (máy chủ: `parent()` bỏ qua vai `class`).
- Trang đầu của cô chỉ có các lớp (dòng "Quản lý lớp") và thông báo số hồ sơ cũ, không có danh sách học sinh.
- Trang lớp có ba mục: **Học sinh** (bảng lưới), **Môn học**, **Mã lớp & cài đặt**.
- Bảng lưới: tìm kiếm; sửa họ tên / tên hiển thị ngay trong ô; dòng ＋ cuối bảng để thêm em mới (gõ dòng cuối là có dòng mới);
  dán danh sách; "Lưu thay đổi" lưu cả sửa và tạo mới (ra phiếu); chọn nhiều dòng để cấp tài khoản, đặt lại mật khẩu, xoá khỏi lớp.
  Xoá: tài khoản cô cấp thì xoá hẳn (mất kết quả); tài khoản tự đăng ký / gia đình thì chỉ rời lớp; hồ sơ cũ thì bỏ lớp.
- API thêm: `PATCH /api/rooms/:id/students/:kid` { fullName, name }, `DELETE /api/rooms/:id/students/:kid` (chỉ tài khoản cô cấp).

## Chọn môn khi tạo lớp
- Trang "Tạo lớp mới" có mục "Môn học cho lớp": môn của cô và khung mẫu (khung mẫu tạo bản riêng của cô rồi bật cho lớp).
- Trang lớp: nút "Dùng khung mẫu cho lớp". Trang Nội dung môn học: khung mẫu ở trên cùng.

## Trạng thái (2026-12-14)
Đã làm và đẩy lên GitHub: cấp tài khoản (bảng nhập, dán danh sách, phiếu in), đổi mật khẩu lần đầu, đặt lại mật khẩu, cấp tài khoản
cho hồ sơ cũ, trang đầu của cô chỉ còn quản lý, chọn môn / khung mẫu khi tạo lớp. `tools/kiem-tra-api.mjs` 243 mục.

## Để sau (khi cần)
- Chế độ máy lớp học (máy ở trường chỉ hiện tên học sinh của một lớp).
- Một người hai vai (giáo viên và phụ huynh), ba mẹ nhận lại tài khoản con do cô cấp.
- Hồ sơ trong gia đình có tài khoản riêng (bé lớn tự đăng nhập trên máy khác).
