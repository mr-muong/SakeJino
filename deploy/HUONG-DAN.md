# Đưa Đảo Khám Phá lên sakejino.com (mini PC Windows 10 Pro)

Sau khi làm xong một lần, mỗi lần có bản mới bạn **chỉ cần đẩy code lên GitHub**.
Khoảng 2 phút sau sakejino.com tự cập nhật, không phải làm gì trên mini PC.

```
Máy bạn ──git push──▶ GitHub ◀──mỗi 2 phút kiểm tra── Mini PC (Windows 10)
                         │                              ├─ kiểm tra màn+tài khoản
                   GitHub Actions                       ├─ đạt → thay bản đang chạy
                   (cũng kiểm tra)                      └─ lỗi → giữ bản cũ, ghi nhật ký
                                                                │
Điện thoại, iPad ──https──▶ Cloudflare ──Tunnel (không mở cổng)──┘  http://127.0.0.1:8080
```

---

## Bước 1. Đưa mã nguồn lên GitHub (làm trên máy bạn đang dùng)

1. Tạo tài khoản ở https://github.com (nếu chưa có).
2. Bấm **New repository** → đặt tên `dao-kham-pha` → chọn **Public** → **Create repository**.
   *Vì sao Public: mã không chứa mật khẩu hay dữ liệu riêng nào, và mini PC tải về không cần đăng nhập.
   Nếu muốn Private, xem mục "Kho riêng tư" ở cuối.*
3. Mở PowerShell trong thư mục `sakejino` rồi chạy (thay `TEN-BAN` bằng tên GitHub của bạn):

```powershell
git init -b main
git add -A
git commit -m "Đảo Khám Phá - bản đầu tiên"
git remote add origin https://github.com/TEN-BAN/dao-kham-pha.git
git push -u origin main
```

Lần đầu `git push` sẽ mở cửa sổ đăng nhập GitHub, bạn tự đăng nhập. Muốn bấm chuột thay vì gõ lệnh thì dùng **GitHub Desktop**.

---

## Bước 2. Tạo Cloudflare Tunnel cho sakejino.com

1. Vào https://dash.cloudflare.com → **Networking** → **Tunnels** → **Create a tunnel**
   (giao diện cũ: **Zero Trust** → **Networks** → **Tunnels**).
2. Chọn **Cloudflared** → đặt tên `mini-pc` → **Save**.
3. Ở màn chọn hệ điều hành, chọn **Windows**. Trong lệnh hiện ra có một chuỗi dài bắt đầu bằng `eyJ...`.
   Đó là **token**: chép lại, giữ kín như mật khẩu, không đưa lên GitHub.
   Lỡ đóng màn này: bấm tên tunnel → nút thêm connector / replica (hoặc **⋯** → **Configure**) để xem lại lệnh có token.
4. Thêm đường vào trang (giao diện cũ gọi là **Public hostname**, giao diện mới gọi là **Route** / **Published application**):
   bấm tên tunnel `mini-pc` → mục **Routes** → **Add route** → **Published application**:
   - Subdomain: *(để trống)* · Domain: `sakejino.com` · Service: **HTTP** · URL: `localhost:8080`
   - Thêm một route nữa cho `www` · `sakejino.com` → **HTTP** `localhost:8080` (tùy chọn)
   Tunnel hiện **Inactive** cho tới khi chạy `cai-dat.ps1 -TunnelToken ...` trên mini PC; thêm route trước vẫn được.
5. Nếu Cloudflare báo đã có bản ghi DNS cho `sakejino.com`, vào **DNS → Records**, xóa bản ghi A/CNAME cũ của `sakejino.com` rồi thử lại.

---

## Bước 3. Cài đặt trên mini PC (một lần, khoảng 5–10 phút)

1. Trên mini PC, tải file `deploy\cai-dat.ps1` từ kho GitHub của bạn (mở file trên GitHub → **Download raw file**), lưu vào `Downloads`.
2. Bấm chuột phải nút Start → **Windows PowerShell (Admin)** hoặc **Terminal (Admin)**.
3. Chạy (thay `TEN-BAN` và dán token ở Bước 2):

