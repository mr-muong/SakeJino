# Thiết kế: khung "Bài giải" cho toán có lời văn

- Bản 1: chốt 2026-12-15, đang chạy. Mỗi bước gồm một câu lời giải và một phép tính hai số. Xem mục cuối.
- **Bản 2: người dùng duyệt 2026-12-17 (cả 3 câu hỏi ở mục 9 theo đề xuất). Đợt 1 đã làm trên máy local, chờ người dùng xem lại, chưa đẩy lên.** Bài giải gồm 3 loại dòng, máy chấm từng dòng, đáp án mẫu viết có cấu trúc.

---

## 1. Vì sao làm lại

| Bản 1 đang vướng | Hậu quả |
|---|---|
| Máy đọc chữ của đáp án mẫu (`solOf`) để tìm phép tính | Câu có a) b), câu lập luận ("vì …"), chia có dư, (5 + 3) × 4 không đọc được nên bị chuyển sang làm giấy. Trong cùng một đề, bé gặp hai cách làm khác nhau. |
| Mỗi bước là một câu lời giải đi với đúng một phép tính `a ○ b = c` | Không viết được `(5 + 3) × 4 = 8 × 4 = 32`, phân số, số thập phân, tìm x. Lên lớp 3–5 sẽ không đủ. |
| Bài của bé phải khớp với các bước của bài mẫu | Bé làm đúng theo thứ tự khác vẫn có thể bị chấm sai. |

**Mục tiêu bản 2:** mọi bài toán có lời văn đều làm trong khung, ở mọi lớp. Khi lên lớp cao hơn, khung giữ nguyên, chỉ thêm phím vào bàn phím và thêm phép toán vào bộ chấm.

## 2. Phạm vi

- **Có:** câu toán có lời văn trong đề thi và đề kiểm tra do máy sinh (lớp 2, lớp 3), gồm cả câu có nhiều phần, câu lập luận và câu chia có dư.
- **Đợt 2:** đề do Ba Mẹ hoặc cô nhập (từ giấy qua doc-scan, Excel, hoặc soạn trên web).
- **Không đổi:** Tiếng Việt (viết câu, đoạn văn, nghe – viết) vẫn làm ra giấy rồi chụp ảnh, để bé rèn chữ. Ảnh chụp chỉ còn dùng cho những câu như vậy.
- **Không làm:** lớp 1 (chỉ có "viết phép tính thích hợp", đã có dạng điền ô).

## 3. Bài giải là các dòng, giống trang vở

Có 3 loại dòng, dùng cho mọi lớp:

| Dòng | Bé làm gì | Máy chấm |
|---|---|---|
| 💬 **Dòng lời** (lời giải, lập luận) | Lớp 1–2: chọn câu trong đề, gạch chữ, thêm chữ (như bản 1). Lớp 3 trở lên: thêm cách gõ chữ tự do. | Ba Mẹ hoặc cô chấm ✅ / ❌. Máy chỉ gợi ý. |
| 🔢 **Dòng phép tính** | Một biểu thức, viết được nối nhiều dấu bằng: `(5 + 3) × 4 = 8 × 4 = 32` | Máy tự tính lại từng dấu "=" |
| 🏁 **Đáp số** | Một ô cho mỗi phần a), b); đơn vị máy ghi sẵn | Máy so với đáp án |

- Bé tự quyết định số dòng và thứ tự các dòng: thêm, xoá, đưa lên, đưa xuống.
- Không bắt "một câu lời giải đi với một phép tính". Thường bé vẫn viết theo cặp như trên lớp, nhưng viết hai dòng lời liền nhau hay hai phép tính liền nhau cũng được.

### 3.1 Bố cục trên điện thoại (câu một phần)

