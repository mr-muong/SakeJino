# Thiết kế: bài nói Tiếng Anh (người dùng duyệt 2026-12-16)

## Mục tiêu
- Bé nghe câu mẫu, nói theo; máy (Whisper trên mini PC) nghe và tô từng từ; bé tự luyện tới khi máy nghe rõ.
- Bản ghi được giữ để Ba Mẹ / cô nghe và chấm lại. Máy không bao giờ đánh trượt (giọng trẻ em, giọng Việt).

## 1. Nằm ở đâu
| Chỗ | Dạng | Ai chấm cuối |
|---|---|---|
| Bài học Tiếng Anh (Cửa 1, mọi lớp) | lượt chơi mới `speak` trong bài, thường là lượt cuối của mỗi Unit / bài từ vựng | máy cho sao; Ba Mẹ / cô nghe lại nếu muốn |
| Đề thi (Lâu đài thi, đề cô / Ba Mẹ nhập) | dạng câu mới `speak` | luôn là người chấm, máy chỉ gợi ý |
| Chương trình cô tự tạo | hoạt động mới "Luyện nói" (cô gõ các câu) | như bài học |

## 2. Trang luyện nói (một lượt `speak`, 3–5 câu)
```
 [topbar]  🎤 Luyện nói · Unit 3                     Câu 2/5
 ┌───────────────────────────────────────────────┐
 │  (tranh của câu, nếu có)                        │
 │  This is my school bag.                         │  ← câu mẫu, chữ to
 │  [🔊 Nghe mẫu]   [🐢 Nghe chậm]                  │
 └───────────────────────────────────────────────┘
            ( 🎤 )   ← nút tròn lớn: giữ để nói / chạm để bắt đầu – chạm để dừng
          "Đang nghe…" + vạch âm lượng
 ┌ Máy nghe được ─────────────────────────────────┐
 │  This  is  my  school  bag                      │  🟢 rõ · 🟡 chưa rõ
 │  [▶ Nghe lại con nói]  [🔊 Nghe mẫu]             │  ← nghe hai giọng cạnh nhau
 └────────────────────────────────────────────────┘
   ★ Máy nghe rõ 4/5 từ — giỏi lắm!      [Nói lại]  [Câu sau →]
```
- Qua câu: máy nghe rõ đủ số từ theo mức luyện nói của bé (mặc định 🌿 Vừa = 60 %, xem mục 7) → ⭐. Không có chữ "sai", không có màu đỏ.
- Tối đa 3 lần thử mỗi câu; sau lần 3 vẫn chưa đạt → "Chờ cô / Ba Mẹ nghe", bé đi tiếp, không bị 0 điểm.
- Mỗi câu giữ 1 bản ghi: lần máy nghe rõ nhất (bằng nhau thì lần sau).
- Máy này không ghi âm được (iPad cũ, chưa cho phép micro) → báo một dòng, lượt nói được bỏ qua (không tính sao, không chặn bài).
- Mini PC chưa có Whisper / đang bận → vẫn ghi âm, câu chuyển "Chờ cô / Ba Mẹ nghe".

## 3. Chấm lại (cùng mẫu với chấm lời giải Bài giải)
- Ba Mẹ: Góc Ba Mẹ → Bài thi & chấm bài / Tiến độ: danh sách "Bài nói chờ nghe".
- Cô: trang học sinh của lớp, cùng chỗ chấm câu viết và ảnh bài làm.
- Mỗi câu một dòng: câu mẫu · từ máy nghe (tô màu) · [▶ nghe] · ✅ / ❌. Điểm của người chấm thay điểm của máy.
- Chấm xong có nút "Xoá bản ghi đã chấm".

## 4. Lưu trữ (theo quy tắc ảnh bài làm)
- Trình duyệt ghi âm (Opus trên Chrome / Edge, AAC trên Safari), gửi lên mini PC; máy chủ nén lại Opus mono 16 kbps (~2 KB/giây).
- File trong `<data>/audio/<id>.ogg`, bảng `audio` trong CSDL (giống bảng `photos`), không lưu trong CSDL.
- Giới hạn: mỗi tài khoản 100 MB chung với ảnh (cài đặt admin), giữ 60 ngày; đề thi giữ 3 lần làm gần nhất.
- Trang Hệ thống của admin: thêm dòng dung lượng ghi âm.

