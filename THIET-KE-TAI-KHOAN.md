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
- Đợt 2: xem mục dưới.
- Sau lượt thử: Góc Ba Mẹ mở được khi máy chưa chọn bé (liên kết ở màn "Ai đang chơi?", mở trang Gia đình);
  quay về "Ai đang chơi?" thì góc tự khóa; trang Quản trị hỏi lại mật khẩu ngay khi hết 15 phút.

## Đợt 2: đã dựng, chưa push (2026-12-14)
- Máy chủ (add-only): `families.scan_quota`, `library.share / share_at`, bảng `scan_jobs` (việc đọc đề của tài khoản nào,
  bao nhiêu trang) và `assignments` (bài giao).
- Tài khoản lớp học: mã mời loại "giáo viên" (Dev chọn khi tạo mã) → đăng ký thành `role = 'class'`; mặc định 40 học sinh
  (Dev đổi được mặc định và từng lớp). Trang giống Góc Ba Mẹ, đổi chữ: "Góc Giáo viên", "Học sinh trong lớp", "Đề của lớp".
- Đề riêng: Ba Mẹ / giáo viên nhập đề ở Góc Ba Mẹ → "Đề của nhà / Đề của lớp" (#/ba-me/de, #/ba-me/de/nhap, #/ba-me/de/<id>),
  dùng lại trang nhập đề của Dev. Đề chỉ các bé trong tài khoản đó thấy; kết quả trên bảng đua chung cũng chỉ tài khoản đó thấy.
- Hạn mức trang đọc đề mỗi ngày: gia đình 10, lớp 60, Dev không giới hạn; Dev đổi mặc định và từng tài khoản (0 = chỉ soạn tay).
  Mỗi tài khoản đọc một đề một lúc. Việc đọc đề của tài khoản nào thì chỉ tài khoản đó (và Dev) xem được.
- Chia sẻ: người nhập bấm "Chia sẻ", đánh dấu "tôi có quyền chia sẻ" → Dev thấy ở "Đề chờ duyệt chia sẻ" trên trang Quản trị,
  bấm Duyệt / Từ chối. Đề đã chia sẻ mà người nhập sửa lại thì chờ duyệt lại. Người nhập rút chia sẻ được.
- Giao bài: nút "Giao bài" ở mỗi đề (chọn bé, hạn 3 / 7 / 14 / 30 ngày hoặc không hạn); "Bài đã giao" có nút Thu lại.
  Bé thấy "📌 Bài được giao" trên cùng Lâu đài thi (đã làm / hạn / quá hạn).
- Sau lượt thử: trang Quản trị không còn tự tải lại đè lên trang nhập đề; chỉ giao được đề mà các bé của tài khoản mở được
  (máy chủ kiểm tra); Dev ở "Đề của nhà" chỉ thấy đề của mình, ở trang Quản trị có "Bỏ chia sẻ"; đề đã từ chối phải được
  người nhập đề nghị lại; tài khoản lớp đọc chữ dành cho lớp (i18n.js CLASS_WORDS).
- Hạn mức trang chỉ kiểm trước khi gửi đề: một file dài cuối ngày có thể vượt số trang của ngày đó.
- Chưa làm: giao đề có sẵn (đề giữa kì / cuối kì tự sinh, đề lớp 2C6) — hiện chỉ giao được đề nhập từ giấy; đợt 3 nối học sinh
  giữa gia đình và lớp.

## Đợt 3: đã dựng, chưa push (2026-12-14)
- Máy chủ (add-only): `families.class_code`, bảng `class_links` (lớp ↔ bé của gia đình) và `photos` (ảnh bài làm);
  module `server/classes.mjs` và `server/photos.mjs`.
- Nối học sinh: tài khoản lớp có **mã lớp** (Góc Giáo viên → Lớp học, đổi mã được). Ba Mẹ nhập mã ở Góc Ba Mẹ → Gia đình →
  "Lớp học của các bé" (nhập mã = Ba Mẹ đồng ý). Mỗi bé tối đa 3 lớp; tính vào số học sinh tối đa của lớp.
  Hai bên đều bỏ liên kết được. Bé đã vào lớp thấy đề của lớp và bài cô giao (cả bài giao "cả lớp" đúng khối lớp).
- Cô xem kết quả thi của học sinh học ở nhà (chỉ phần thi, không xem tiến độ khác), mở bài làm, xem ảnh và chấm câu tự luận;
  điểm ghi vào tiến độ của bé (markedAt: lần chấm mới nhất thắng khi đồng bộ).
- Ảnh bài làm: bé bấm "📷 Chụp bài làm" ở câu tự luận (mỗi câu 2 ảnh, câu từ 3 điểm 3 ảnh). Trang thu nhỏ ảnh
  (cạnh dài 1400 px, đen trắng tăng tương phản, JPEG 60 %: khoảng 50–120 KB), chờ trong IndexedDB nếu mất mạng.
  Máy chủ lưu tệp ở `data/photos/`, chỉ giữ ảnh của 3 lần làm gần nhất mỗi đề, tự xóa sau 60 ngày kể từ lúc chụp,
  mỗi tài khoản 100 MB (Dev đổi được). Chỉ gia đình của bé và cô của lớp đã liên kết xem được.
- Bảng làm bài (2026-12-15, `js/school/pad.js`): câu tự luận hiện sẵn một bảng kẻ ô li ngay dưới đề (bút đen / xanh / đỏ, tẩy, hoàn tác, xoá hết, "Thêm chỗ viết"). Khi bé sang câu khác hoặc nộp bài, bảng thành một ảnh JPEG (rộng 1100 px, khoảng 50 KB) gửi như ảnh chụp; vẽ thêm thì ảnh cũ được thay. Ảnh chụp giấy vẫn dùng được ("Hoặc làm trên giấy rồi chụp ảnh").
- Hồ sơ bé: tuổi chọn trong ô (5–6 … 21–22, từ 13 tuổi dùng giao diện "teen"), lớp chọn trong ô (Mầm non = 0, Lớp 1–12, Sinh viên).
