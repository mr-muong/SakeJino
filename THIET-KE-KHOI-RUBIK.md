# Thiết kế: Khối Rubik (Cửa Năng khiếu)

Trạng thái: bố cục đã duyệt 2026-12-23. **Đợt 1, 2 và 3 đã làm** (chơi tự do, cấp 1–6, Giúp con với, định vị khối, Đua thời gian, bộ thẻ).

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
| 6 | 3×3 | Đưa cả đôi góc + cạnh vào nhà, dấu cộng một lần, đua thời gian | xong |
| 7 | 4×4 | Gom tâm, ghép cạnh, giải như 3×3 | sau |
| 8 | 5×5–7×7 | Cùng cách, nhiều lớp hơn | sau |

"Giúp con với" (`#/khoi/giup`, `cube-help.js`, bộ giải `cube-solve.js`): tô màu 6 mặt khối thật, máy chỉ từng lần xoay theo đúng cách trong bài.

**Định vị khối** (mọi trang có khối):
- Biển "▲ Trước" nằm trên sàn, phía mặt trước, nhìn từ đâu cũng thấy bé đang ở hướng nào.
- 📌 Giữ hướng (bật sẵn, nhớ theo máy): kéo bên ngoài chỉ để ngó, thả tay thì khối về chỗ cũ; lớp giữa của khối lẻ không xoay nên ô tâm đứng yên. Trong bài học lớp giữa luôn đứng yên. Màn chạm (tìm ô tâm, cạnh, góc) không có 📌 vì bé cần nhìn mặt sau.
- 🧭 Về chỗ cũ: về góc nhìn ban đầu; ở chơi tự do và đua thì quay cả khối cho vàng lên trên, xanh lá ra trước (khối chẵn không có ô tâm: chỉ về góc nhìn).
- Ngón tay chạm khe giữa hai ô hay sát mép khối vẫn là xoay lớp, không làm quay cả khối.

**Đua thời gian** (`#/khoi/dua`, `cube-race.js`): khối trên máy (xáo, xoay lần đầu thì đồng hồ chạy) hoặc khối thật (bấm Bắt đầu / Xong). Kỷ lục theo cỡ khối ở `state.cubeTimes`, gộp giữa các máy. Màn 6-7: dưới 5 phút 2 sao, dưới 3 phút 3 sao.

**Bộ thẻ "Bậc thầy khối xoay"** (16 thẻ): xong mỗi cấp, đủ 3 sao mỗi cấp, giải khối trên máy trong Đua thời gian (mỗi cỡ một thẻ; 3×3 dưới 5 phút, dưới 3 phút). Khối thật không cho thẻ vì máy không kiểm tra được.