```powershell
cd $HOME\Downloads
Set-ExecutionPolicy -Scope Process Bypass -Force
.\cai-dat.ps1 -RepoUrl https://github.com/TEN-BAN/dao-kham-pha.git -TunnelToken "eyJ...token..." -KeepAwake
```

Script sẽ tự:

| Bước | Làm gì |
|---|---|
| 1 | Cài **Git** và **Node.js** bằng `winget` nếu máy chưa có |
| 2 | Tải mã nguồn về `C:\DaoKhamPha\repo` |
| 3 | Chạy kiểm tra 20 màn rồi đưa bản đầu tiên vào `C:\DaoKhamPha\site` |
| 4 | Tạo tác vụ **DaoKhamPha-Web**: máy chủ web tự chạy khi bật máy, tự khởi động lại nếu bị tắt |
| 5 | Tạo tác vụ **DaoKhamPha-CapNhat**: mỗi 2 phút kiểm tra GitHub |
| 6 | Mở thử `http://localhost:8080` |
| 7 | Cài **cloudflared** thành dịch vụ Windows, nối với sakejino.com |
| `-KeepAwake` | Tắt chế độ ngủ khi cắm điện, để trang không bị tắt giữa chừng |

Chưa có token thì bỏ `-TunnelToken ...` đi: trang vẫn chạy ở `http://localhost:8080` trên mini PC để bạn thử trước.
Khi có token, chạy lại đúng lệnh trên kèm `-TunnelToken`. Chạy lại bao nhiêu lần cũng an toàn.

4. Mở https://sakejino.com trên điện thoại. Xong!

---

## Bước 4. Giọng đọc của máy chủ (một lần, khoảng 5 phút)

Máy của bé không có sẵn giọng đọc tiếng Việt (thường gặp: Chrome trên máy tính Windows) sẽ nhờ mini PC đọc giúp.
Mini PC dùng **Piper** (miễn phí, chạy trong máy, không gửi chữ đi đâu). Trên mini PC, mở PowerShell bằng "Run as administrator":

```powershell
Set-ExecutionPolicy -Scope Process Bypass -Force
C:\DaoKhamPha\repo\deploy\cai-giong-doc.ps1
```

Script tự cài Python 3.13 nếu thiếu, cài gói `piper-tts` vào `C:\DaoKhamPha\tts\.venv`, tải 2 giọng
(tiếng Việt `vi_VN-vais1000-medium`, tiếng Anh `en_US-lessac-medium`, khoảng 130 MB) rồi khởi động lại máy chủ web.
Câu nào đã đọc một lần được lưu ở `C:\DaoKhamPha\data\tts-cache` (tối đa khoảng 8000 câu, tự xóa câu cũ).
Chưa cài bước này thì trang vẫn chạy như cũ, chỉ là máy không có giọng sẽ im lặng.
Trên Windows, trang còn gợi ý một lần mở bằng Microsoft Edge (Edge có sẵn giọng tiếng Việt).

### Nghe bài nói tiếng Anh (một lần, sau giọng đọc, khoảng 3 phút)

Bé nói một câu tiếng Anh, mini PC nghe bằng **Whisper** (faster-whisper, miễn phí, chạy trong máy, không gửi giọng bé
đi đâu) và tô các từ đã nghe rõ (THIET-KE-BAI-NOI.md). Cần làm bước giọng đọc ở trên trước. Mở PowerShell bằng "Run as administrator":

```powershell
Set-ExecutionPolicy -Scope Process Bypass -Force
C:\DaoKhamPha\repo\deploy\cai-nghe-noi.ps1
```

Script cài gói `faster-whisper` vào cùng `C:\DaoKhamPha\tts\.venv`, tải mô hình `base.en` (khoảng 150 MB) vào
`C:\DaoKhamPha\tts\asr`, thử nghe một câu rồi khởi động lại máy chủ web. Bản ghi của bé ở `C:\DaoKhamPha\data\audio`
(nén Opus, khoảng 2 KB/giây; giữ 60 ngày, chung giới hạn dung lượng với ảnh bài làm). Chưa cài bước này thì bé vẫn ghi âm
được, câu nói chỉ chờ Ba Mẹ / cô nghe.

### Giọng tự nhiên HoaiMy / Jenny (cần Internet)

