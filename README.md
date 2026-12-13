# Đảo Khám Phá · Discovery Isle

Trang học lập trình và tư duy dạng trò chơi cho trẻ em, chạy tại **sakejino.com**.
Con dẫn robot **Bíp** đi nhặt pin bằng các khối lệnh: tuần tự, vòng lặp, rồi đến gỡ lỗi, điều kiện, hàm…

- 🇻🇳 Tiếng Việt / 🇬🇧 English, đổi bất cứ lúc nào (nút VI/EN)
- 5 giao diện theo tuổi: **Kẹo ngọt** (5–6) · **Hoạt hình** (7–8) · **Phiêu lưu** (9–10) · **Hiện đại** (11–12) · **Đêm công nghệ** (13+)
- Dùng tốt trên điện thoại, iPad, tablet: kéo thả bằng ngón tay, nút to, rung phản hồi, cài lên màn hình chính
- Tài khoản gia đình (cần **mã mời** để tạo), mỗi bé một hồ sơ riêng, mã hình 3 hình tùy chọn; dữ liệu lưu trên mini PC (SQLite), sao lưu hằng ngày
- Chơi ngoại tuyến rồi tự đồng bộ khi có mạng, gộp tiến độ không mất sao; không quảng cáo
- Góc Ba Mẹ (mật khẩu gia đình): tiến độ theo kỹ năng, từ / phép tính bé hay sai, giới hạn phút chơi, lớp của bé, quản lý hồ sơ bé
- Trang chủ có **hai cửa** (THIET-KE-2-CUA.md): 📚 **Học mà chơi** (Toán, Tiếng Việt, Tiếng Anh theo sách lớp 2: chủ đề, bài học, ôn tập)
  và 🚀 **Năng khiếu** (💻 Lập trình = các đảo; âm nhạc, vẽ, cờ, khoa học sau này)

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

`kiem-tra-api.mjs` chạy máy chủ thật với thư mục dữ liệu tạm: đăng ký bằng mã mời, đăng nhập, hồ sơ bé, mã hình, đồng bộ, không khóa khi nhập sai (chỉ chờ chưa tới 1 giây mỗi lần sai), bảng thi đua chung (`GET /api/board`: chỉ tên bé và điểm, bé bị Ba Mẹ tắt không hiện).
`kiem-tra-man.mjs` kiểm tra mọi màn đều giải được, lời giải mẫu thắng, màn vòng lặp bắt buộc phải dùng khối Lặp,
màn Nếu / ⭐ bắt buộc phải dùng khối đó (chỉ Lặp + mũi tên thì vượt giới hạn khối), màn sửa lỗi có đúng số chỗ sai, màn tìm bọ chỉ có một khối sửa được.
Mini PC và GitHub Actions đều chạy kiểm tra này trước khi đưa bản mới lên.

## Thêm màn chơi

Mỗi vùng là một file `js/zones/zone-NN.js` (thẻ vùng + các màn theo thứ tự chơi); `js/levels.js` chỉ ghép danh sách.
Vùng mới: chép một file vùng, đổi `id`, rồi thêm một dòng `import` và tên vào `BUILT` trong `js/levels.js`.
Ký hiệu bản đồ: `.` trống · `S` nhân vật · `B` vật phẩm · `#` đá · `~` nước · `T` cây ·
`R` ô đỏ 🟥 / `U` ô xanh 🟦 (cho khối Nếu) · `1`–`9` đồ vật theo `tokens` của màn (đồng tiền, món cần nhặt, món sai).

Khối lệnh: mũi tên, `loop` (Lặp), `if` + ô `R`/`U` (Nếu … thì, đặt trong Lặp), `call` (⭐, khối tự làm; màn ghi `solutionFn`).
Màn sửa lỗi có `bugged` (chương trình sai nạp sẵn) và `fixes` (số chỗ sửa ít nhất, để tính 3 sao).
Lời thoại dùng từ thay thế như `{hero}`, `{item}`, `{Rock}` để đọc đúng với mọi nhân vật (danh sách ở đầu `js/zones/helpers.js`).

