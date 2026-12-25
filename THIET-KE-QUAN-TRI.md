# Thiết kế: khu Quản trị (dựng lại, 2026-12-15)

Lý do: trang Quản trị lộn xộn, và hay rơi vào phần chơi của bé. Ví dụ bấm vào thư viện đề lại ra màn "Ai đang chơi?".
Nguyên nhân là tài khoản admin vẫn là một gia đình (có bé thử), và khu Quản trị chỉ được gắn thêm lên đó.

## Quyết định
- **Tài khoản admin không có bé** (người dùng chọn phương án B).
  - Máy chủ không cho admin tạo bé.
  - Khi máy chủ khởi động, các bé cũ của admin bị xóa (cả ảnh bài làm và liên kết lớp).
  - Muốn thử phần chơi thì dùng **Xem như bé** (với bé của gia đình bất kỳ), hoặc một tài khoản gia đình riêng.
- **Khu Quản trị không bao giờ rơi vào phần chơi.**
  - Khi admin đã đăng nhập (và không đang "xem như bé"), mọi địa chỉ khác `#/quan-tri…` đều về `#/quan-tri`.
  - Chỉ có một ngoại lệ: trang xem đề `#/thi/<id>/xem`.
- **Không hỏi lại mật khẩu** trong khu Quản trị, kể cả "Xem như bé" (2026-12-15): tài khoản admin không có bé nào dùng chung máy, nên đăng nhập một lần là đủ.
- Thư viện của admin không có nút "Giao bài": admin không có bé để giao.

## Menu
| Mục | Địa chỉ | Nội dung |
|---|---|---|
| Tổng quan | `#/quan-tri` | Số liệu nhanh, việc chờ duyệt, ai đang online |
| Chờ duyệt | `#/quan-tri/duyet` | Mọi thứ cần admin duyệt, gom một chỗ: đề xin chia sẻ, khung giáo trình / khung sổ điểm đề xuất |
| Người dùng | `#/quan-tri/nguoi-dung[/<tab>]` | Tab: Gia đình · Giáo viên · Học sinh · Mã mời. Dạng bảng, có ô tìm. Bấm một dòng mở trang chi tiết `#/quan-tri/tk/<id>` |
| Thư viện chung | `#/quan-tri/thu-vien[/<tab>]` | Tab: Đề · Khung giáo trình · Khung sổ điểm. Đề có bộ lọc (lớp, môn, học kì, trạng thái) và ô tìm. Nhập đề `#/quan-tri/nhap`, sửa đề `#/quan-tri/de/<id>` |
| Hệ thống | `#/quan-tri/he-thong[/<tab>]` | Tab: Máy chủ · Giọng đọc · Dữ liệu và sao lưu · Mặc định (xem dưới) |

Tab ở trang Tài khoản:
- Gia đình: `gia-dinh` (mặc định).
- Giáo viên: `giao-vien`.
- Học sinh: `hoc-sinh`. Là tài khoản riêng của học sinh, kèm tên giáo viên.
- Mã mời: `ma-moi`.

Tab ở trang Thư viện chung:
- Đề: `de` (mặc định).
- Khung giáo trình: `khung-mon`. Gồm khung có sẵn của máy chủ và khung đã duyệt. Có nút ẩn / hiện, đổi tên, xóa. Có thêm mục "Của giáo viên" để đưa thẳng thành khung chung.
- Khung sổ điểm: `khung-so`. Cùng cách như khung giáo trình.

Trang chi tiết tài khoản:
- Thông tin: loại, ngày tạo, lần vào cuối, số máy đang online, ảnh bài làm.
- Danh sách bé hoặc học sinh, mỗi em có nút "Xem như bé".
- Giới hạn: số bé / học sinh, trang quét mỗi ngày.
- Các nút: Khóa, Đặt lại mật khẩu, Tạo dữ liệu mẫu (chỉ tài khoản giáo viên).

Địa chỉ cũ vẫn dùng được:
- `noi-dung` → `thu-vien`
- `khung` → `thu-vien/khung-mon`
- `cai-dat` → `he-thong`

Bố cục giống khu giáo viên: thanh điều hướng bên trái trên máy tính, ở dưới trên điện thoại; tab ở đầu trang.

## Chuẩn chung của các khu người lớn (cô, Ba Mẹ, quản trị), 2026-12-15
- **Menu**: mục cuối luôn là **Tài khoản** = tài khoản của chính mình. Quản lý người khác là mục riêng (ở quản trị: **Người dùng**).
- **Trang Tài khoản**: nhóm "Tài khoản" gồm tên đăng nhập, đổi mật khẩu, rồi dòng **Đăng xuất** có chữ ở cuối nhóm. Đăng xuất chỉ ở đây.
- **Đầu trang**: một kiểu chung (`head()` trong js/parents.js): nút quay lại (chỉ ở trang con), tiêu đề, dòng phụ; bên phải chỉ một nút việc chính có chữ. Không đặt nút chỉ có biểu tượng.
- Tổng quan tự làm mới mỗi 20 giây; các trang khác lấy dữ liệu mới mỗi khi mở, nên không có nút Tải lại.
- **Bộ lọc danh sách**: hàng lọc ở trên (Tìm rộng nhất, rồi các ô chọn, cuối cùng Gom theo và Xếp theo); khi đang lọc ghi "Đang hiện n / m" kèm nút Bỏ lọc; nhóm có dòng tiêu đề ghi số lượng.

