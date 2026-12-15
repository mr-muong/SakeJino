# Khung mẫu chung (khung sổ điểm và khung môn học)

Quyết định của người dùng, 2026-12-15.

## Ba tầng
1. **Khung chung**: mọi cô giáo đều thấy.
   - Gồm khung có sẵn trong mã: khung sổ điểm ở `js/grade-calc.js` (FRAMES), khung môn học ở `server/mau/*.json`.
   - Gồm cả các khung quản trị đã duyệt, lưu trong bảng `shared_tpls`.
2. **Khung của cô**:
   - khung sổ điểm: bảng `grade_frames`;
   - khung môn học: các môn trong kho môn của cô (bảng `courses`).
3. **Bản của lớp**:
   - mỗi sổ điểm (`gradebooks`) giữ bản chép khung riêng;
   - mỗi lớp dùng môn từ kho của cô (`room_courses`); muốn sửa riêng cho một lớp thì bấm "Nhân bản".

Sửa một tầng không làm đổi tầng dưới đã chép ra.

## Luồng
- Cô bấm "Gửi đề xuất làm khung chung":
  - ở trang Khung điểm mẫu của tôi, hoặc
  - trong trang soạn một môn.
- Đề xuất là một bản chụp, có thể là khung mới hoặc **thay cho** một khung chung. Đề kiểm tra gắn vào chủ đề không được gửi kèm.
- Mỗi cô có tối đa 10 đề xuất chờ duyệt cùng lúc.
- Quản trị duyệt ở `#/quan-tri/khung`:
  - **Duyệt**: tạo khung chung mới, hoặc ghi nội dung đề xuất vào khung được thay, kể cả khung có sẵn.
  - **Từ chối**.
  - **Ẩn / Hiện lại**: khung có sẵn chỉ ẩn được, không xoá.
  - **Đổi tên**, **Xoá**.
  - **Đặt làm khung chung**: lấy thẳng một khung hoặc môn của cô nào đó; khung chung ghi tên cô.
- Cô xem kết quả ở mục "Đề xuất của tôi": đang chờ / đã thành khung chung / đã cập nhật vào khung chung / chưa được nhận.

## Máy chủ
- Mã: `server/shared.mjs`.
- Bảng `shared_tpls`, khoá chính là cặp (kind, id), với kind `frame` hoặc `course`.
- Một dòng có cùng id với khung có sẵn sẽ thay hoặc ẩn khung có sẵn đó.
- API:
  - `GET /api/shared?kind=`
  - `GET /api/shared/mine`
  - `POST /api/shared/propose`
  - `GET /api/shared/admin`
  - `POST /api/shared/admin/:kind/:id {action}`
