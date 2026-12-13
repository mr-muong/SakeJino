# Thiết kế: hai cửa (Học tập / Năng khiếu lập trình)

Trạng thái: **đã duyệt hướng đi** (2026-12-13). **Đợt 1 xong:** trang chủ hai cửa, menu Năng khiếu, Cửa 1 lớp 2, Ba Mẹ chọn lớp.
**Bám sách cả năm:** 193 bài theo đúng số và tên bài trong sách (mục 3a). **Đợt 2 (thi) xong** (2026-12-13, mục 3b). **Đợt 3 xong** (2026-12-14, mục 5), cả vùng 12 (sự kiện, 2026-12-14). **Đợt 4:** trò lớp 2 đã đủ (thêm 4 bộ vần khó); còn lớp 3. **Chồi Non (vùng 1–6) làm lại như đợt 3** (2026-12-14): bỏ 22 màn học thuần (nghe chọn, đoán chữ, ghép hình phép tính, bài toán có bọ, trả / thối tiền, xếp hộp, nhân chia, ghép từ, ô chữ…), thêm 16 màn lập trình (đi vòng, chữ Z, hành lang chữ L, bậc thang dài, thiếu / thừa bước, lặp sai hướng, hai con bọ, Nếu ô xanh, đi xuống gặp đỏ, ba bậc ⭐, ụ đất ⭐, ⭐ dài hơn, vẽ chữ U); giữ màn Bảng số 100 và ghép chữ (vẫn là lập trình đường đi) và câu đố tư duy. Sao của màn bỏ không còn tính. **Lớp 3 bắt đầu** (2026-12-14): `js/school/lop-3.js` theo mục lục sách lớp 3 (Toán 16 chủ đề / 81 bài, Tiếng Việt 8 chủ điểm, Tiếng Anh 20 unit; mục lục chi tiết ở `SakeJino-TaiLieu/muc-luc-lop-3.md`, ngoài repo). Đã mở Toán chủ đề 1–2 (Bài 1–15) với 2 trò mới: `findx` (tìm thành phần + − × :) và `part` (một phần mấy); các chủ đề khác hiện "Sắp có bài". Đề thi của một học kì chỉ mở khi soạn xong cả học kì.

## 1. Vì sao tách

Trang ban đầu để rèn **lập trình và STEM**. Đến vùng 7–11 phần lớn màn là bài học trên lớp (chính tả, đồng hồ, lịch, đo lường…):
chỉ 3–6 màn lập trình mỗi vùng (vùng 9–11 khoảng 20%). Tách làm hai cửa, dùng chung một "vỏ":

| | Cửa 1 · Vừa học vừa chơi | Cửa 2 · Năng khiếu |
|---|---|---|
| Mục tiêu | Bám sát chương trình trên lớp (bộ Kết nối tri thức) | Phát triển năng khiếu; trước mắt là **Lập trình** |
| Cấu trúc | Lớp → học kì → môn → chủ đề → bài học, ôn tập, thi | Đảo → vùng → màn (như hiện nay) |
| Mở khóa | Ba Mẹ chọn lớp; chủ đề mở theo thứ tự sách, không ép đi hết | Đi lần lượt, khó dần |
| Nội dung | Các trò kéo thả đang có + trò mới theo SGK | Màn lập trình + vài câu đố tư duy STEM |

**Vỏ dùng chung (không đổi):** tài khoản gia đình, hồ sơ bé, nhân vật, sao, giới hạn giờ chơi, Góc Ba Mẹ, đồng bộ, VI/EN,
giao diện theo tuổi. **Không đổi:** engine lập trình (`js/engine.js`), 46 trò trong `js/games/`, server, công cụ kiểm tra.

## 2. Trang chủ và đường dẫn

