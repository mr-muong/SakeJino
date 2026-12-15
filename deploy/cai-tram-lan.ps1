# Đảo Khám Phá - cài Trạm LAN (chạy MỘT LẦN trên mini PC, bằng PowerShell "Run as Administrator"):
#   powershell -ExecutionPolicy Bypass -File C:\DaoKhamPha\repo\deploy\cai-tram-lan.ps1
#
# Trạm LAN cho máy tính của bạn trong cùng mạng nhà cập nhật và chăm máy chủ từ xa: xem trạng thái, đọc nhật ký,
# cập nhật ngay từ GitHub, khởi động lại máy chủ web, tạo sẵn giọng đọc. Trạm chỉ làm những việc cố định đó
# (không chạy lệnh tuỳ ý), chỉ nhận máy trong mạng nhà và phải có mã khoá.
# Cuối cùng script in ra MỘT DÒNG: dán dòng đó vào file data\tram-lan.json của dự án trên máy tính của bạn.
param(
  [string]$Root = 'C:\DaoKhamPha',
  [int]$Port = 8790,
  [switch]$NewKey,
  [string]$SendTo = ''   # instead of printing the connection line, send it to this address (the developer's PC, LAN)
)
$ErrorActionPreference = 'Stop'
function Ok([string]$m) { Write-Host "  OK  $m" -ForegroundColor Green }

$id = [Security.Principal.WindowsIdentity]::GetCurrent()
if (-not ([Security.Principal.WindowsPrincipal]$id).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  throw 'Hãy mở PowerShell bằng "Run as Administrator" rồi chạy lại.'
}
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { $node = 'C:\Program Files\nodejs\node.exe' }
if (-not (Test-Path $node)) { throw 'Không tìm thấy Node.js (hãy chạy deploy\cai-dat.ps1 trước).' }

# 1) Mã khoá: 32 byte ngẫu nhiên, chỉ SYSTEM và Administrators đọc được
$keyFile = Join-Path $Root 'tram-lan.key'
if ($NewKey -or -not (Test-Path $keyFile)) {
  $bytes = New-Object byte[] 32
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  Set-Content -Path $keyFile -Value (($bytes | ForEach-Object { $_.ToString('x2') }) -join '') -Encoding ASCII -NoNewline
  $null = & icacls $keyFile /inheritance:r /grant:r 'SYSTEM:R' 'Administrators:R'
  Ok 'đã tạo mã khoá'
} else { Ok 'giữ mã khoá cũ (thêm -NewKey để đổi)' }

# 2) Chép trạm sang thư mục riêng (cap-nhat.ps1 chép bản mới mỗi khi trên GitHub đổi)
$tram = Join-Path $Root 'tram'
New-Item -ItemType Directory -Force -Path $tram, (Join-Path $Root 'logs') | Out-Null
$src = Join-Path $PSScriptRoot 'tram-lan.mjs'   # next to this script (repo\deploy, or a copy brought over the LAN)
if (-not (Test-Path $src)) { $src = Join-Path $Root 'repo\deploy\tram-lan.mjs' }
Copy-Item $src (Join-Path $tram 'tram-lan.mjs') -Force
Ok "đã chép trạm vào $tram"

# 3) Tường lửa: chỉ mở cổng cho mạng nội bộ (LocalSubnet)
Get-NetFirewallRule -DisplayName 'DaoKhamPha Tram LAN' -ErrorAction SilentlyContinue | Remove-NetFirewallRule
New-NetFirewallRule -DisplayName 'DaoKhamPha Tram LAN' -Direction Inbound -Protocol TCP -LocalPort $Port -RemoteAddress LocalSubnet -Action Allow -Profile Any | Out-Null
Ok "đã mở cổng $Port cho mạng nhà"

# 4) Tác vụ chạy khi máy khởi động và mỗi 5 phút (không làm gì khi trạm đang chạy; trạm tự dừng khi có bản mới)
$system = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
$action = New-ScheduledTaskAction -Execute $node -Argument "`"$tram\tram-lan.mjs`" $Port `"$Root`"" -WorkingDirectory $tram
$boot = New-ScheduledTaskTrigger -AtStartup
$every = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5)
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable `
              -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew
Register-ScheduledTask -TaskName 'DaoKhamPha-Tram' -Action $action -Trigger @($boot, $every) -Settings $settings `
  -Principal $system -Description 'Đảo Khám Phá - Trạm LAN (cập nhật và chăm máy chủ từ máy trong mạng nhà)' -Force | Out-Null
Stop-ScheduledTask -TaskName 'DaoKhamPha-Tram' -ErrorAction SilentlyContinue
Start-ScheduledTask -TaskName 'DaoKhamPha-Tram'
Start-Sleep -Seconds 2
Ok "đã chạy tác vụ DaoKhamPha-Tram ($((Get-ScheduledTask -TaskName 'DaoKhamPha-Tram').State))"

# 5) Dòng để dán sang máy tính của bạn
$ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -match '^(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))' -and $_.PrefixOrigin -ne 'WellKnown' } | Select-Object -First 1).IPAddress
$key = (Get-Content $keyFile -Raw).Trim()
$line = '{"url":"http://' + $ip + ':' + $Port + '","key":"' + $key + '"}'
if ($SendTo) {
  Invoke-RestMethod -Method Post -Uri $SendTo -Body $line -ContentType 'application/json' -UseBasicParsing | Out-Null
  Ok "đã gửi thông tin kết nối sang $SendTo (không in mã khoá ra màn hình)"
  return
}
Write-Host ''
Write-Host 'Dán dòng dưới đây vào file data\tram-lan.json trong thư mục dự án SakeJino trên máy tính của bạn:' -ForegroundColor Yellow
Write-Host $line
Write-Host ''
Write-Host 'Đừng gửi dòng này cho ai khác và đừng đưa lên GitHub.' -ForegroundColor Yellow
