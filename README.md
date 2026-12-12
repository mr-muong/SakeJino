# Đảo Khám Phá · Discovery Isle

Trang học lập trình và tư duy dạng trò chơi cho trẻ em, chạy tại **sakejino.com**.
Con dẫn robot **Bíp** đi nhặt pin bằng các khối lệnh: tuần tự, vòng lặp, rồi đến gỡ lỗi, điều kiện, hàm…

- 🇻🇳 Tiếng Việt / 🇬🇧 English, đổi bất cứ lúc nào (nút VI/EN)
- 5 giao diện theo tuổi: **Kẹo ngọt** (5–6) · **Hoạt hình** (7–8) · **Phiêu lưu** (9–10) · **Hiện đại** (11–12) · **Đêm công nghệ** (13+)
- Dùng tốt trên điện thoại, iPad, tablet: kéo thả bằng ngón tay, nút to, rung phản hồi, cài lên màn hình chính
- Tài khoản gia đình (cần **mã mời** để tạo), mỗi bé một hồ sơ riêng, mã hình 3 hình tùy chọn; dữ liệu lưu trên mini PC (SQLite), sao lưu hằng ngày
- Chơi ngoại tuyến rồi tự đồng bộ khi có mạng, gộp tiến độ không mất sao; không quảng cáo
- Góc Ba Mẹ (mật khẩu gia đình): tiến độ theo kỹ năng, từ / phép tính bé hay sai, giới hạn phút chơi, quản lý hồ sơ bé

## Thử trên máy

Cần [Node.js](https://nodejs.org) 22.13 trở lên (dùng `node:sqlite` có sẵn, không cần cài gói). Trong thư mục này chạy:

```powershell
node server/serve.mjs
```

Rồi mở http://localhost:5173. Lần đầu máy chủ tạo thư mục `data/` (không đưa lên git) và in **mã mời** ra màn hình;
mã cũng nằm trong `data/config.json`.

## Kiểm tra màn chơi

```powershell
node tools/kiem-tra-man.mjs
node tools/kiem-tra-api.mjs
```

`kiem-tra-api.mjs` chạy máy chủ thật với thư mục dữ liệu tạm: đăng ký bằng mã mời, đăng nhập, hồ sơ bé, mã hình, đồng bộ, không khóa khi nhập sai (chỉ chờ chưa tới 1 giây mỗi lần sai).
`kiem-tra-man.mjs` kiểm tra mọi màn đều giải được, lời giải mẫu thắng, và các màn vòng lặp bắt buộc phải dùng khối Lặp.
Mini PC và GitHub Actions đều chạy kiểm tra này trước khi đưa bản mới lên.

## Thêm màn chơi

Sửa `js/levels.js`. Ký hiệu bản đồ: `.` trống · `S` nhân vật · `B` vật phẩm · `#` đá · `~` nước · `T` cây.
Lời thoại dùng từ thay thế như `{hero}`, `{item}`, `{Rock}` để đọc đúng với mọi nhân vật (danh sách ở đầu `js/levels.js`).

Màn có `gen` được sinh mới mỗi lần chơi (`js/gen.js`), có nút 🔄 Bài khác:
- `spell` 🔤 Đường chữ cái: nhặt chữ theo thứ tự để ghép từ tiếng Anh (`js/words.js`, 8 Unit theo sách lớp 2; Ba Mẹ chọn Unit đang học).
- `hundred` 🔢 Bảng 100: → +1, ← −1, ↓ +10, ↑ −10; cộng trừ trong phạm vi 100.
- `predict` 🔮 Đoán đích: đọc chương trình có sẵn, chạm vào ô / số nhân vật sẽ dừng.
Script kiểm tra chạy 150 bài sinh ngẫu nhiên cho mỗi màn loại này.

## Thêm nhân vật

Sửa `js/characters.js`: chép một nhân vật có sẵn, vẽ SVG (nhân vật, vật phẩm, đá, nước, cây, nhà 6 giai đoạn), điền từ vựng hai thứ tiếng và câu báo khi đụng. `unlockStars` > 0 để mở khóa bằng sao. `node tools/kiem-tra-man.mjs` báo nếu thiếu từ nào.
Mọi chữ hiển thị là cặp `['tiếng Việt', 'English']`. Chạy `node tools/kiem-tra-man.mjs` để kiểm tra.

## Đưa lên sakejino.com

Xem [deploy/HUONG-DAN.md](deploy/HUONG-DAN.md). Sau khi cài một lần, chỉ cần `git push` là trang tự cập nhật.

## Cấu trúc

```
index.html, manifest.webmanifest, sw.js   khung trang, cài như ứng dụng, ngoại tuyến
css/style.css                             giao diện + 5 bộ màu theo tuổi + bố cục cảm ứng
js/app.js                                 các màn hình, kéo thả
js/engine.js                              bộ máy chạy chương trình (dùng được trong Node để kiểm thử)
js/levels.js                              dữ liệu vùng và màn
js/gen.js, js/words.js                    sinh màn (Bảng 100, ghép chữ, đoán đích), từ vựng tiếng Anh theo Unit
js/characters.js                          nhân vật: Bíp, Rex, Sharky (hình, từ vựng, thế giới)
js/i18n.js                                chữ hai thứ tiếng
js/store.js, js/sound.js, js/art.js       lưu tiến độ, âm thanh, hình vẽ SVG
tools/                                    máy chủ web, kiểm tra màn, tạo biểu tượng
deploy/                                   cài đặt và tự cập nhật trên Windows
KE-HOACH.md                               lộ trình phát triển theo độ tuổi
```
