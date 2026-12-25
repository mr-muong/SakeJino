# Hướng dẫn sử dụng (2026-12-25, người dùng đã đồng ý bố cục)

Ba lớp: **danh mục** (trang có gì) → **bài từng bước có hình** → **chỉ trên trang thật** (đợt 2).

## Đợt 1, phần phụ huynh (đã làm)
- `#/ba-me/huong-dan`: danh mục. Đầu trang "Bắt đầu trong 3 bước", rồi 3 nhóm mục; bấm một mục thì mở lời giải thích,
  các bài hướng dẫn liên quan và nút "Mở mục này" (mục cần có bé thì ẩn nút khi nhà chưa có bé).
- `#/ba-me/huong-dan/<bài>`: `them-be`, `cho-be-choi`, `cham-bai`, `dat-qua`, `nhap-de`. Mỗi bước: một câu tên, một câu giải thích, một hình.
- Tự mở **một lần cho mỗi tài khoản gia đình** (cả tài khoản cũ) khi vào Góc Ba Mẹ. Máy chủ nhớ ở cột `families.guide_seen`;
  `GET /api/me` trả `user.guideNew`, trang gọi `POST /api/guide-seen` ngay khi hiện. Không hiện cho: học sinh, cô giáo (chưa có bài), quản trị, "xem như bé".
- Xem lại: Góc Ba Mẹ → Tài khoản & ứng dụng → Hướng dẫn sử dụng.
- Mã: `js/guide.js` (chữ và trang), kiểu `.gd-*` cuối `css/style.css`.

## Hình
- `img/huong-dan/<vi|en>/<bài>-<bước>.webp`, chụp bằng `node tools/chup-huong-dan.mjs [bài]` (Edge chạy ẩn, máy chủ tạm, dữ liệu mẫu, khoảng 1 phút).
- **Đổi giao diện một trang có trong hình thì chạy lại lệnh này.** Thêm bài: thêm vào `LESSONS` (js/guide.js), `SHOTS` và `LESSON_IDS` (tool).
- Không nằm trong danh sách ngoại tuyến (khoảng 1 MB); mất mạng mà chưa xem lần nào thì chỉ còn chữ.

## Còn lại
- Phần cô giáo: danh mục theo thanh menu `#/co` và 5 bài (tạo lớp, thêm học sinh, giao bài, chấm và sổ điểm, soạn môn và PowerPoint).
- Đợt 2: chỉ trên trang thật (làm mờ trang, sáng nút cần bấm), bắt đầu từ "Thêm bé" và "Tạo lớp".