```
┌ Toán có lời văn · 1 điểm ───────────────────────┐
│ Bao gạo to nặng 70 kg, bao gạo nhỏ nhẹ hơn bao  │
│ gạo to 55 kg. Hỏi bao gạo nhỏ nặng bao nhiêu    │
│ ki-lô-gam?          (số trong đề chạm được ①)    │
│                                                  │
│ Bài giải                                         │
│ ┌──────────────────────────────────────────────┐ │
│ │ 💬 Bao gạo nhỏ nặng là:              ⋮       │ │
│ │ 🔢 70 − 55 = 15 (kg)                 ⋮       │ │
│ └──────────────────────────────────────────────┘ │
│ [＋ 💬 Dòng lời]  [＋ 🔢 Phép tính]               │
│                                                  │
│ 🏁 Đáp số: [ 15 ] kg                             │
└──────────────────────────────────────────────────┘
        [← Câu trước]   [Câu sau →]
```

- ⋮ mở thanh nhỏ của dòng: ↑ ↓ 🗑. Xoá thì hỏi lại trước.
- ① Khi đang viết một phép tính, bàn phím có hàng **"Số trong đề"**: bé chạm một số thì số đó được chèn vào phép tính, không phải gõ lại. (Đặt trên bàn phím thay vì chạm vào chính đề, vì bàn phím che mất phần đề.)

### 3.2 Câu có nhiều phần a), b)

Các phần xếp **liền nhau từ trên xuống**, không đặt trong các thẻ (tab). Bé và Ba Mẹ thấy cả bài một lượt, giống bài trong vở.

```
│ Bài giải                                         │
│ a) ─────────────────────────────────────────────│
│ 💬 Bố hơn con số tuổi là:                        │
│ 🔢 32 − 8 = 24 (tuổi)                            │
│ [＋ 💬 Dòng lời]  [＋ 🔢 Phép tính]               │
│ b) ─────────────────────────────────────────────│
│ 💬 Sau 3 năm nữa bố vẫn hơn con 24 tuổi vì mỗi   │
│    năm ai cũng thêm 1 tuổi.                      │
│ [＋ 💬 Dòng lời]  [＋ 🔢 Phép tính]               │
│                                                  │
│ 🏁 Đáp số:  a) [ 24 ] tuổi    b) [ 24 ] tuổi     │
```

- Máy lấy số phần và tên phần từ đáp án mẫu. Câu chỉ có một phần thì không hiện tiêu đề phần.
- Ô đáp số gom về cuối bài, như cách trình bày trên lớp ("Đáp số: a) 24 tuổi; b) 24 tuổi").

### 3.3 Viết dòng lời

1. Bấm "＋ 💬 Dòng lời". Hiện ra danh sách các câu, các vế của đề, và nút **✏️ Tự viết**.
2. Nếu chọn một câu trong đề, câu đó được chép xuống thành từng chữ, rồi làm như bản 1:
   - chạm vào chữ để gạch, chạm lại để bỏ gạch;
   - chạm vào khe giữa hai chữ để thêm chữ hay dùng: số, là:, có, tất cả, còn lại, vẫn, vì, hơn, kém; hoặc chọn "✏️ Chữ khác".
3. **✏️ Tự viết** mở ô gõ một dòng. Lớp 1–2 vẫn có nút này nhưng xếp sau danh sách câu trong đề. Lớp 3 trở lên thì xếp nút này lên đầu.
4. Lời giải lưu đúng thứ tự trên màn hình. Không có chế độ "chạm là giữ".

### 3.4 Viết dòng phép tính: bàn phím của khung

- Dùng bàn phím riêng, trượt lên từ dưới màn hình. Không dùng bàn phím của iPhone, iPad, nên không bị nhảy trang và không bật tự sửa chữ.
- Bàn phím có các phím theo lớp. Lớp của câu lấy theo đề (lớp 2, lớp 3…):

| Lớp | Phím |
|---|---|
| 2–3 | `0–9` `+` `−` `×` `:` `=` `(` `)` `⌫` |
| 4 | thêm phân số `▭/▭` |
| 5 | thêm dấu phẩy thập phân `,` |
| 6 trở lên | thêm `x`, luỹ thừa, số âm (đợt 3) |

- Trên bàn phím có dòng xem trước biểu thức và nút **Xong**.
- Đơn vị cuối dòng ("(kg)") máy ghi sẵn, lấy theo phần đang làm, giống bản 1. Xem câu hỏi 1 ở mục 9.

## 4. Cách chấm