**Giọng làm sẵn:** sau mỗi lần cập nhật, `cap-nhat.ps1` chạy nền `tools\tao-giong.mjs`. Script này tạo trước giọng
HoaiMy / Jenny cho khoảng 4.100 câu (lời giới thiệu, gợi ý, từ vựng, cảnh Bíp dạy, thẻ sưu tập, khối Rubik) và chỉ làm câu còn thiếu.
Lần đầu chạy mất khoảng 1–2 giờ, những lần sau vài giây. Nhật ký: `C:\DaoKhamPha\logs\tao-giong.log`. Chạy tay:
`node C:\DaoKhamPha\repo\tools\tao-giong.mjs --data C:\DaoKhamPha\data`. Ngoài ra, khi bé mở một bài, trang báo
trước cho máy chủ các câu của bài đó để máy chủ làm sẵn.

Câu nào bé phải nghe bằng Piper thì máy chủ ghi vào `C:\DaoKhamPha\data\tts-thieu.json`; lần chạy `tao-giong.mjs` sau sẽ làm câu đó.

**Thu qua Microsoft Edge** (khi `edge-tts` bị từ chối nhiều): Edge đọc từng câu, công cụ thu lại tiếng máy phát ra (không dùng
micro) rồi đưa thẳng vào kho giọng. Đăng nhập Windows trên mini PC, không khoá màn hình, không mở nhạc / video, rồi chạy:

```powershell
node C:\DaoKhamPha\repo\tools\thu-giong\thu-giong.mjs --data C:\DaoKhamPha\data --tat-loa
```

Khoảng 6 giây một câu, chỉ thu câu còn thiếu, dừng giữa chừng thì lần sau chạy tiếp. `--tat-loa` tắt tiếng loa trong lúc thu.

Khi có mạng, máy chủ đọc bằng giọng tự nhiên của Microsoft: **HoaiMy** (tiếng Việt) và **Jenny** (tiếng Anh).
Gọi được thì dùng giọng này, không được thì Piper đọc thay. Thiết bị mất mạng thì trang báo và đọc bằng giọng của
máy; có mạng lại thì tự quay về HoaiMy. Ba Mẹ đổi giọng / tốc độ trong Góc Ba Mẹ → Cài đặt → Âm thanh.

- Đang thử: giọng lấy qua gói Python `edge-tts`. Script cập nhật tự cài gói này một lần vào `C:\DaoKhamPha\tts\.venv`
  (xem `C:\DaoKhamPha\logs\cap-nhat.log`: "Đã cài gói edge-tts"). Đây là cách không chính thức, có thể ngừng chạy bất cứ lúc nào.
- Về lâu dài: Azure Speech (tài khoản Azure, tài nguyên Speech, gói **Free F0**). Ghi khoá vào một tệp riêng trên mini PC,
  không đưa vào repo, rồi thêm vào `C:\DaoKhamPha\data\config.json`:

```json
"voice": { "engine": "azure", "azure": { "region": "southeastasia", "keyFile": "C:\\DaoKhamPha\\azure-speech-key.txt" } }
```

  Khởi động lại máy chủ web. Không có khoá hay khoá sai thì máy chủ dùng Piper. `"engine": "piper"` tắt hẳn giọng online.
  Đổi giọng: thêm `"vi": "vi-VN-NamMinhNeural"` hoặc `"en": "en-US-AnaNeural"` vào `"voice"`.

## Bước 5. Tài khoản quản trị (Dev), một lần

Tài khoản quản trị chỉ tạo được ngay trên mini PC, không tạo qua trang web. Mở PowerShell trên mini PC:

```powershell
node C:\DaoKhamPha\server\quan-tri.mjs tao <tên-quản-trị>
```

Gõ mật khẩu hai lần (mỗi ký tự hiện một dấu *; ít nhất 8 ký tự). Sau đó vào sakejino.com, đăng nhập bằng tên đó như Ba Mẹ:
trang mở thẳng trang **Quản trị** (ai đang online, các gia đình, số bé tối đa, khóa tài khoản, đặt lại mật khẩu Ba Mẹ,
mã mời, thư viện đề, tình trạng máy chủ). Trang hỏi lại mật khẩu sau 15 phút không dùng.

