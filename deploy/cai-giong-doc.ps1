# Đảo Khám Phá - cài GIỌNG ĐỌC CỦA MÁY CHỦ (một lần) trên mini PC.
# Máy của bé không có giọng đọc tiếng Việt / tiếng Anh (ví dụ Chrome trên Windows) sẽ nhờ mini PC đọc giúp.
# Dùng Piper: miễn phí, chạy hoàn toàn trong máy, không gửi chữ đi đâu. Cần Python 3.10 trở lên (script tự cài nếu thiếu).
# Mở PowerShell bằng "Run as administrator" rồi chạy:
#
#   Set-ExecutionPolicy -Scope Process Bypass -Force
#   C:\DaoKhamPha\repo\deploy\cai-giong-doc.ps1
#
# Tải khoảng 130 MB (2 giọng) + gói piper-tts. Chạy lại bao nhiêu lần cũng được.
# Xong thì máy chủ web tự dùng giọng đọc (khởi động lại tác vụ DaoKhamPha-Web).
param(
  [string]$Root = 'C:\DaoKhamPha',
  [string]$WebTask = 'DaoKhamPha-Web'
)

$ErrorActionPreference = 'Stop'
function Step([string]$m) { Write-Host "`n==> $m" -ForegroundColor Cyan }
function Ok([string]$m)   { Write-Host "    OK  $m" -ForegroundColor Green }

$tts = Join-Path $Root 'tts'
$voices = Join-Path $tts 'voices'
New-Item -ItemType Directory -Force -Path $voices | Out-Null

# 1) Python
Step 'Python'
$py = $null
# onnxruntime (used by Piper) has no build for the newest Python yet: try 3.13 down to 3.10 first
foreach ($c in @(@('py', '-3.13'), @('py', '-3.12'), @('py', '-3.11'), @('py', '-3.10'), @('python'))) {
  $cmd = Get-Command $c[0] -ErrorAction SilentlyContinue
  # skip the Microsoft Store stub (WindowsApps\python.exe): it only prints "Python was not found"
  if (-not $cmd -or $cmd.Source -like '*\WindowsApps\*') { continue }
  $args1 = @($c | Select-Object -Skip 1)
  $old = $ErrorActionPreference; $ErrorActionPreference = 'Continue'   # a missing version writes to stderr: not an error here
  try { $v = & $cmd.Source @args1 -c 'import sys; print((3, 10) <= sys.version_info[:2] <= (3, 13))' 2>$null } catch { $v = $null }
  finally { $ErrorActionPreference = $old }
  if ($v -eq 'True') { $py = @($cmd.Source) + $args1; break }
}
if (-not $py) {
  if (-not (Get-Command winget -ErrorAction SilentlyContinue)) { throw 'Thiếu Python 3.10+ và máy chưa có winget. Cài Python từ python.org rồi chạy lại.' }
  Write-Host '    Đang cài Python 3.13 ...'
  & winget install --id Python.Python.3.13 -e --scope machine --silent --accept-package-agreements --accept-source-agreements | Out-Host
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
  $py = @((Get-Command py -ErrorAction Stop).Source, '-3.13')
}
Ok ($py -join ' ')

# 1b) Microsoft Visual C++ Redistributable: onnxruntime (used by Piper) needs it; a fresh Windows often lacks it
#     ("DLL load failed while importing onnxruntime_pybind11_state")
Step 'Visual C++ Redistributable'
#     An old copy is not enough either, so install / upgrade it every time (winget skips it when it is current).
$sys32 = Join-Path $env:WINDIR 'System32'
if (Get-Command winget -ErrorAction SilentlyContinue) {
  Write-Host '    Đang cài / cập nhật Visual C++ Redistributable x64 ...'
  & winget install --id Microsoft.VCRedist.2015+.x64 -e --silent --accept-package-agreements --accept-source-agreements | Out-Host
} elseif (-not (Test-Path (Join-Path $sys32 'vcruntime140_1.dll'))) {
  throw 'Thiếu Visual C++ Redistributable x64 và máy chưa có winget. Tải từ https://aka.ms/vs/17/release/vc_redist.x64.exe rồi chạy lại.'
}
Ok 'Có Visual C++ Redistributable.'

# 2) Môi trường riêng + gói piper-tts
Step 'Gói piper-tts'
$venvPy = Join-Path $tts '.venv\Scripts\python.exe'
if (-not (Test-Path $venvPy)) { & $py[0] @($py | Select-Object -Skip 1) -m venv (Join-Path $tts '.venv') }
& $venvPy -m pip install --quiet --upgrade piper-tts edge-tts
if ($LASTEXITCODE -ne 0) { throw 'Cài piper-tts / edge-tts không được.' }
Ok (& $venvPy -m pip show piper-tts | Select-String '^Version').ToString()

# 3) Hai giọng đọc (từ kho giọng chính thức của Piper)
Step 'Giọng đọc'
$base = 'https://huggingface.co/rhasspy/piper-voices/resolve/main'
foreach ($v in @('vi/vi_VN/vais1000/medium/vi_VN-vais1000-medium', 'en/en_US/lessac/medium/en_US-lessac-medium')) {
  $name = Split-Path $v -Leaf
  foreach ($ext in @('.onnx', '.onnx.json')) {
    $dest = Join-Path $voices ($name + $ext)
    if (-not (Test-Path $dest) -or (Get-Item $dest).Length -lt 1000) {
      Write-Host "    Đang tải $name$ext ..."
      Invoke-WebRequest -Uri "$base/$v$ext" -OutFile $dest -UseBasicParsing
    }
  }
  Ok $name
}

# 4) Thử đọc một câu
Step 'Thử đọc'
$worker = Join-Path $Root 'server\tts-worker.py'
if (-not (Test-Path $worker)) { $worker = Join-Path $Root 'repo\server\tts-worker.py' }
$test = Join-Path $tts 'thu.wav'
$env:PYTHONUTF8 = '1'
$req = (@{ id = 1; lang = 'vi'; text = 'Xin chào, bé đã sẵn sàng học chưa?'; out = $test } | ConvertTo-Json -Compress)
$out = $req | & $venvPy $worker $voices
if (-not (Test-Path $test)) { throw "Thử đọc không được: $out" }
Remove-Item $test -Force
Ok 'Đọc được tiếng Việt.'

# 5) Khởi động lại máy chủ web để dùng giọng đọc
if (Get-ScheduledTask -TaskName $WebTask -ErrorAction SilentlyContinue) {
  Stop-ScheduledTask -TaskName $WebTask -ErrorAction SilentlyContinue
  Start-Sleep -Seconds 1
  Start-ScheduledTask -TaskName $WebTask
  Ok "Đã khởi động lại $WebTask."
}
Write-Host "`nXong. Máy nào không có giọng đọc sẽ nghe giọng của mini PC." -ForegroundColor Green