### 4.1 Dòng phép tính

1. **Đúng chính nó:** máy tính lại từng đoạn giữa các dấu "=". Mọi đoạn phải bằng nhau. Biểu thức phải viết đúng (ngoặc đủ cặp, không có hai dấu liền nhau).
   - Nhân, chia làm trước cộng, trừ.
   - Máy tính bằng phân số chính xác, nên không sai do làm tròn.
   - Lớp 2–3: phép chia phải chia hết. Câu chia có dư viết riêng, xem 4.4.
2. **Đi đúng hướng:** một dòng chỉ được tính điểm khi kết quả cuối của dòng bằng kết quả của một phép tính trong bài mẫu, và mỗi phép tính mẫu chỉ được khớp một lần.
   - Bé làm theo thứ tự khác hay đổi chỗ các số vẫn đúng, vì máy so kết quả chứ không so cách viết.
   - Viết gộp `(5 + 3) × 4 = 32` khớp với cả hai bước mẫu `5 + 3 = 8` và `8 × 4 = 32`, vì đoạn trong ngoặc ra 8.
   - Một phép tính đúng nhưng không dẫn tới đâu (`2 + 2 = 4` trong bài không có số 4) thì có dấu ✔ "đúng" nhưng không được điểm.
3. **Không cho đoán mò:** kết quả phải tính được từ các số đã có, gồm số trong đề, kết quả các dòng trước, và số mẫu cho phép (ví dụ 1 trong "thêm 1 tuổi"). Viết thẳng `= 24` mà không có phép tính thì không được điểm dòng đó.

### 4.2 Đáp số

- Máy chấm từng phần: phải đúng số. Đơn vị máy ghi sẵn nên không cần chấm.
- Số viết kiểu khác nhưng cùng giá trị vẫn đúng: `15` = `15,0`, `1/2` = `2/4` (từ lớp 4).

### 4.3 Dòng lời

Do Ba Mẹ hoặc cô chấm. Luật đã chốt ngày 16/12 nay áp dụng **cho từng phần**:

- Phần có đáp số **sai hoặc bỏ trống**: máy chấm luôn. Các dòng lời của phần đó được 0 điểm. Các phép tính đúng vẫn giữ điểm.
- Phần có đáp số **đúng**: dòng lời chờ người lớn chấm ✅ / ❌.
- Không còn phần nào chờ chấm thì bài coi như đã chấm xong.
- Máy gợi ý cho người chấm: hiện **lời giải mẫu** bên cạnh. Dòng lời có chữ chỉ đại lượng của câu hỏi (như "số tuổi", "kg") được đánh dấu "có nhắc đến …".
- Sau này có thể nhờ AI chấm thử dòng lời, người lớn duyệt lại. Phần này không thuộc bản 2.

### 4.4 Câu chia có dư (lớp 3)

- Viết `17 : 5 = 3 (dư 2)`. Bàn phím có thêm phím `dư` khi câu đó cần.
- Máy chấm cả thương lẫn số dư.
- Đáp số có hai ô nếu đề hỏi cả hai, ví dụ "3 túi, thừa 2 cái".

### 4.5 Thang điểm

- Điểm lấy từ đáp án mẫu. Mỗi dòng mẫu có điểm riêng, đáp số mỗi phần có điểm riêng, đúng như cô hay ghi "Lời giải 0,25đ; phép tính 0,5đ; đáp số 0,25đ".
- Khi đáp án mẫu không ghi điểm, máy chia như sau:
  1. Chia đều điểm của câu cho các phần.
  2. Trong mỗi phần:
     - Phần có phép tính: lời giải 25 %, phép tính 50 %, đáp số 25 %. Có nhiều phép tính thì chia đều phần của phép tính, phần lời giải cũng chia đều theo số dòng lời mẫu.
     - Phần lập luận (không có phép tính): lời giải 50 %, đáp số 50 %.
- Số dòng lời được ✅ trong một phần tính tối đa bằng số dòng lời mẫu của phần đó. Bé viết thêm dòng thì không được thêm điểm.
- Lời giải chưa chấm thì tạm tính phần máy đã chấm, như hiện nay.