- Trang chủ (`#/`): hai cửa lớn — 📚 **Học mà chơi** và 🚀 **Năng khiếu** (bên trong: 💻 Lập trình; sau này 🎵 Âm nhạc, 🎨 Vẽ, ♟️ Tư duy…).
- Cửa 2 giữ nguyên đường dẫn hiện có (`#/dao/…`, `#/vung/N`, `#/man/ID`) để link cũ vẫn chạy.
- Cửa 1 dùng đường dẫn mới: `#/hoc` (chọn lớp) → `#/hoc/2` (bản đồ lớp 2) → `#/hoc/2/toan` (đường của môn)
  → `#/bai/<id>` (chơi một bài) → `#/thi/<id>` (bài thi).
- Code: dữ liệu Cửa 1 trong `js/school/lop-2.js` (sau này `lop-3.js`…), màn hình trong `js/school/screens.js`.
  Mỗi bài vẫn là một màn dạng `gen` như hiện nay, nên dùng lại nguyên các trò, `materialize`, `CHECKS` và tool kiểm tra.
- Đã làm (đợt 1): `#/` hai cửa · `#/nang-khieu` (💻 Lập trình mở, 🎵 🎨 ♟️ 🔬 "sắp mở") · `#/lap-trinh` = bản đồ đảo cũ
  (có nút 🏠 về trang chủ) · `#/hoc` chọn lớp · `#/hoc/2` trường (Học kì 1 / 2, thẻ 3 môn, Lâu đài thi "sắp mở")
  · `#/hoc/2/<toan|tv|ta>` đường các chủ đề · `#/bai/<id>` · `#/on-tap/<chủ đề>`. Mã bài: `h2-toan-10a`, ôn tập `h2-toan-10-on`.
  Học kì tự chọn theo tháng (8 → 1 là kì 1). Bài trong Cửa 1 không khóa: bé chọn bài theo bài đang học ở lớp.
  Ôn tập = các bài của chủ đề chơi nối tiếp, mỗi bài tối đa 2 lượt; sao = trung bình; xong thì rương 🧰 thành 🎁.
  Chủ đề chưa có trò (Toán CĐ9 hình khối, CĐ12 cộng trừ phạm vi 1000, Tiếng Anh Unit 9–16) hiện "sắp có".

## 3. Cửa 1 · Vừa học vừa chơi

### Cấu trúc giống năm học thật
```
Lớp 2
 ├─ Học kì 1 (sách tập một)            ├─ Học kì 2 (sách tập hai)
 │   ├─ Toán: Chủ đề 1 … 7             │   ├─ Toán: Chủ đề 8 … 14
 │   │    ├─ Bài học (2–5 trò ngắn)    │   ├─ Tiếng Việt: 5 chủ điểm
 │   │    └─ Ôn tập chủ đề (rương)     │   └─ Tiếng Anh
 │   ├─ Tiếng Việt: chủ điểm …         └─ 🏰 Thi giữa kì 2, 🏆 Thi cuối kì 2
 │   ├─ Tiếng Anh
 │   └─ 🏰 Thi giữa kì 1, 🏆 Thi cuối kì 1
```
- **Bài học:** một trò ngắn bám một bài trong sách (ví dụ "Bảng nhân 2", "Phân biệt ng/ngh"). Có sao như màn hiện nay.
- **Ôn tập chủ đề:** mở khi xong các bài của chủ đề. Trộn các bài trong chủ đề, mỗi bài một lượt ngắn, rồi cho một rương quà.
- **Thi giữa kì / cuối kì** (mỗi môn): 8–10 câu trộn từ các chủ đề đã qua trong học kì. Bé làm lần lượt, không gợi ý.
  Chấm **điểm trên 10** như ở trường. Từ 5 điểm là đạt: có huy chương 🥉 5–6, 🥈 7–8, 🥇 9–10. Thi lại được, giữ điểm cao nhất.
  Kì thi mở sẵn, chỉ ghi gợi ý "nên học xong chủ đề X trước". Có đồng hồ đếm ngược và lựa chọn báo hết giờ (mục 8).
