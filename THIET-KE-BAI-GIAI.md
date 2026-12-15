# Thiết kế: khung "Bài giải" cho toán có lời văn (chốt với người dùng 2026-12-15)

## Phạm vi
- Chỉ môn Toán: câu "Toán có lời văn" do máy sinh (lớp 2, lớp 3: thi giữa kì, cuối kì, kiểm tra chủ đề).
- Tiếng Việt (viết câu, đoạn văn, nghe – viết) vẫn làm ra giấy rồi chụp ảnh: bé cần rèn chữ viết.
- Bảng vẽ ô li đã bỏ khỏi trang thi.
- Câu có phần a) b), bài chia có dư, câu toán tự luận của đề nhập từ giấy: vẫn làm giấy (máy không có sẵn các bước).

## Cách bé làm (như trên lớp: gạch đề thành lời giải)
1. Bấm "＋ Thêm bước giải", chọn một câu của đề (đề tách thành từng câu / vế).
   Máy không gợi ý câu nào: bài 2 bước bé tự chọn câu có điều chưa biết cho bước 1.
2. Câu được chép xuống thành từng chữ: chạm vào chữ để gạch (chạm lại để bỏ gạch).
   Chèn chữ: chạm vào khe giữa hai chữ rồi chọn chữ hay dùng (số, là:, có, tất cả, còn lại) hoặc "✏️ Chữ khác".
   Chạm vào chữ đã thêm thì bỏ chữ đó.
3. Phép tính: [số] [dấu + − × : đổi bằng nút] [số] = [kết quả] (đơn vị máy ghi sẵn).
4. Bé tự quyết định số bước: thêm, xoá (🗑️), đưa lên (↑). Cuối bài: Đáp số.

## Chấm điểm
- Máy chấm phép tính và đáp số. Các bước đúng đọc từ đáp án của mẫu đề (`solOf` trong js/school/exam-gen.js);
  (a + b) × 2 tính là 2 bước. Bước của bé khớp một bước đúng (mỗi bước đúng dùng một lần; a + b, a × b đổi chỗ vẫn đúng).
- Ba Mẹ chấm lời giải của từng bước (✅ / ❌) ở trang chấm ngay sau khi nộp hoặc trong Góc Ba Mẹ.
  marks[k] = chuỗi '1' / '0' theo từng bước của bé, 'skip' = đang chờ, '' = bé không làm bước nào.
- Thang điểm: 1 bước: lời giải 25 %, phép tính 50 %, đáp số 25 %.
  Nhiều bước: mỗi bước một phần bằng nhau, nửa lời giải, nửa phép tính (đáp số không tính riêng).
- Chưa chấm lời giải thì tạm tính phần máy chấm.

## Mã
- `js/school/solve.js`: khung trên trang thi, bài giải dạng vở, nút chấm lời giải, cách tính điểm.
- Câu dạng `type: 'solve'` với `sol: { steps: [{ a, op, b, r, u }], r, u }`.
- Bài làm: `{ st: [{ w: [chữ], a, op, b, r }], f }`; chữ '~x' là chữ bị gạch, '+x' là chữ bé thêm.