Màn có `gen` được sinh mới mỗi lần chơi (`js/gen.js`), có nút 🔄 Bài khác:
- Stars are saved by level id. Once kids play a zone, keep its ids: give a new level the next free id (e.g. `1-17`) and place it anywhere in the list; the number shown is the position. A zone or level the kid already has stars in stays open.
- `spell` 🔤 Đường chữ cái: nhặt chữ theo thứ tự để ghép từ tiếng Anh (`js/words.js`, 8 Unit theo sách lớp 2; Ba Mẹ chọn Unit đang học).
- `hundred` 🔢 Bảng 100: → +1, ← −1, ↓ +10, ↑ −10; cộng trừ trong phạm vi 100.
- `predict` 🔮 Đoán đích: đọc chương trình có sẵn, chạm vào ô / số nhân vật sẽ dừng (`fn: true`: chương trình có khối ⭐).
- `walk` dẫn đường ngẫu nhiên nhặt vật phẩm giữa các tảng đá.
- `findbug` 🐞 Tìm con bọ: chương trình có đúng một khối sai, chạy thử rồi chạm vào khối sai.
- `shop` 💰 Đi chợ: nhặt đồng 1, 2, 5, 10 nghìn sao cho vừa đủ giá; nhặt thừa là sai.
- `pick` 🧺 Danh sách tiếng Anh: chỉ nhặt món có tên tiếng Anh cho sẵn, giẫm món khác là sai.
- `times` ✖️ Phép nhân: làm khối ⭐ = +k trên Bảng 100 rồi dùng n lần (k × n là cộng k lặp lại n lần).