- **Ba Mẹ:** chọn lớp của bé trong **hồ sơ từng bé** (2026-12-14: cột `grade` của bảng kids, không còn ở cài đặt chung; Cửa 1 chỉ mở đúng lớp đó, `#/hoc` đi thẳng vào lớp của bé, lớp khác bị khóa. Sau này có thể thay bằng danh sách lớp / môn được phép cho từng bé). Độ tuổi (giao diện) cũng chỉ đặt trong hồ sơ bé. Xem điểm thi và chủ đề còn yếu (dùng lại nhật ký lỗi `log.m / w / v`).

### Phong cách game
Mỗi lớp là một **"Trường trên đảo"**: mỗi môn là một con đường qua các trạm (chủ đề). Trạm ôn tập là rương báu.
Cuối đường là lâu đài thi; qua thi thì treo huy chương lên bảng vàng của bé. Nhân vật của bé (Bíp / Rex / Sharky) dẫn đường,
câu chữ ngắn, có giọng đọc như các vùng hiện nay.

### Thi được làm thế nào
Bài thi là **một chuỗi các trò ngắn chơi liền nhau** (mỗi trò một lượt, đề tự sinh mới mỗi lần). Điểm = số câu đúng ngay lần đầu,
quy ra thang 10. Cần thêm vào mỗi trò kiểu "một lượt" (đa số trò đã có `rounds`, chỉ vài trò như ghép hình, phân loại cần thêm).

### 3a. Bám sách từng bài (2026-12-14, theo ý Ba)
- Mỗi bài trong Cửa 1 mang **đúng số và tên bài trong sách** (Kết nối tri thức, Global Success), ví dụ "Bài 29 · Ngày – giờ, giờ – phút",
  "Unit 9 · Mẫu câu: What do you want?". Tên bài là của sách; trò chơi, câu hỏi, bài đọc là **của mình** (không chép đề, không vẽ lại hình sách).
- Một bài có thể gồm **nhiều phần** chơi liền nhau, giống các phần của bài trong sách (Phần 1/3…). Sao của bài = trung bình các phần.
- Tiếng Việt: bài lẻ = Đọc (bài đọc tự soạn cùng chủ đề), bài chẵn = Đọc → Chính tả (đúng cặp âm / vần trong sách) → Luyện tập
  (từ ngữ, câu, dấu câu). Tiếng Anh từ Unit 7: mỗi Unit 3 bài (Từ mới, Mẫu câu, Âm), rồi Fun time / Review như sách.
- Ôn tập chủ đề: tối đa 5 phần, lấy trò luyện tập của các bài (không lấy "Luyện tập chung").
- **Đã bám sách cả năm** (2026-12-13): Toán Bài 1–75, Tiếng Việt tập một Bài 1–32 và tập hai Bài 1–30, Tiếng Anh Unit 1–16 (kèm Fun time 1–4, Review 1–4).
  197 bài. Tiếng Việt có thêm 4 bài **Ôn tập giữa / cuối học kì I, II** (cuối chủ điểm 2, 4, 6, 9; số bài hiện "Ôn"; bài đọc tự soạn 4 câu hỏi,
  chính tả các vần đã học, từ loại / kiểu câu, dấu câu, xếp câu). Chúng không vào phần Ôn tập chủ đề (🧰).
- **Bíp giảng bài** (🎬, xem lần đầu trước khi chơi, xem lại được): 25 bài, gồm Bài 7, 10, 11, 14–17, 25, 26, 29, 30 Toán,
  Bài 1, 4, 8, 26 Tiếng Việt, và từ mới của Unit 7–16 (Bíp đọc tiếng Anh).
- Trò mới cho Cửa 1: toán có lời văn (thêm / bớt, nhiều hơn / ít hơn, kg, lít, nhân, chia), bảng chữ cái, điểm / đoạn thẳng / đường thẳng /
  ba điểm thẳng hàng, một ngày 24 giờ, bảng nhân / chia (thừa số, tích, số bị chia…), cộng trừ cột số có ba chữ số, khối trụ / khối cầu.
  Chính tả thêm 17 bộ vần của sách (iên/yên/uyên, ai/ay, ao/au, ac/at, iu/ưu, ăt/ăc, uc/ut, iêt/iêc, uôt/uôc, ươc/ươt, êt/êch, eo/oe, ên/ênh,
  ip/iêp, im/iêm, iu/iêu, in/inh). Từ vựng tiếng Anh thêm Unit 9–16.