## 5. Máy chủ
- `server/asr.mjs` + `server/asr-worker.py`: faster-whisper (CPU, int8), mô hình `base.en` (~150 MB), cùng venv Python với giọng đọc.
- Gợi ý câu mẫu cho Whisper (initial prompt), ép ngôn ngữ `en`; trả về các từ nghe được, trang tự so với câu mẫu.
- API: `POST /api/asr` (đoạn ghi ≤ 15 giây → chữ nghe được), `POST/GET/DELETE /api/audio/<id>` (giống ảnh).
- Cài một lần trên mini PC: `deploy/cai-nghe-noi.ps1` (giống `cai-giong-doc.ps1`). Cần người dùng đồng ý trước khi cài.

## 6. Thứ tự làm
1. Máy chủ: Whisper + API + lưu bản ghi — XONG trên máy dev (server/asr.mjs, asr-worker.py, audio.mjs; deploy/cai-nghe-noi.ps1).
   Ghi chú: faster-whisper 1.2 cần gói `av` dưới bản 16 (bản 19 bỏ tham số metadata_errors).
2. Lượt `speak` trong bài học + gắn vào các Unit Tiếng Anh lớp 2–3. — XONG trên máy dev (js/games/speak.js; phần 3 của mỗi bài "Mẫu câu", lớp 2 Unit 1–16, lớp 3 Starter + Unit 1–20).
   Bản ghi lúc mất mạng chưa được giữ lại để gửi sau (khác ảnh bài làm): câu đó chuyển "chờ người lớn nghe".
3. Chấm lại ở Góc Ba Mẹ và trang cô. — Góc Ba Mẹ XONG trên máy dev (2026-12-16: Góc Ba Mẹ → "Bài nói tiếng Anh" `#/ba-me/noi`, lọc Chờ nghe / Tất cả, ▶ nghe, ✅ Đạt / 🔁 Nói lại, xoá bản ghi đã chấm; API `GET /api/audio?kid=`, `POST /api/audio/<id>/mark`; cột audio.say / pass / mark). Trang cô: chờ (phần giáo viên tạm dừng). Điểm Ba Mẹ chấm chưa đổi số sao của bài luyện.
4. Dạng câu `speak` trong đề thi và hoạt động "Luyện nói" cho chương trình cô tạo. — Đề thi XONG trên máy dev (2026-12-16): câu Speaking cuối đề tiếng Anh cuối kỳ (2 câu đọc to, js/mic.js, js/school/exam.js type 'speak'); máy nghe đạt cả 2 câu thì đủ điểm, còn lại Ba Mẹ chấm như câu tự luận (▶ nghe bản ghi); không có micro thì 'Không nói được ở đây' → bé đọc cho Ba Mẹ nghe. Chương trình cô tạo: chờ (phần giáo viên tạm dừng).

## 7. Mức luyện nói riêng cho từng bé (duyệt 2026-12-16)
| Mức | Máy cần nghe rõ |
|---|---|
| 🌱 Mới tập | 40 % số từ |
| 🌿 Vừa | 60 % (mặc định) |
| 🌳 Giỏi | 80 % |
| ⭐ Chuẩn | mọi từ |
| 🎚 Tùy chỉnh | tự chọn 20–100 % bằng thanh kéo − / + (mỗi nấc 5 %) |
- Ưu tiên: mức riêng của bé → mức chung của lớp → mức mặc định của trang.
- Ai chỉnh: Ba Mẹ (Sửa hồ sơ bé, ô "Mức luyện nói"); cô của lớp bé đang học (cột "Mức nói" trong lưới học sinh, lưu ngay; mức chung
  của lớp ở tab Cài đặt của lớp); admin (tab Mặc định). Ai đổi gần nhất thì mức đó áp dụng, trang ghi "cô Mimi đổi ngày 16/12".
  Tài khoản học sinh tự dùng không đổi được mức của mình.
- Máy chấm theo mức trên máy chủ (bé không tự đổi được); màn kết thúc ghi "Mức luyện nói: 🌳 Giỏi".
- Gợi ý luôn là một trong 4 mức có tên, ngay trên / dưới phần trăm đang dùng (kể cả khi đang tùy chỉnh).
- Gợi ý (máy không tự đổi): 3 lượt liền mọi câu đạt ngay lần đầu và nghe rõ ≥ 90 % → gợi ý lên mức; 2 trong 3 lượt gần nhất
  có hơn nửa số câu chưa đạt → gợi ý hạ mức. Hiện ở Góc Ba Mẹ (dưới ô hôm nay), trong hồ sơ bé và trên trang lớp; Đồng ý / Không.
  Đổi mức hoặc bấm Không thì máy chỉ xét các lượt sau đó.
- Máy chủ: server/speak-level.mjs (GET/POST /api/speak), cột kids.speak_level / speak_by / speak_at / speak_hint_at,
  classrooms.speak_level, audio.tries, cài đặt speakLevel. Giao diện chung: js/speak-ui.js.