Các lệnh khác trên mini PC:
- `node C:\DaoKhamPha\server\quan-tri.mjs mat-khau <tên>`: đặt mật khẩu mới cho một tài khoản (quản trị hoặc gia đình).
- `node C:\DaoKhamPha\server\quan-tri.mjs mo-khoa <tên>`: mở khóa một gia đình.

Mã mời chung cũ (trong `C:\DaoKhamPha\data\config.json`) vẫn dùng được cho tới khi bạn tắt nó ở trang Quản trị → Mã mời;
sau đó gia đình mới chỉ đăng ký bằng mã mời tạo ở trang Quản trị (dùng mấy lần, hết hạn khi nào).

**Đọc đề giấy (doc-scan), khi đã cài doc-scan trên mini PC** (đủ 5 bước của doc-scan, có `data\token-sakejino.txt`):
mở PowerShell "Run as administrator" và chạy

```
powershell -ExecutionPolicy Bypass -File C:\DaoKhamPha\repo\deploy\noi-doc-scan.ps1
```

Script tìm file token, hỏi doc-scan có chạy và nhận token không, ghi `"docScan": { "url": ..., "tokenFile": ... }` vào
`C:\DaoKhamPha\data\config.json` (giữ phần còn lại, bản cũ lưu ở `config.json.truoc-doc-scan`) rồi khởi động lại
DaoKhamPha-Web. doc-scan cài ở chỗ khác `C:\doc-scan` thì thêm `-DocScan <thư mục doc-scan>`.
Chưa có doc-scan thì trang Quản trị → Nhập đề vẫn soạn tay được.

## Hằng ngày: cập nhật trang

```powershell
git add -A
git commit -m "Thêm vùng Hang Gỡ Lỗi"
git push
```

Khoảng 2 phút sau sakejino.com có bản mới. Không cần đụng vào mini PC.

- **Nếu bản mới làm hỏng một màn chơi:** mini PC từ chối cập nhật và giữ bản cũ. Trên GitHub, tab **Actions** cũng hiện dấu ✗ đỏ.
  Sửa lỗi rồi `git push` lần nữa là xong.
- **Máy của con:** khi có mạng sẽ tự lấy bản mới. Khi không có mạng vẫn chơi được bằng bản đã lưu.
- **Muốn cập nhật ngay, không chờ 2 phút:** trên mini PC chạy
  `powershell -ExecutionPolicy Bypass -File C:\DaoKhamPha\repo\deploy\cap-nhat.ps1`

---

## Xem tình trạng và sửa sự cố

| Muốn biết | Làm thế nào |
|---|---|
| Đang chạy bản nào | Mở `C:\DaoKhamPha\deployed.txt` (mã commit trên GitHub) |
| Lịch sử cập nhật, lỗi | Mở `C:\DaoKhamPha\logs\cap-nhat.log` |
| Máy chủ web có chạy không | Mở `http://localhost:8080` trên mini PC |
| Các tác vụ | Mở **Task Scheduler** → **DaoKhamPha-Web**, **DaoKhamPha-CapNhat** |
| Tunnel có chạy không | **Services** → **Cloudflared agent**; hoặc trên Cloudflare, tunnel hiện **Healthy** |

Sự cố thường gặp:

- **sakejino.com báo lỗi 502 / 1033:** mini PC đang tắt, mất mạng, hoặc tác vụ DaoKhamPha-Web không chạy.
  Mở Task Scheduler → chuột phải **DaoKhamPha-Web** → **Run**.
- **Log ghi "Không kết nối được GitHub":** mạng chập chờn. Tác vụ tự thử lại sau 2 phút.
- **Đổi cổng 8080:** chạy lại `cai-dat.ps1 ... -Port 9090`, và sửa URL trong Public hostname trên Cloudflare.

## Gỡ bỏ

```powershell
Unregister-ScheduledTask DaoKhamPha-Web -Confirm:$false
Unregister-ScheduledTask DaoKhamPha-CapNhat -Confirm:$false
cloudflared service uninstall
Remove-Item -Recurse -Force C:\DaoKhamPha
```

## Kho riêng tư (Private), tùy chọn

Nếu để kho Private, mini PC cần quyền đọc:

