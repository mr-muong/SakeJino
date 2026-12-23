# Thiết kế: Khối Rubik (Cửa Năng khiếu)

Trạng thái: bố cục đã duyệt 2026-12-23. **Đợt 1 và 2 đã làm** (chơi tự do, cấp 1–5, Giúp con với).

- Đường dẫn: `#/khoi` (bảng cấp độ), `#/khoi/tu-do` (chơi tự do 2×2 đến 7×7), `#/khoi/<cấp>-<màn>`. Sao: `rb-<cấp>-<màn>`.
- Code: `js/talent/cube.js` (khối N×N×N, không vẽ), `cube-view.js` (vẽ canvas 2D, xoay bằng ngón tay), `cube-levels.js` (bài học),
  `cube-play.js` (trang). Kiểm tra: `node tools/kiem-tra-khoi.mjs`.
- Bé cầm khối: vàng ở trên, xanh lá phía trước.

| Cấp | Khối | Nội dung | |
|---|---|---|---|
| 1 | 3×3 | Tâm, cạnh, góc, xoay từng mặt | xong |
| 2 | 3×3 | Bông hoa, dấu cộng trắng | xong |
| 3 | 3×3 | Mặt trắng, câu thần chú 4 nhịp | xong |
| 4 | 3×3 | Tầng giữa | xong |
| 5 | 3×3 | Tầng cuối, xong cả khối | xong |
| 6 | 3×3 | Giải nhanh, đua thời gian | đợt 3 |
| 7 | 4×4 | Gom tâm, ghép cạnh, giải như 3×3 | sau |
| 8 | 5×5–7×7 | Cùng cách, nhiều lớp hơn | sau |

"Giúp con với" (`#/khoi/giup`, `cube-help.js`, bộ giải `cube-solve.js`): tô màu 6 mặt khối thật, máy chỉ từng lần xoay theo đúng cách trong bài. Đợt 3 còn có bộ thẻ sưu tập.
