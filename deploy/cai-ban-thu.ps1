# Đảo Khám Phá - bản THỬ (dev.sakejino.com), cài MỘT LẦN trên mini PC, sau khi đã có bản thật (cai-dat.ps1).
# Mở PowerShell bằng "Run as administrator" rồi chạy:
#
#   Set-ExecutionPolicy -Scope Process Bypass -Force
#   C:\DaoKhamPha\repo\deploy\cai-ban-thu.ps1
#
# Bản thử chạy CÙNG mã với bản thật (C:\DaoKhamPha\site, C:\DaoKhamPha\server, cùng giọng đọc C:\DaoKhamPha\tts)
# nhưng có DỮ LIỆU RIÊNG ở C:\DaoKhamPha\data-test (tài khoản, bé, điểm): thử gì cũng không đụng tới các gia đình thật.
# Trên Cloudflare: tunnel mini-pc -> Routes -> Published application dev.sakejino.com -> http://localhost:8081.
# Tự cập nhật (cap-nhat.ps1) khởi động lại cả bản thử khi mã máy chủ đổi.
# Lần đầu script hỏi tạo tài khoản quản trị cho bản thử (gõ mật khẩu 2 lần); bỏ qua bằng -NoAdmin.
# Chạy lại bao nhiêu lần cũng được.
param(
  [string]$Root = 'C:\DaoKhamPha',
  [int]$Port = 8081,
  [string]$AdminUser = 'dev-admin',
  [switch]$NoAdmin
)

$ErrorActionPreference = 'Stop'
function Step([string]$m) { Write-Host "`n==> $m" -ForegroundColor Cyan }
function Ok([string]$m)   { Write-Host "    OK  $m" -ForegroundColor Green }
function Warn([string]$m) { Write-Host "    !!  $m" -ForegroundColor Yellow }

$admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $admin) { throw 'Hãy mở PowerShell bằng "Run as administrator" rồi chạy lại.' }
if (-not (Test-Path "$Root\server\serve.mjs") -or -not (Test-Path "$Root\site\index.html")) {
  throw "Chưa có bản thật ở $Root. Chạy deploy\cai-dat.ps1 trước."
}
$node = (Get-Command node -ErrorAction SilentlyContinue).Source; if (-not $node) { $node = 'C:\Program Files\nodejs\node.exe' }
$data = Join-Path $Root 'data-test'

Step "1/3  Thư mục dữ liệu riêng $data"
New-Item -ItemType Directory -Force -Path $data | Out-Null
& icacls $data /inheritance:r /grant:r '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F' | Out-Null
Ok 'chỉ quản trị viên và SYSTEM đọc được'

Step "2/3  Tác vụ máy chủ bản thử (tự chạy khi bật máy, cổng $Port)"
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable `
              -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew
$system = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
$action = New-ScheduledTaskAction -Execute $node -Argument "`"$Root\server\serve.mjs`" $Port `"$Root\site`" `"$data`"" -WorkingDirectory "$Root\server"
Register-ScheduledTask -TaskName 'DaoKhamPha-Dev' -Action $action -Trigger (New-ScheduledTaskTrigger -AtStartup) `
  -Settings $settings -Principal $system -Description 'Đảo Khám Phá - bản thử (dev.sakejino.com), dữ liệu riêng' -Force | Out-Null
Stop-ScheduledTask -TaskName 'DaoKhamPha-Dev' -ErrorAction SilentlyContinue
Start-ScheduledTask -TaskName 'DaoKhamPha-Dev'
$okWeb = $false
foreach ($i in 1..15) {
  try { $r = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$Port/" -TimeoutSec 3; if ($r.StatusCode -eq 200) { $okWeb = $true; break } } catch { Start-Sleep -Seconds 1 }
}
if ($okWeb) { Ok "đã chạy: http://localhost:$Port (ngoài Internet: https://dev.sakejino.com)" }
else { Warn "chưa thấy trang ở cổng $Port. Mở Task Scheduler xem tác vụ DaoKhamPha-Dev." }

Step "3/3  Tài khoản quản trị của bản thử ($AdminUser)"
if ($NoAdmin) { Ok 'bỏ qua (-NoAdmin)' }
else {
  & $node "$Root\server\quan-tri.mjs" tao $AdminUser --data $data
  if ($LASTEXITCODE -eq 0) { Ok "đã tạo $AdminUser (chỉ có trên bản thử)" }
  else { Warn "chưa tạo được (có thể đã có sẵn). Đổi mật khẩu: node $Root\server\quan-tri.mjs mat-khau $AdminUser --data $data" }
}

Write-Host "`nXONG! Bản thử: https://dev.sakejino.com - dữ liệu riêng ở $data" -ForegroundColor Green
Write-Host 'Đăng nhập tài khoản quản trị ở đó để tạo mã mời (gia đình, lớp) cho người thử.'