## Xem và duyệt khung mẫu (`#/quan-tri/mau/<kind>~<id>[~own|~ask]`, `js/admin-tpl.js`)
- Mở từ Chờ duyệt (nút "Xem để duyệt") và từ các tab khung của Thư viện (tên khung hoặc nút "Xem"), kể cả khung riêng của cô.
- Hiện **toàn bộ nội dung**:
  - Khung giáo trình: mọi chủ đề, bài, hoạt động, kèm câu hỏi và đáp án đúng (✓). Mỗi bài có nút **Chơi thử** (`#/quan-tri/choi/…`), chơi như bé, không lưu gì.
  - Khung sổ điểm: cây nhóm / cột, trọng số, điểm tối đa, thang điểm.
- **Kiểm tra trước khi duyệt**:
  - Khung giáo trình: chủ đề chưa có bài, bài chưa có hoạt động, hoạt động chưa đủ nội dung.
  - Khung sổ điểm: trọng số không cộng đủ 100%, nhóm rỗng, điểm tối đa sai.
- Đề xuất thay một khung đang dùng: có link tới khung đó để so sánh.
- Duyệt: ghi chú cho cô là không bắt buộc. **Không nhận**: phải ghi lý do. Cô thấy câu trả lời trong "Đề xuất của tôi".
  - API: `GET /api/shared/admin/<kind>/<id>[?src=own]`; cột `shared_tpls.reply`.
- Đề xin chia sẻ: có nút Xem. Không nhận thì phải ghi lý do; người nhập đề thấy lý do đó (cột `library.share_note`, xóa khi xin lại).

## Hệ thống (`server/system.mjs`)
- **Máy chủ**:
  - Thông tin: phiên bản đang chạy (sw.js VERSION), giờ khởi động, Node.
  - Tình trạng: giọng đọc, đọc đề (doc-scan, có đo thời gian trả lời), ổ đĩa.
  - Nhật ký cập nhật: `logs/cap-nhat.log`.
- **Giọng đọc**:
  - Tình trạng: giọng trực tuyến hay Piper, đang nghỉ sau lỗi, lỗi gần nhất, số câu đã đọc sẵn, số câu đang chờ.
  - **Dùng lại giọng trực tuyến ngay**.
  - **Nghe thử** tiếng Việt / tiếng Anh: báo giọng nào đọc và mất bao lâu.
  - **Tạo sẵn giọng cho mọi bài** (`tools/tao-giong.mjs`): bắt đầu / dừng, nhật ký, câu lỗi. Trạm LAN thấy và dừng được việc này, và ngược lại.
- **Dữ liệu và sao lưu**:
  - Thông tin: dung lượng dữ liệu, ảnh bài làm, ổ đĩa, danh sách bản sao lưu.
  - **Sao lưu ngay** (`dkp-tay-…db`, giữ 5 bản; bản hằng ngày vẫn giữ 14).
- **Dung lượng** (`GET /api/admin/system/disk[?fresh=1]`, đo xong giữ 10 phút; nút "Đo lại"):
  - Thanh ổ đĩa: SakeJino / phần khác / còn trống.
  - Các nhóm, mỗi nhóm ghi tổng:
    - Dữ liệu người dùng: cơ sở dữ liệu, ảnh bài làm, ảnh đề thư viện, đề đang đọc dở, tệp khác.
    - Giọng đọc: câu đã đọc sẵn (tách .mp3 giọng tự nhiên / .wav Piper), chương trình Piper.
    - Sao lưu: bản hằng ngày / tạo tay.
    - Mã nguồn và trang: repo, site, server (chỉ thư mục có thật).
    - Nhật ký.
  - Mỗi dòng: tên dễ hiểu, thư mục, số tệp, thanh tỉ lệ, dung lượng.
  - Cuối trang: 10 tài khoản có nhiều ảnh bài làm nhất (bấm mở tài khoản).
  - Bản đầu chỉ để xem, chưa có nút xóa.
- **Mặc định**: như trước.
- API: `GET /api/admin/system`, `POST /api/admin/system/voice {action: retry|start|stop}`, `POST /api/admin/system/backup`.
- Không làm qua web, vì việc này cần ở trong mạng nhà: khởi động lại máy chủ, cập nhật ngay. Hai việc đó vẫn làm qua trạm LAN.

## Không làm trong đợt này
- Khung đề (test frames) chưa có khung chung. Mỗi tài khoản vẫn giữ khung đề riêng.

## Xóa tài khoản gia đình (2026-12-25)
- Trang một tài khoản (`#/quan-tri/tk/<id>`) có nhóm đỏ "Xóa tài khoản", cho gia đình và học sinh; tài khoản giáo viên chưa xóa được ở đây.
- Phải gõ lại tên đăng nhập; máy chủ kiểm tra lần nữa (`DELETE /api/admin/families/<id>` với `{ confirm }`).
- Mất hẳn: hồ sơ bé, tiến độ, ảnh, bản thu, bài giao, điểm trong sổ của cô, đề riêng. Đề đã duyệt dùng chung thì ở lại, không còn tên người gửi.
- Số của tài khoản và bé đã xóa không dùng lại (trigger `*_gone`, `newId` trong server/db.mjs).