### 3b. Thi đã làm (đợt 2, 2026-12-13)
- **Một kiểu đề, một màn làm bài** cho mọi đề (người dùng quyết định 2026-12-13: không tách "đề của cô", đề tự sinh theo đúng khuôn đề của lớp).
- Lâu đài thi (`#/thi`, `#/thi/k1`, `#/thi/k2`, `#/thi/<mã>`): mỗi môn, mỗi học kì có **Thi giữa kì** và **Thi cuối kì** tự sinh (đề mới mỗi lần),
  và ở học kì 1 thêm **45 đề ôn của lớp 2C6** (Ban Phụ Huynh soạn từ tài liệu cô chủ nhiệm; dùng trong gia đình), giữ nguyên câu, thứ tự, điểm.
  Mã đề: `h2-toan-k1-gk` (tự sinh), `2c6-math-1` (đề của lớp).
- Ba dạng câu: **chọn đáp án**, **điền vào ô** (chọn sẵn hoặc gõ số) do máy chấm; **tự luận** (giải toán có lời văn, viết câu, đoạn văn,
  nghe – viết) con làm ra giấy, nộp bài xong Ba Mẹ chấm theo đáp án (đủ / nửa / chưa / bỏ qua).
- Khuôn đề tự sinh (`js/school/exam-gen.js`), theo đề của lớp:
  - Toán: 10 câu, 10 điểm. Câu 1–6 chọn đáp án, câu 7 tính 4 phép, câu 8 điền (dãy tính, Đ/S, >, <, =, tháp số), câu 9–10 toán có lời văn
    (cuối kì: câu 10 hai bước). Nội dung theo chủ đề trong phạm vi bài thi.
  - Tiếng Việt: 12 câu, 16 điểm. Bài đọc (của mình) với 3 câu đọc hiểu + 1 câu từ loại (0,5 điểm mỗi câu), 1 câu trả lời (1), từ chỉ
    sự vật / hoạt động / đặc điểm (1), kiểu câu (1), viết câu theo tình huống (1), 2 câu chính tả theo các bài đã học (0,5), viết đoạn văn (6),
    nghe – viết (3).
  - Tiếng Anh: 8 câu nhìn hình chọn từ, rồi câu thiếu một từ (có nghĩa tiếng Việt): giữa kì 10 câu, cuối kì 12 câu.
  - Phạm vi: giữa kì tới mốc ôn tập giữa kì của sách (Toán CĐ 1–3 / 8–10, Tiếng Việt chủ điểm 1–2 / 5–6, Tiếng Anh Unit 1–4 / 9–12;
    ghi ở `mid` trong `lop-2.js`), cuối kì cả học kì.
- Điểm quy về thang 10, làm tròn 0,5. 🥉 5–6, 🥈 7–8, 🥇 9–10; dưới 5 chưa đạt. Giữ điểm cao nhất, số lần, câu sai. Sau khi nộp: xem lại từng câu.
- Đồng hồ đếm ngược: Toán 40 phút, Tiếng Việt 60, Tiếng Anh 35. Góc Ba Mẹ: nút **"Thi: hết giờ thì nộp bài"** (mặc định bật) và bảng **Điểm thi**.
- Điểm lưu `state.exams`, đồng bộ lên server (gộp: điểm cao nhất, lần thi mới nhất). Code: `js/school/exam.js` (danh sách, màn làm bài, chấm),
  `js/school/exam-gen.js` (sinh đề). Đề của lớp: `de-co/de.json` + `de-co/img/` (chuyển từ bản tải về, bản gốc ở `SakeJino-TaiLieu/`).
