# Thiết kế: tổ chức tài khoản và nhập đề (chốt với người dùng 2026-12-14)

## 3 tầng
1. **Dev / Quản trị** (chỉ chủ trang): tài khoản riêng, không tạo bằng mã mời; trang `#/quan-tri`.
   - Danh sách gia đình / lớp (số bé, ngày tạo, lần cuối vào); đặt **số bé tối đa** cho từng tài khoản
     (mặc định gia đình 4, lớp 40).
   - **Ai đang online** (thấy trong 2 phút gần nhất): bé nào, đang học môn gì, mấy máy.
   - Mã mời tạo / thu hồi được (loại gia đình hoặc giáo viên, số lần dùng, hạn); bỏ mã mời chung.
   - Khóa / mở tài khoản, đặt lại mật khẩu Ba Mẹ; xem tình trạng máy chủ (giọng đọc, sao lưu, dung lượng).
   - Không xem được mật khẩu nào; chỉ xem số liệu tổng, không xem chi tiết bài làm.
2. **Ba Mẹ / Giáo viên**: cùng kiểu tài khoản, loại **gia đình** hoặc **lớp học**.
   - Tạo hồ sơ bé trong giới hạn Dev đặt, chọn lớp và cách đăng nhập của từng bé.
   - Xem tiến độ, chấm tự luận; đặt lại (không xem được) mật khẩu của bé.
3. **Bé / Học sinh**, mỗi bé một cách vào: không mã, **mã hình** (như hiện nay) hoặc **mật khẩu chữ** (mới, cho bé lớn,
   giữ kín với anh chị em): ít nhất 6 ký tự, lưu dạng băm như mật khẩu Ba Mẹ, gõ sai phải chờ; bé tự đổi được.
   Bé dùng mật khẩu chữ thì Ba Mẹ mở Góc Ba Mẹ cũng không vào thẳng hồ sơ bé được (bỏ lối tắt asParent cho bé này).

## Nhập đề (đề giấy / PDF / Word qua doc-scan)
| Vai trò | Nhập | Đề hiện cho |
|---|---|---|
| Dev | có, không giới hạn | thư viện chung (mọi bé của lớp đó) |
| Giáo viên | có | học sinh của lớp mình |
| Ba Mẹ | **có** (người dùng đồng ý 2026-12-14) | các bé trong nhà |
| Bé | không | — |

- Lên thư viện chung: người nhập bấm "Đề nghị chia sẻ" + tick "tôi có quyền chia sẻ đề này"; **Dev duyệt**.
- Quy trình: tải lên → máy mini đọc (hiện tiến độ trang) → **bản nháp** (câu chưa chắc tô vàng, người nhập đánh dấu
  đáp án đúng, xóa tên bé / trường, gắn lớp, môn, học kì, loại đề) → phát hành. File gốc xóa ngay sau khi đọc.
- Hạn mức mỗi ngày (Dev chỉnh từng tài khoản): Ba Mẹ 10 trang, giáo viên 60, Dev không giới hạn; một đề một lúc.
- Chỉ người nhập và Dev sửa / xóa; đề đã có bé làm thì chỉ **ẩn**, không xóa, để giữ kết quả cũ.
- Bản quyền: đề của cô, nhà xuất bản, sách giáo khoa chỉ dùng riêng trong gia đình / lớp.

## Chia đợt
1. Tài khoản Dev + trang quản trị (danh sách, số bé tối đa, online, mã mời, khóa); mật khẩu chữ cho bé;
   Dev nhập đề vào thư viện chung.
2. Loại tài khoản lớp học; giáo viên và Ba Mẹ nhập đề, hạn mức, đề nghị chia sẻ + Dev duyệt; giao đề.
3. Nối học sinh giữa gia đình và lớp (cô gửi mã lớp, Ba Mẹ đồng ý, hai bên cùng xem kết quả).

## Đợt 1: đã dựng và push (2026-12-14)
- Máy chủ: cột mới (add-only) `families.role / max_kids / locked / seen / invite_id`, `sessions.kid_id / kid_view / seen / place`,
  bảng `invites`, `settings`, `library` (server/db.mjs). API quản trị `/api/admin…` (server/api.mjs), thư viện đề và đọc đề
  qua doc-scan (server/library.mjs), lệnh tạo tài khoản quản trị trên máy chủ (server/quan-tri.mjs).
- Trang: Quản trị `js/admin.js` (tài khoản admin chỉ thấy trang này), nhập / sửa đề `js/admin-import.js`
  (#/quan-tri/nhap, #/quan-tri/de/<id>); bé chọn cách vào hồ sơ (không mã / mã hình / mật khẩu chữ) trong hồ sơ bé;
  bé tự đổi mật khẩu ở menu của bé; đề thư viện hiện trong Lâu đài thi (js/school/exam.js).
- Mật khẩu chữ của bé: băm scrypt; sai 5 lần chờ 1 phút; tiến độ của bé chỉ đọc / ghi được ở máy bé đã vào bằng mật khẩu
  (hoặc khi Góc Ba Mẹ đang mở). Ba Mẹ xem bé từ Góc Ba Mẹ là "xem": khóa góc lại thì máy về "Ai đang chơi?".
- Online = máy có yêu cầu trong 2 phút qua; trang gửi "đang ở đâu" (tiêu đề trang) mỗi phút.
- Chưa làm (đợt 2): giáo viên / lớp học, Ba Mẹ nhập đề cho nhà, hạn mức trang mỗi ngày, đề nghị chia sẻ + duyệt.
- Sau lượt thử: Góc Ba Mẹ mở được khi máy chưa chọn bé (liên kết ở màn "Ai đang chơi?", mở trang Gia đình);
  quay về "Ai đang chơi?" thì góc tự khóa; trang Quản trị hỏi lại mật khẩu ngay khi hết 15 phút.
