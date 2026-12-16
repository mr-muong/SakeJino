# Đảo Khám Phá - cài phần NGHE BÀI NÓI TIẾNG ANH (một lần) trên mini PC (THIET-KE-BAI-NOI.md).
# Bé nói một câu tiếng Anh; mini PC nghe bằng Whisper (faster-whisper, miễn phí, chạy trong máy, không gửi giọng bé đi đâu)
# và tô các từ đã nghe rõ. Cần giọng đọc của máy chủ đã cài trước (deploy\cai-giong-doc.ps1): dùng chung môi trường Python.
# Mở PowerShell bằng "Run as administrator" rồi chạy:
#
#   Set-ExecutionPolicy -Scope Process Bypass -Force
#   C:\DaoKhamPha\repo\deploy\cai-nghe-noi.ps1
#
# Tải khoảng 150 MB (mô hình base.en) + gói faster-whisper. Chạy lại bao nhiêu lần cũng được.
# Xong thì máy chủ web tự dùng (khởi động lại tác vụ DaoKhamPha-Web).
param(
  [string]$Root = 'C:\DaoKhamPha',
  [string]$WebTask = 'DaoKhamPha-Web',
  [string]$Model = 'base.en'
)

$ErrorActionPreference = 'Stop'
function Step([string]$m) { Write-Host "`n==> $m" -ForegroundColor Cyan }
function Ok([string]$m)   { Write-Host "    OK  $m" -ForegroundColor Green }

$tts = Join-Path $Root 'tts'
$asr = Join-Path $tts 'asr'
$venvPy = Join-Path $tts '.venv\Scripts\python.exe'
if (-not (Test-Path $venvPy)) { throw 'Chưa có giọng đọc của máy chủ. Chạy deploy\cai-giong-doc.ps1 trước rồi chạy lại.' }
New-Item -ItemType Directory -Force -Path $asr | Out-Null
$env:PYTHONUTF8 = '1'

# 1) Gói faster-whisper. 'av' (đọc file ghi âm) giữ dưới bản 16: bản mới hơn không chạy với faster-whisper 1.2
Step 'Gói faster-whisper'
& $venvPy -m pip install --quiet --upgrade faster-whisper
& $venvPy -m pip install --quiet --only-binary=:all: 'av>=11,<16'
if ($LASTEXITCODE -ne 0) { throw 'Cài faster-whisper không được.' }
Ok (& $venvPy -m pip show faster-whisper | Select-String '^Version').ToString()

# 2) Mô hình (tải một lần; máy chủ web không bao giờ tự tải)
Step "Mô hình $Model"
& $venvPy -I -c "from faster_whisper import WhisperModel; WhisperModel('$Model', device='cpu', compute_type='int8', download_root=r'$asr')"
if ($LASTEXITCODE -ne 0) { throw 'Tải mô hình không được (cần mạng).' }
Ok "Mô hình ở $asr"

# 3) Thử: Piper đọc một câu, Whisper nghe lại
Step 'Thử nghe'
$server = Join-Path $Root 'server'
if (-not (Test-Path (Join-Path $server 'asr-worker.py'))) { $server = Join-Path $Root 'repo\server' }
$wav = Join-Path $tts 'thu-nghe.wav'
$req = (@{ id = 1; lang = 'en'; text = 'This is my school bag.'; out = $wav } | ConvertTo-Json -Compress)
$null = $req | & $venvPy (Join-Path $server 'tts-worker.py') piper (Join-Path $tts 'voices')
if (-not (Test-Path $wav)) { throw 'Không tạo được câu thử (giọng đọc Piper chưa chạy).' }
$env:HF_HUB_OFFLINE = '1'
$req = (@{ id = 2; in = $wav; prompt = 'This is my school bag.' } | ConvertTo-Json -Compress)
$out = $req | & $venvPy -I (Join-Path $server 'asr-worker.py') $asr $Model | Select-Object -Last 1
Remove-Item $wav -Force -ErrorAction SilentlyContinue
if ($out -notmatch 'school bag') { throw "Thử nghe không được: $out" }
Ok "Nghe được: $out"

# 4) Khởi động lại máy chủ web
if (Get-ScheduledTask -TaskName $WebTask -ErrorAction SilentlyContinue) {
  Stop-ScheduledTask -TaskName $WebTask -ErrorAction SilentlyContinue
  Start-Sleep -Seconds 1
  Start-ScheduledTask -TaskName $WebTask
  Ok "Đã khởi động lại $WebTask."
}
Write-Host "`nXong. Bài luyện nói tiếng Anh đã có máy nghe." -ForegroundColor Green