- **Ba Mẹ xem kết quả theo đề** (2026-12-13): Góc Ba Mẹ chia theo môn, mỗi đề một dòng (điểm cao nhất, số lần, ngày); mở ra thấy 3 lần thi
  gần nhất (giờ, điểm, thời gian, ⏰ nếu quá giờ) và nút **Xem bài làm**: mở lại cả bài con đã làm, từng câu đúng / sai, con chọn gì, đáp án.
  Mỗi lần thi lưu bài làm gọn (`hist`: câu trả lời, điểm Ba Mẹ chấm, mã sinh đề `seed`; đề tự sinh dựng lại từ `seed`).
- **Bảng thi đua chung** (`#/thi/bang`, quyết định 2026-12-13): mọi gia đình cùng xem; mọi bé tự có mặt, Ba Mẹ tắt được từng bé
  ("Đưa bé lên bảng thi đua chung", `boardOff`). Hiện **tên bé trong hồ sơ**, không hiện tên gia đình, chỉ gửi tên và điểm thi.
  Hai bảng: **Bảng tổng** (xếp theo số 🥇, rồi 🥈, 🥉, rồi tổng điểm các đề) và **Theo đề** (điểm cao nhất, bằng điểm thì ai nhanh hơn).
  Chỉ so các bé cùng lớp (lớp Ba Mẹ chọn). Máy chủ: `GET /api/board?grade=2` (phải đăng nhập), tính lại tối đa 30 giây một lần.

## 4. Xếp các màn học hiện có vào Lớp 2

Tên chủ đề Toán / Tiếng Việt lấy theo SGK (`CHUONG-TRINH.md`, sách tải trong `../SakeJino-TaiLieu`). Khi làm sẽ đối chiếu lại từng bài với sách.

| Lớp 2 | Chủ đề (SGK) | Trò đang có sẽ dùng (mã màn cũ) |
|---|---|---|
| Toán HK1 | CĐ1 Ôn tập và bổ sung (số đến 100, nhiều hơn / ít hơn) | `hundred` (1-5, 1-11), `order` số (3-9), `bars` (9-12) |
| | CĐ2 Cộng, trừ trong phạm vi 20 | `jigsaw` (1-13, 3-4), `fixsum` (3-6), `sort` phép tính bằng nhau (4-6) |
| | CĐ3 Khối lượng (kg), dung tích (lít) | `weigh` (7-10, 8-18), `jugs` (7-5, 8-6, 8-13) |
| | CĐ4 Cộng, trừ có nhớ trong phạm vi 100 | `hundred` (2-9, 2-12), `jigsaw` (3-10), `box` (9-2) |
| | CĐ5 Hình phẳng (đoạn thẳng, đường gấp khúc, tứ giác) | `polyline` (11-2), `shapes` (11-11) |
| | CĐ6 Ngày – giờ, giờ – phút, ngày – tháng | `clock` (7-4, 7-13, 8-5), `calendar` (11-7) |
| Toán HK2 | CĐ8 Phép nhân, phép chia | `group` (2-10, 5-4, 5-11), `times` (5-5), dãy số cách đều (2-6, 5-8) |
| | CĐ10 Các số trong phạm vi 1000 | `place` (7-2, 8-2), `order` số ba chữ số (7-7) |
| | CĐ11 dm, m, km. Tiền Việt Nam | `measure` (11-4), `pay` (4-3, 4-8), `cashier` (9-11) |
| | CĐ12 Cộng, trừ trong phạm vi 1000 | *(cần trò mới)* |
| | CĐ13 Thống kê, xác suất | `chart` (11-8), `chance` (11-12), `sort` theo nhóm (4-2) |
| Tiếng Việt | theo chủ điểm, mỗi bài chính tả / luyện từ và câu của sách | `vspell` (8-3, 9-3, 10-2, 10-9, 11-3, 11-10), `vsort` (8-7, 9-7, 9-13, 11-6), `punct` (8-12, 10-6), `pairs` (10-4, 10-10), `vread` (9-17, 10-14), `vorder` (8-17, 10-13, 11-13) |
| Tiếng Anh 2 | theo unit sách Tiếng Anh 2 | `spell`, `listen`, `guess`, `compound`, `numword`, câu tiếng Anh (`order` sentence), `crossword`, `compass`, `sort` chữ cái đầu |