Trò chơi không dùng bản đồ: mỗi trò là MỘT file `js/games/<kind>.js` tự đủ (sinh đề `gen`, màn hình `screen`, kiểm tra `check`,
chữ riêng `text`, CSS riêng `css`, biểu tượng `icon`), đăng ký trong `js/games/index.js`. Phần dùng chung: `js/games/kit.js`
(khung trang, kéo thả bằng ngón tay hoặc chạm-chọn rồi chạm-đặt, chia vòng) và `js/games/shared.js` (tiền, đồ vật, ô lưới, …).
Trò mới: chép một trò nhỏ (ví dụ `compound.js`), sửa, rồi thêm vào danh sách trong `js/games/index.js` (và tên file vào `sw.js`):
- `order` 🗂️ Xếp thẻ: các bước một việc hằng ngày, hoặc dãy số; `fix: true` là thẻ đã bị đảo chỗ, kéo đè để đổi.
- `guess` 🔤 Đoán chữ tiếng Anh: `fill` điền chữ thiếu, `scramble` chữ bị xáo trộn, `fix` một chữ bị viết sai.
- `jigsaw` 🧩 Ghép hình: mỗi mảnh mang một phép tính, đặt vào ô có đáp số.
- `fixsum` 🧮 Bài toán có bọ: một phép tính sai đáp số, kéo đáp số đúng đè lên.
- `sort` 🧺 Phân loại theo luật Nếu: trái cây / con vật, lớn hơn k, bằng k, chữ cái đầu tiếng Anh.
- `rules` 🚦 Băng chuyền: viết luật "Nếu 🍎 thì ⬅️ … Còn lại thì ➡️" cho mọi món vào đúng giỏ.
- `pay` 💵 Trả tiền vừa đủ (ít tờ nhất được 3 sao), hoặc thối tiền.
- `listen` 🎧 Nghe từ tiếng Anh, kéo đúng hình vào giỏ.
- `machine` ⚙️ Máy ⭐ biến số: tính số đi ra, hoặc đoán luật bí mật (zone 5).
- `pattern` 📿 Chuỗi hạt lặp lại, hoặc dãy số đếm cách đều; kéo vào ô trống.
- `group` 📦 Xếp đồ vào các hộp bằng nhau (nhân) hoặc chia đều (chia), rồi trả lời.
- `compound` 🧱 Ghép hai từ tiếng Anh nhỏ thành từ lớn (sun + flower = sunflower).
- Zones 3–6 use a more grown-up look over the 5–8 cartoon looks: `<html data-scene="cave|market|workshop|peak">` (the zone's theme) picks the colours and the scene picture (css/style.css, "Zones 3–6" block). Zone 6 (`theme: 'peak'`):
  `pyramid` 🔺 tháp số, `sudoku` 🔲 ô số 4×4 bằng hình, `balance` ⚖️ cân thăng bằng, `crossword` ✏️ ô chữ tiếng Anh,
  `cipher` 🔐 mật thư (phép tính → số → chữ), `builder` 🛠️ bé tự thiết kế màn (`mode: 'challenge'` = Đố Ba Mẹ: bé phải tự giải trước).
  Hand levels with `paint: true` 🎨 colour every cell the hero walks on. Kid-made levels live in `state.custom` (route `#/tu-lam/<id>`,
  merged on the server by id in `server/merge.mjs`).
- Big Bud Isle (Đảo Chồi Lớn, 7–8, grade 2 harder; zones with `isle: 'choi2'`, map route `#/dao/choi2` (old link `#/dao/la` redirects), opens after zone 6): hand levels with `turtle: true` and `face`
  use relative blocks `fwd` / `tl` / `tr` (the hero faces a way, a small arrow shows it), `until` = Repeat until the goal (main program only),
  and sensor Ifs `ifF` (blocked ahead), `ifLo` / `ifRo` (path on the left / right). Scenes `jungle` (zone 7) and `maze` (zone 8).
  New mini-games: `place` 💯 hundreds / tens / ones (`mode: 'read' | 'expand'`), `clock` 🕒 read the time (`mins`, `add` = minutes later),
  `order` with `what: 'sentence'` (English word cards make a sentence, read aloud at the end).
  Measuring (animated): `jugs` 🫗 fill / pour / empty water cans to get exactly N litres (`caps` pairs, `steps` = fewest-move range,
  `tap: false` + `start` = share the water with no tap), 3 stars at the fewest moves; `weigh` 🌾 weigh N kg of rice on a pan balance
  with kg weights (`sets`, `both: true` = the answer needs a weight on the rice pan, e.g. 4 = 5 − 1).
- Variable Valley (zone 9, `tree: true` = a tree on the zone page grows with each level won): the number box 🎒.
  Blocks `set` (🎒 = v), `add` (🎒 + v, v picked from a number list) and `fwdn` (forward as many steps as the box holds); level `bag` = start value.
  Map tokens `{ door: n }` (gate that opens only when the box holds exactly n, else crash 'door') and `{ emoji, bag: k }` (picking it up adds k).
  Only 3 coding levels; the rest are drag-and-drop: `lab` 🧪 change the numbers of a spiral program until the path has the right length,
  `box` 📦 mystery box sums (? + 7 = 15) on a balance, `piggy` 🐷 piggy bank through the week (`double` = one day doubles it), `secret` 🕵️
  feed a machine numbers, then guess its hidden rule (+n, −n, ×n), `signs` 🪧 choose signs at each fork so the box ends on the flag number,
  `cashier` 🧾 scan items (the total grows) then give change, `bars` 📊 bar model for "more than / fewer than", `numword` 🔢 English
  number words; `pattern` numbers with `box: true` (steps may be negative) and `order` sentences with `pool: 'num'`.
- Vietnamese lessons (`js/games/vspell.js`, `vsort`, `punct`, `pairs`, `vread`, `vorder`; our own word lists and passages; topics follow the grade 2–3 school book, nothing copied):
  `vspell` ✍️ fill the missing syllable (`sets`: `ngngh`, `ggh`, `ck` follow the ngh / gh / k-before-i-e-ê rule; `chtr`, `sx`, `rdgi`, `hoinga`),
  `vsort` 🧺 words into baskets (`set: 'kind2' | 'kind3'` = things / actions / qualities) or sentences into Ai là gì? / Ai làm gì? / Ai thế nào?
  (`set: 'pattern'`), `punct` ❓ drag . ? ! or a comma into the gap, `pairs` ↔️ match same (`same`) or opposite (`opp`) meanings,
  `vread` 📖 read a short passage and answer questions (`level` 1 / 2), `vorder` 🗂️ word cards make a Vietnamese sentence (other right orders
  in `alts`). Read aloud with a Vietnamese voice; mistakes go to the parents' report under "Tiếng Việt" (`state.log.v`).
  Zones 8 and 9 have 4 of them each (19 levels per zone).
- Coordinate Bridge (zone 10, `bridge: true` = a bridge on the zone page gets a plank per level won; `js/games/coord.js`, `gridword`, `fence`, `compass`): squares are named
  column letter + row number with row 1 at the BOTTOM (C4). Levels with `coords: true` show the labels on the board. Block `jump`
  ({ t: 'jump', x, y }, face "🦘 C4", square picker) jumps straight to a square (over water, keeps the facing). Mini-games: `coord` 📍
  tap / name a square, `gridword` 🔠 tap squares in order to spell a Vietnamese word, `fence` 🪵 perimeter (`perim`) or area (`area`) of a
  garden on squared paper (`lshape` = L shapes), `compass` 🧭 English directions (north / south / east / west). 3 coding levels, 8 Vietnamese.
- Islands (`ISLANDS` in js/levels.js): two per age, the first easier, the second harder: Mầm Non / Mầm Lớn (5–6), Chồi Non (zones 1–6) /
  Chồi Lớn (zones 7–12) (7–8), Lá Non / Lá Lớn (9–10), Cây Non / Cây Lớn (11–12), Rừng Non / Rừng Già (13+). Lá Non opens with a grade-2 review.
- Shape Studio (zone 11): pen levels (`turtle: true, paint: true, pen: true`): the hero draws on every cell it walks on; blocks `pu` ✏️↑
  pen up and `pd` ✏️↓ pen down. With the pen down, stepping on a cell that is not part of the picture is a crash 'smudge'.
  `needLift: true` = the level cannot be drawn without lifting the pen (checked by tools/kiem-tra-man.mjs, `penShortest`).
  Multiple-choice maths games share `quizScreen` (js/games/kit.js) and `quizProblem` / `numberOptions` (shared.js): `polyline` 📏 broken
  lines (count parts, total length), `measure` 📐 ruler / unit cm-dm-m-km / convert, `calendar` 📅 a 2026 month page (weekday, first X,
  next week, days in month), `chart` 📊 picture graph (count, most, least, how many more, in all), `chance` 🎲 certain / possible /
  impossible, `shapes` 🔷 triangles and four-sided shapes. Vietnamese: `vspell` sets `ln` (l / n) and `anang` (an / ang), `vsort` `set: 'topic'`
  (school / family / nature words).
- Time-up popup: besides "Ba Mẹ cho thêm 15 phút" it has 👨‍👩‍👧 Góc Ba Mẹ (asks the parents' password; results and Đăng xuất are there)
  and 👥 Đổi người chơi.
- Reload: the home page has a ⟳ button (fresh files without closing the browser). When the server has a new version (sw.js VERSION is
  stamped on deploy), a "Có bản mới! ⟳ Tải lại trang" bar appears; the app also checks each time it comes back to the front.
- Skip: coding levels (map, predict, find-the-bug) have a ⏩ button. `state.skipped[id]` opens the next level and zone but gives no stars
  (merged on the server like stars).
- `jigsaw` với `mode: 'words'`: ghép hình bằng từ tiếng Anh thay cho phép tính.
- Thêm `bug: n` vào bất kỳ loại nào để có màn sửa lỗi: chương trình đúng bị làm sai n chỗ (màn ⭐ thì sai trong khối ⭐).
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
js/levels.js, js/zones/zone-NN.js         danh sách vùng; mỗi vùng một file (thẻ vùng + các màn)
js/school/                               Cửa 1 "Học mà chơi": lop-2.js (môn → chủ đề → bài theo số bài trong sách, bài đọc tự soạn), index.js (mã, tra cứu, phần của bài, ôn tập),
                                          screens.js (trang chủ hai cửa, menu, bài, ôn tập), teach.js + teach-lop2.js (Bíp giảng bài), pics.js (hình động), exam.js (Lâu đài thi: danh sách đề, màn làm bài, chấm), exam-gen.js (sinh đề giữa kì / cuối kì theo khuôn đề lớp 2C6; đề của lớp ở de-co/)
js/engine.js                              chạy chương trình (Lặp, Nếu, ⭐), đường ngắn nhất, chấm sao, đếm số chỗ sửa
js/games/<kind>.js                        mỗi trò kéo thả một file (sinh đề, màn hình, kiểm tra, chữ, CSS); index.js đăng ký
js/games/kit.js, js/games/shared.js       phần dùng chung của các trò (khung, kéo thả; dữ liệu chung)
js/gen.js, js/words.js                    sinh màn (Bảng 100, ghép chữ, đoán đích, tìm bọ, đi chợ, nhặt đồ, phép nhân), từ vựng tiếng Anh theo Unit
js/characters.js                          nhân vật: Bíp, Rex, Sharky (hình, từ vựng, thế giới)
js/i18n.js                                chữ hai thứ tiếng
js/store.js, js/sound.js, js/art.js       lưu tiến độ, âm thanh, hình vẽ SVG
tools/                                    máy chủ web, kiểm tra màn, tạo biểu tượng
deploy/                                   cài đặt và tự cập nhật trên Windows
KE-HOACH.md                               lộ trình phát triển theo độ tuổi
```
