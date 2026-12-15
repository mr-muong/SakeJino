# Bài thi trộn đề và tạo môn theo khung (2026-12-15)

## Kho của cô: 4 tab (`#/co/kho/...`)
| Tab | Địa chỉ | Nội dung |
|---|---|---|
| Môn học | `mon` | Môn của cô; form "Môn mới": chọn **khung giáo trình** (môn trống / khung chung / sao từ môn của tôi) + **tên môn** → Tạo |
| Bài thi | `thi` | "🔀 Tạo bài thi trộn đề" + thư viện đề + bài đã giao |
| Khung giáo trình | `khung-mon` | Khung chung (nút "Dùng khung này": sang tab Môn học, khung được chọn sẵn, chưa tạo gì), đề xuất của cô, gửi môn làm khung chung |
| Khung sổ điểm | `khung-so` | Như trước |

Địa chỉ cũ `kho/de`, `kho/khung` tự chuyển sang `kho/thi`, `kho/khung-so`.
Phía máy chủ: `POST /api/courses/mine` nhận thêm `name` cùng `template` hoặc `copy`.

## Bài thi trộn
- **Cùng khung** = cùng lớp, cùng môn, cùng số câu, và mỗi vị trí cùng loại câu (trắc nghiệm / điền / tự luận) và cùng điểm.
  Đề có bài đọc thì là khung riêng (không trộn với đề khác).
  Hàm `frameKey`, `frameText` nằm trong `js/school/mix.js`.
- Cô chọn khung, tick các đề, đặt tên, chọn có đảo đáp án hay không → Tạo.
- Bài thi được lưu thành **một đề thư viện**:
  - `questions` = câu của đề đầu tiên;
  - `mix.pool[k]` = các câu ở vị trí k của những đề còn lại;
  - `mix.options` = đảo đáp án;
  - `mix.from` = id các đề gốc.
  - Máy chủ (`server/library.mjs`) kiểm tra từng câu thay thế: cùng loại và cùng điểm, sai thì báo lỗi `mix_frame`.
  - Ảnh của đề gốc được chép sang thư mục ảnh của bài thi.
- **Mỗi lần làm bài:** chọn một số gieo (seed). Mỗi câu lấy ngẫu nhiên một trong các câu cùng vị trí; nếu bật đảo đáp án thì đáp án trắc nghiệm đổi chỗ.
  Lần làm bài lưu lại seed, nên khi xem lại hay chấm bài vẫn ra đúng đề em đã làm (`mixTest(src, seed)`).
- Vì là đề thư viện bình thường, bài thi trộn giao bài, nối sổ điểm và chia sẻ như mọi đề khác. Bài thi trộn không có nút Sửa: muốn đổi thì tạo bài mới.
