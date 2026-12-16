# Góc Ba Mẹ: sắp xếp lại (2026-12-16, người dùng đã đồng ý)

Áp dụng cho tài khoản **gia đình**. Tài khoản giáo viên, học sinh và trang quản trị giữ nguyên.

## 1. Luồng đi

```
Đăng nhập gia đình ──► Góc Ba Mẹ ──[🎮 Cho bé chơi]──► Ai chơi? ──► trang của bé
                         ▲                                              │
                         └──────── menu bé: "Góc Ba Mẹ" (hỏi mật khẩu) ◄┤
                                   menu bé: "Đổi bé" ──► Ai chơi? ◄─────┘
```

- Đăng nhập xong vào thẳng Góc Ba Mẹ (máy chủ đã mở quyền Ba Mẹ 15 phút khi đăng nhập).
- 🎮 Cho bé chơi: khóa Góc Ba Mẹ, mở "Ai chơi?". Bé chọn mình, vào trang của bé.
- Mở lại app: máy đang có bé chơi → trang của bé; chưa có → "Ai chơi?" (có link Góc Ba Mẹ).

## 2. Bé đang xem và bé đang chơi

- **Bé đang chơi** (`acct.playing`): bé được chọn ở "Ai chơi?".
- **Bé đang xem**: bé Ba Mẹ chọn bằng nút tên ở đầu Góc Ba Mẹ. Máy nạp tiến độ và cài đặt của bé đó
  (như cũ: `enterKid(..., { asParent: true })`), nhưng không cho bé đó chơi.
- Khi Góc Ba Mẹ khóa (rời trang, bấm Khóa, Cho bé chơi): nếu bé đang xem khác bé đang chơi thì máy bỏ bé đang xem
  (`leaveKid`), về "Ai chơi?". Bé đang xem không được lưu làm bé mở app lần sau.
- Mở Góc Ba Mẹ khi chưa có bé nào nạp: máy tự nạp bé xem lần trước (hoặc bé đầu tiên).

## 3. Trang

| Trang | Địa chỉ | Nút ← |
|---|---|---|
| Góc Ba Mẹ | `#/ba-me` | trang của bé đang chơi (chỉ khi có bé đang chơi và đang xem chính bé đó) |
| Tiến độ / Bài thi / Cần ôn / Đề / Bảng điểm | như cũ | Góc Ba Mẹ |
| Cài đặt của bé | `#/ba-me/be/<id>[/hoc\|am-thanh\|giao-dien]` | Góc Ba Mẹ |
| Tài khoản & ứng dụng | `#/ba-me/tai-khoan` | Góc Ba Mẹ |
| Thêm bé | `#/be-moi` | Góc Ba Mẹ; tạo xong mở Cài đặt của bé mới |

Góc Ba Mẹ:
```
[←]  Góc Ba Mẹ                     [🎮 Cho bé chơi]  [🔒 Khóa]
 ( Pad ) ( Ped ) ( ＋ Thêm bé )
 Hôm nay của Pad · gợi ý mức nói
 VỀ PAD:   Tiến độ · Bài thi · Cần ôn thêm · ⚙️ Cài đặt của Pad
 GIA ĐÌNH: Đề của nhà mình · Tài khoản & ứng dụng
```
Chưa có bé: chỉ nút lớn "＋ Thêm bé đầu tiên" và nhóm Gia đình.

Cài đặt của bé (4 tab, **lưu ngay khi đổi**, báo "Đã lưu"):
- **Hồ sơ**: tên (lưu khi rời ô), tuổi, lớp, bạn đồng hành, khóa (không / hình / mật khẩu + nút Lưu mật khẩu),
  lớp học của cô (nhập mã lớp cho bé này), Cẩn thận: xóa tiến độ, xóa bé.
- **Học**: giờ chơi mỗi ngày, Unit tiếng Anh, dừng khi thi, mở mọi vùng, 🎤 mức luyện nói.
- **Âm thanh**: giọng đọc, tốc độ, tiếng động.
- **Giao diện**: kiểu giao diện của bé, sáng / tối, bảng xếp hạng.

Tài khoản & ứng dụng: thông tin của tôi, hiển thị (ngôn ngữ, sáng / tối người lớn), tài khoản (mật khẩu, đăng xuất), ứng dụng.

## 4. Đường dẫn cũ
`#/be/<id>` → `#/ba-me/be/<id>`; `#/ba-me/cai-dat` → `#/ba-me/be/<bé>/hoc`; `#/ba-me/gia-dinh[/…]` → `#/ba-me/tai-khoan`
(`/lop` → Cài đặt của bé). Trang "Các bé trong nhà" bỏ (nút tên bé ở đầu Góc Ba Mẹ thay thế).