Trò làm thêm cho đủ chương trình: cộng trừ có nhớ phạm vi 1000 (đặt tính), khối trụ / khối cầu, các vần khó của Tiếng Việt 2 tập hai.
Các màn vùng 1–6 **chưa động tới** (theo ý Ba: lọc từ vùng 7); trò của chúng vẫn được *dùng lại* trong Cửa 1 với đề mới.

## 5. Cửa 2 · Năng khiếu Lập trình

- **Giữ ở Cửa 2:** màn bản đồ / rùa (`map`, `turtle`, bút vẽ, nhảy, biến số, cảm biến), `predict` đoán đích, `findbug` tìm bọ,
  `builder` tự thiết kế màn, xếp các bước (`order` bước đi), và các **câu đố tư duy**: `rules` băng chuyền nếu–thì,
  `machine` / `secret` máy bí mật, `signs` đường biển báo, `lab` phòng thử nghiệm, `piggy` heo đất (biến số), `pyramid`, `sudoku`,
  `balance`, `cipher`, chuỗi hạt `pattern`.
- **Chuyển sang Cửa 1:** mọi màn chính tả, từ loại, dấu câu, đọc hiểu, đồng hồ, lịch, đo lường, tiền, số đến 1000, biểu đồ…
  (khoảng 50 màn ở vùng 7–11, xem bảng mục 4).
- **Làm lại vùng 7–12:** mỗi vùng **12 màn: 9–10 màn lập trình + 2–3 câu đố tư duy**. Cần viết thêm khoảng **30 màn lập trình**.
  Để đỡ đơn điệu, thêm các kiểu màn lập trình cho rùa: đoán đích có rẽ, tìm bọ trong chương trình rùa, xếp lại chương trình.

| Vùng | Khái niệm lập trình | Màn lập trình hiện có → cần |
|---|---|---|
| 7 Rừng Rẽ Hướng | đi tới / rẽ trái / rẽ phải, lặp | 6 → 10 |
| 8 Mê Cung Cảm Biến | lặp tới khi, cảm biến, nếu | 6 → 10 |
| 9 Thung Lũng Biến Số | biến số 🎒, cửa đếm | 3 (+ lab, secret, signs, piggy) → 9 |
| 10 Cầu Tọa Độ | tọa độ, nhảy 🦘 | 3 (+ đoán đích) → 9 |
| 11 Xưởng Vẽ Hình | bút vẽ, nhấc / hạ bút, ⭐ | 4 → 10 |
| 12 (mới) | sự kiện: khi chạm / khi gặp… | 0 → 10 |

**Đã làm (đợt 3, 2026-12-14):** bỏ các màn học khỏi vùng 7–11 (chúng đã có trong Cửa 1), thêm 24 màn lập trình mới, giữ 2–4 câu đố tư duy mỗi vùng.
Mã màn cũ được **giữ nguyên** (màn mới có mã mới, ví dụ `7-15`), nên sao đã có không mất và không cần bảng đổi mã; số thứ tự hiện trên
thẻ màn là thứ tự chơi. Link tới màn học đã bỏ (ví dụ `#/man/8-3`) tự mở trang của vùng. Sao của màn đã bỏ vẫn nằm trong dữ liệu nhưng không còn tính.