## 5. Trang chấm và trang xem lại

```
│ Câu 10 · 1 điểm · chờ chấm phần b             │
│ a) 💬 Bố hơn con số tuổi là:   (đáp số sai → 0) │
│    🔢 32 − 8 = 24 (tuổi)  ✔ 0,25               │
│ b) 💬 Sau 3 năm nữa bố vẫn hơn con 24 tuổi …   │
│       [✅] [❌]   mẫu: "… vẫn hơn con 24 tuổi vì …" │
│ 🏁 Đáp số: a) 25 tuổi ✘   b) 24 tuổi ✔ 0,25      │
│                                   0,5 / 1 điểm │
```

- Trang chấm sau khi nộp, Góc Ba Mẹ, trang cô chấm bài của lớp và trang "Xem lại" đều dùng **cùng một khối hiển thị** (`workHtml`).
- Nút ✅ / ❌ chỉ hiện ở những dòng lời đang chờ chấm.

## 6. Đáp án mẫu có cấu trúc

Mỗi câu `type: 'solve'` có thêm `key`. Đợt 1: máy sinh đề vẫn viết đáp án bằng chữ như cũ (để bài cũ dựng lại đúng đề từ seed), `keyFromText` đọc chữ đó thành `key` một lần lúc sinh đề:

```js
key: {
  parts: [
    { id: 'a', ask: 'Bố hơn con bao nhiêu tuổi?', unit: 'tuổi', ans: '24', ansPts: 0.125,
      lines: [ { say: 'Bố hơn con số tuổi là:', pts: 0.125 },
               { calc: '32 − 8 = 24', pts: 0.25 } ] },
    { id: 'b', ask: 'Sau 3 năm nữa, bố hơn con bao nhiêu tuổi?', unit: 'tuổi', ans: '24', ansPts: 0.25,
      lines: [ { say: 'Sau 3 năm nữa bố vẫn hơn con 24 tuổi vì mỗi năm ai cũng thêm 1 tuổi.', pts: 0.25 } ] }
  ],
  given: ['1']        // số được dùng thêm ngoài số trong đề (xem 4.1 mục 3)
}
```

- Số ghi dạng chữ (`'24'`, `'3/4'`, `'2,5'`) để sau này dùng được cho phân số và số thập phân.
- Dòng đáp án chữ (`answer`) trong mục "Dành cho Ba Mẹ" được **dựng từ `key`**, không viết tay hai lần.
- **Máy sinh đề:** các mẫu đề trong `exam-gen.js` (WP1, WP2, WP3) trả về `key` luôn. `solOf` chỉ còn dùng để đổi đề cũ.
- **Đề nhập (đợt 2):** ô "Bài giải mẫu" có cùng 3 loại dòng. Có thêm bộ đọc chữ quen thuộc của cô, ví dụ "a) … là: 32 − 8 = 24 (tuổi). … Đáp số: …", để dựng sẵn `key`. Cô xem lại và sửa trước khi lưu. Excel dùng một ô theo cùng kiểu chữ đó.

## 7. Dữ liệu bài làm và bài cũ

**Bài làm bản 2:**

```js
{ v: 2,
  ln: [ { p: 'a', k: 'say', w: ['~Hỏi', 'Bố', 'hơn', 'con', '+số', 'tuổi', '+là:', '~bao', '~nhiêu', '~tuổi', '~?'] },
        { p: 'a', k: 'say', t: 'chữ bé tự gõ' },          // tự viết
        { p: 'a', k: 'calc', x: '32−8=24' } ],
  f: { a: '24', b: '24' } }
```

**Điểm lời giải:** `marks[k]` là một chuỗi, mỗi ký tự ứng với một dòng lời của bé, theo thứ tự trong bài: `'1'` đúng, `'0'` sai, `'-'` máy cho 0 vì đáp số phần đó sai. `'skip'` nghĩa là đang chờ chấm.