1. GitHub → **Settings → Developer settings → Fine-grained tokens** → tạo token chỉ cho kho `dao-kham-pha`, quyền **Contents: Read-only**.
2. Lúc cài, dùng địa chỉ `-RepoUrl https://TOKEN@github.com/TEN-BAN/dao-kham-pha.git`.

Token này được lưu trong `C:\DaoKhamPha\repo\.git\config` trên mini PC. Nó chỉ đọc được đúng một kho này.

## Trạm LAN: cập nhật và chăm máy chủ từ máy tính trong mạng nhà

Trạm LAN (`deploy\tram-lan.mjs`) chạy trên mini PC và chỉ làm vài việc cố định: xem trạng thái, đọc nhật ký, cập nhật
ngay từ GitHub, khởi động lại máy chủ web, bật / tắt việc tạo sẵn giọng. Nó không chạy lệnh tuỳ ý, chỉ nhận máy trong
mạng nhà (cổng 8790, tường lửa chỉ mở cho LocalSubnet) và phải có mã khoá.

**Cài một lần** trên mini PC, PowerShell "Run as Administrator":
`powershell -ExecutionPolicy Bypass -File C:\DaoKhamPha\repo\deploy\cai-tram-lan.ps1`. Script in ra một dòng
`{"url":...,"key":...}`: dán dòng đó vào `data\tram-lan.json` của dự án trên máy tính của bạn (thư mục `data` không lên
GitHub). Đổi mã khoá: chạy lại với `-NewKey`. Trạm chạy bằng tác vụ `DaoKhamPha-Tram`, nhật ký `logs\tram-lan.log`;
bản trạm mới trên GitHub được `cap-nhat.ps1` chép sang `C:\DaoKhamPha\tram` và tự chạy lại trong vài phút.

**Dùng** (trên máy tính của bạn, trong thư mục dự án):

| Lệnh | Việc |
|---|---|
| `node tools/may-chu.mjs` | trạng thái: bản đang chạy, tác vụ web / cập nhật, việc tạo giọng, ổ đĩa |
| `node tools/may-chu.mjs cap-nhat` | cập nhật ngay (thêm `--force` để chạy lại cả khi không có bản mới) |
| `node tools/may-chu.mjs nhat-ky tao-giong 20` | 20 dòng cuối nhật ký (`cap-nhat`, `tao-giong`, `tao-giong-loi`, `tram-lan`) |
| `node tools/may-chu.mjs khoi-dong-lai` | khởi động lại máy chủ web |
| `node tools/may-chu.mjs tao-giong` / `dung-tao-giong` | bật / tắt việc tạo sẵn giọng đọc |


## Bản thử dev.sakejino.com (dữ liệu riêng), tùy chọn

Bản thử chạy cùng mã với sakejino.com nhưng có dữ liệu riêng (`C:\DaoKhamPha\data-test`): tạo tài khoản, bé, làm bài
thử ở đó không đụng tới các gia đình thật. Claude và phiên Tester tự tạo và dùng tài khoản thử trên bản này.

1. Cloudflare: tunnel `mini-pc` → **Routes** → **Add route** → **Published application**: Subdomain `dev`,
   Domain `sakejino.com`, Service URL **`http://localhost:8081`** (http, không phải https).
2. Trên mini PC, PowerShell "Run as administrator":

```powershell
Set-ExecutionPolicy -Scope Process Bypass -Force
C:\DaoKhamPha\repo\deploy\cai-ban-thu.ps1
```

   Script tạo thư mục dữ liệu, tác vụ `DaoKhamPha-Dev` (cổng 8081, tự chạy khi bật máy) rồi hỏi mật khẩu cho tài
   khoản quản trị `dev-admin` của bản thử (gõ 2 lần; chỉ có trên bản thử).
3. Mở https://dev.sakejino.com, đăng nhập `dev-admin`, tạo mã mời gia đình / lớp cho người thử.

Tự cập nhật đưa mã mới lên cả hai bản và khởi động lại cả bản thử khi mã máy chủ đổi. `node tools/may-chu.mjs trang-thai`
cho biết tác vụ bản thử (`banThu`). Gỡ bản thử: xóa tác vụ `DaoKhamPha-Dev` trong Task Scheduler và thư mục `data-test`.