| Vùng | Số màn | Màn mới |
|---|---|---|
| 7 | 12 (10 lập trình + tháp số, ô số bí ẩn) | Đường chữ U, Quay đầu lại, Lặp trong lặp (hình chữ nhật), Lên núi xuống núi |
| 8 | 12 (9 + mật thư, ô số bí ẩn, cân thăng bằng) | Cầu thang dài (lặp tới đích), Bám tường phải, Ô đỏ và bức tường |
| 9 | 11 (7 + phòng thử nghiệm, heo đất, máy bí mật, đường biển báo) | Hộp số 4, Đi bằng số táo, Cửa số chẵn, Bậc thang cao dần |
| 10 | 10 (8 + tên của ô, ô chữ tọa độ) | Nhảy rồi đi, Nhảy rồi rẽ, Nhảy ghép chữ SUN, Nhảy vào mê cung, Dừng ở ô nào? (khó) |
| 11 | 11 (9 + chuỗi hạt, tháp số) | Vẽ hình vuông, chữ U, dấu cộng, chữ E, tường lâu đài |

| 12 | 2 (ô số bí ẩn rất khó, cân thăng bằng khó) | Tháp Sự Kiện (2026-12-14): khối mới ⚡ "Khi … thì …" đặt riêng cạnh chương trình chính, tự chạy khi chạm tường 🧱, tới ô 🟥 / 🟦, nhặt được đồ ✋ (`engine.js`); 8 màn: khi chạm tường, khi tới ô màu, khi nhặt được đồ, quay đầu, hai luật, nhặt rồi rẽ trái, máy cắt cỏ, cánh đồng lớn |

## 6. Mã màn và sao của các bé

- Màn chuyển sang Cửa 1 có mã mới (ví dụ `h2-toan-3a`), màn vùng 7–11 được đánh số lại.
- Thêm bảng `MÃ CŨ → MÃ MỚI` (`js/migrate.js`). Khi mở app, sao và "đã bỏ qua" của mã cũ được chép sang mã mới, rồi đồng bộ
  lên server như bình thường (server gộp theo mã nên không cần sửa). Link cũ `#/man/8-3` tự chuyển sang bài mới.
- Nhật ký lỗi cho Ba Mẹ (từ sai, phép tính sai, lỗi tiếng Việt) giữ nguyên.

## 7. Làm theo đợt (mỗi đợt chạy được và đưa lên được)

1. **Vỏ + Cửa 1 lớp 2:** trang chủ hai cửa, bản đồ "Trường trên đảo" lớp 2, các chủ đề với bài học + ôn tập dùng trò có sẵn,
   Ba Mẹ chọn lớp. Cửa 2 lúc này vẫn như cũ.
2. **Thi:** chuỗi trò một lượt, điểm trên 10, huy chương, bảng vàng; điểm thi trong Góc Ba Mẹ.
3. **Cửa 2 gọn lại:** bỏ màn học khỏi vùng 7–11, viết thêm màn lập trình, đánh số lại, bảng đổi mã sao, link cũ tự chuyển.
4. **Bổ sung chương trình lớp 2:** trò còn thiếu (cộng trừ phạm vi 1000, khối trụ / cầu, vần khó). Xong 2026-12-14: cộng trừ 1000 và khối đã có từ trước, thêm 4 bộ vần khó (oai/oay/uây, oan/oăn/oang/oăng, oac/oăc/oach, uynh/uych/uya) vào Bài 16, 26, 28, 30 tập hai. Sau đó lớp 3 (Đảo Lá) theo cùng khuôn.

## 8. Ba đã quyết (2026-12-13)

1. **Vùng 1–6 giữ nguyên** (phần làm quen cho bé nhỏ). Chỉ làm lại vùng 7 trở đi.
2. **Rót nước (lít) và cân gạo (kg) sang Cửa 1** (bài Toán 2, chủ đề 3). Các câu đố tư duy khác ở lại Cửa 2.
3. **Thi có đếm giờ**: đồng hồ đếm ngược trên màn thi, thời gian làm bài được ghi cho Ba Mẹ xem. Có **lựa chọn báo hết giờ**
   (Ba Mẹ bật / tắt trong Góc Ba Mẹ): bật thì hết giờ hiện thông báo và nộp bài; tắt thì bé làm tiếp, chỉ ghi lại thời gian.