**Bài và đề cũ (bản 1) vẫn mở xem và chấm được:**
- Đề cũ có `sol` mà chưa có `key`: lúc mở, máy đổi `sol` thành `key` một phần.
- Bài làm cũ `{ st, f }`: mỗi bước đổi thành một dòng lời và một dòng phép tính `a op b = r`. Ví dụ một bước có dấu bỏ trống thành `a ? b = r`, máy chấm là sai.
- Dấu chấm cũ (mỗi ký tự một bước) đổi thành một ký tự cho mỗi dòng lời, nên điểm của các bài đã chấm giữ nguyên.
- Máy chủ lưu bài làm nguyên văn, nên không cần sửa. Chỉ kiểm tra giới hạn kích thước bài làm, vì bài nhiều dòng sẽ dài hơn.

## 8. Mã và các đợt

| Đợt | Làm gì | Tệp |
|---|---|---|
| **1** | Khung dòng (3 loại), các phần a) b), bàn phím lớp 2–3, chạm số trong đề, bộ tính biểu thức (phân số chính xác, nhiều dấu "=", ngoặc, chia có dư), chấm theo 4.1–4.5, `key` cho mọi mẫu đề lớp 2–3 (không còn câu toán có lời văn làm giấy), đổi bài và đề cũ, trang chấm, Góc Ba Mẹ, trang cô chấm, trang xem lại | `js/school/solve.js` (khung), `js/school/expr.js` (mới: đọc và tính biểu thức, đọc đáp án mẫu `keyFromText`, chấm `gradeSolve`), `exam-gen.js`, `exam.js`, `css/style.css`, `server/classes.mjs` (chuỗi chấm có '-'), kiểm tra `tools/kiem-tra-bai-giai.mjs` |
| **2** | Dòng lời gõ tự do từ lớp 3 xếp lên đầu; đề nhập (doc-scan, Excel, web) soạn được "Bài giải mẫu" có cấu trúc | `scan-import.js`, `admin-import.js`, phần nhập Excel, `server/library.mjs` (kiểm tra `key`) |
| **3** (khi có lớp 4 trở lên) | Phân số, số thập phân, tìm x, luỹ thừa trên bàn phím và trong bộ tính | `expr.js`, bàn phím |

Kiểm tra cho đợt 1:
- Bộ thử tự động cho `expr.js`: nhiều dấu "=", ngoặc, ưu tiên phép tính, chia có dư, biểu thức viết sai.
- Bộ thử khớp dòng: đổi thứ tự dòng, viết gộp, dòng thừa, đoán thẳng kết quả.
- Đổi bài cũ sang bản 2 cho điểm giữ nguyên.
- Thử trên dev.sakejino.com bằng iPhone và iPad, gồm cả iPad cũ: không dùng cú pháp JS mới.

## 9. Câu hỏi đã chốt (2026-12-17: theo đề xuất)

1. **Đơn vị trong dòng phép tính:** máy ghi sẵn như bản 1 (mình đề xuất, ít thao tác cho bé), hay bé tự chọn từ lớp 3?
2. **Phép tính viết gộp** `(5 + 3) × 4 = 32` cho lớp 2: cho phép và được đủ điểm hai bước (mình đề xuất), hay bắt viết tách từng bước như trên lớp?
3. **Câu chia có dư lớp 3:** làm trong khung ngay ở đợt 1 (mình đề xuất), hay để đợt sau?

---

## Bản 1 (2026-12-15, đang chạy)

- Mỗi bước gồm: chọn câu trong đề, gạch chữ, thêm chữ để thành lời giải, rồi viết phép tính `[số] [dấu] [số] = [kết quả]`. Dấu bắt đầu bằng `?` (từ 9ff90ef).
- Bước mẫu đọc từ chữ đáp án (`solOf`). Câu có a) b), câu có "vì", câu chia có dư thì làm giấy.
- Điểm, một bước: lời giải 25 %, phép tính 50 %, đáp số 25 %. Nhiều bước: mỗi bước chia đều, nửa cho lời giải, nửa cho phép tính.
- Đáp số sai hoặc bỏ trống: máy chấm luôn, lời giải 0 điểm (16/12).
- Câu: `sol: { steps: [{ a, op, b, r, u }], r, u }`.
- Bài làm: `{ st: [{ w, a, op, b, r }], f }`.
