# Đảo Khám Phá - cài đặt MỘT LẦN trên mini PC Windows 10/11.
# Mở PowerShell bằng "Run as administrator" rồi chạy (thay đường dẫn GitHub của bạn):
#
#   Set-ExecutionPolicy -Scope Process Bypass -Force
#   .\cai-dat.ps1 -RepoUrl https://github.com/TEN-BAN/dao-kham-pha.git
#
# Thêm -TunnelToken "eyJ..." khi đã tạo Cloudflare Tunnel (xem deploy\HUONG-DAN.md) để đưa lên sakejino.com.
# Thêm -InviteCode "ma-moi-cua-ban" để tự đặt mã mời tạo tài khoản gia đình (bỏ trống: máy tự tạo một mã).
# Mã mời và dữ liệu nằm ở $Root\data (không bao giờ đưa lên GitHub).
# Chạy lại script bao nhiêu lần cũng được: bước nào xong rồi sẽ được bỏ qua.
param(
  [Parameter(Mandatory = $true)][string]$RepoUrl,
  [string]$TunnelToken = '',
  [string]$InviteCode = '',
  [string]$Root = 'C:\DaoKhamPha',
  [string]$Branch = 'main',
  [int]$Port = 8080,
  [int]$EveryMinutes = 2,
  [switch]$KeepAwake
)

$ErrorActionPreference = 'Stop'
function Step([string]$m) { Write-Host "`n==> $m" -ForegroundColor Cyan }
function Ok([string]$m)   { Write-Host "    OK  $m" -ForegroundColor Green }
function Warn([string]$m) { Write-Host "    !!  $m" -ForegroundColor Yellow }

# 0) Quyền quản trị
$admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $admin) { throw 'Hãy mở PowerShell bằng "Run as administrator" rồi chạy lại.' }

function Update-PathEnv {
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
}

function Install-IfMissing([string]$exe, [string]$wingetId, [string[]]$fallback) {
  Update-PathEnv
  if (Get-Command $exe -ErrorAction SilentlyContinue) { Ok "$exe đã có"; return }
  foreach ($f in $fallback) { if (Test-Path $f) { Ok "$exe đã có ($f)"; return } }
  if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
    throw "Thiếu $exe và máy chưa có winget. Cài 'App Installer' từ Microsoft Store, hoặc tự cài $wingetId rồi chạy lại."
  }
  Write-Host "    Đang cài $wingetId ..."
  & winget install --id $wingetId -e --scope machine --silent --accept-package-agreements --accept-source-agreements | Out-Host
  Update-PathEnv
  if (-not (Get-Command $exe -ErrorAction SilentlyContinue) -and -not ($fallback | Where-Object { Test-Path $_ })) {
    throw "Cài $wingetId chưa thành công. Hãy cài tay rồi chạy lại script."
  }
  Ok "đã cài $wingetId"
}

Step '1/7  Cài công cụ cần thiết (Git, Node.js)'
Install-IfMissing 'git'  'Git.Git'           @('C:\Program Files\Git\cmd\git.exe')
Install-IfMissing 'node' 'OpenJS.NodeJS.LTS' @('C:\Program Files\nodejs\node.exe')
$git  = (Get-Command git  -ErrorAction SilentlyContinue).Source; if (-not $git)  { $git  = 'C:\Program Files\Git\cmd\git.exe' }
$node = (Get-Command node -ErrorAction SilentlyContinue).Source; if (-not $node) { $node = 'C:\Program Files\nodejs\node.exe' }

Step "2/7  Lấy mã nguồn từ GitHub về $Root\repo"
New-Item -ItemType Directory -Force -Path $Root, "$Root\site", "$Root\server", "$Root\logs", "$Root\data" | Out-Null
# Data folder (accounts database, invite code, backups): only administrators and SYSTEM may read it
& icacls "$Root\data" /inheritance:r /grant:r '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F' | Out-Null
$configFile = "$Root\data\config.json"
if ($InviteCode) {
  $cfg = if (Test-Path $configFile) { Get-Content $configFile -Raw | ConvertFrom-Json } else { New-Object PSObject }
  $cfg | Add-Member -NotePropertyName inviteCode -NotePropertyValue $InviteCode -Force
  [System.IO.File]::WriteAllText($configFile, ($cfg | ConvertTo-Json), (New-Object System.Text.UTF8Encoding($false)))
  Ok 'đã lưu mã mời'
}
$repo = Join-Path $Root 'repo'
if (Test-Path (Join-Path $repo '.git')) {
  & $git -C $repo remote set-url origin $RepoUrl
  Ok 'đã có sẵn, chỉ cập nhật địa chỉ GitHub'
} else {
  & $git clone --branch $Branch $RepoUrl $repo
  if ($LASTEXITCODE -ne 0) { throw 'Không tải được mã nguồn. Kiểm tra lại RepoUrl và kho GitHub đã có nhánh main chưa.' }
  Ok 'đã tải mã nguồn'
}
# Tác vụ chạy bằng tài khoản SYSTEM: cho phép git làm việc trong thư mục do quản trị viên tạo
$safe = $repo -replace '\\', '/'
$existing = @(& $git config --system --get-all safe.directory 2>$null)
if ($existing -notcontains $safe) { & $git config --system --add safe.directory $safe }

Step '3/7  Đưa bản đầu tiên lên (chạy kiểm tra màn chơi và tài khoản)'
$update = Join-Path $repo 'deploy\cap-nhat.ps1'
& powershell -NoProfile -ExecutionPolicy Bypass -File $update -Root $Root -Branch $Branch -Force
if (-not (Test-Path "$Root\site\index.html")) { throw "Chưa đưa được bản đầu tiên lên. Xem $Root\logs\cap-nhat.log" }
Ok "trang web nằm ở $Root\site"

Step "4/7  Tác vụ máy chủ web (tự chạy khi bật máy, cổng $Port)"
$common = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable `
            -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew
$system = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
$webAction = New-ScheduledTaskAction -Execute $node -Argument "`"$Root\server\serve.mjs`" $Port `"$Root\site`" `"$Root\data`"" -WorkingDirectory "$Root\server"
Register-ScheduledTask -TaskName 'DaoKhamPha-Web' -Action $webAction -Trigger (New-ScheduledTaskTrigger -AtStartup) `
  -Settings $common -Principal $system -Description 'Đảo Khám Phá - máy chủ web (sakejino.com)' -Force | Out-Null
Stop-ScheduledTask -TaskName 'DaoKhamPha-Web' -ErrorAction SilentlyContinue
Start-ScheduledTask -TaskName 'DaoKhamPha-Web'
Ok 'đã tạo tác vụ DaoKhamPha-Web'

Step "5/7  Tác vụ tự cập nhật từ GitHub (mỗi $EveryMinutes phút)"
$upAction = New-ScheduledTaskAction -Execute 'powershell.exe' `
  -Argument "-NoProfile -NonInteractive -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$update`" -Root `"$Root`" -Branch $Branch"
$every = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes $EveryMinutes)
$boot  = New-ScheduledTaskTrigger -AtStartup
$upSettings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable `
                -ExecutionTimeLimit (New-TimeSpan -Minutes 10) -MultipleInstances IgnoreNew
Register-ScheduledTask -TaskName 'DaoKhamPha-CapNhat' -Action $upAction -Trigger @($every, $boot) `
  -Settings $upSettings -Principal $system -Description 'Đảo Khám Phá - tự cập nhật từ GitHub' -Force | Out-Null
Ok 'đã tạo tác vụ DaoKhamPha-CapNhat'

Step '6/7  Kiểm tra trang chạy trên máy này'
$okWeb = $false
foreach ($i in 1..10) {
  try { $resp = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$Port/" -TimeoutSec 3; if ($resp.StatusCode -eq 200) { $okWeb = $true; break } } catch { Start-Sleep -Seconds 1 }
}
if ($okWeb) { Ok "mở thử trên mini PC: http://localhost:$Port" } else { Warn "chưa thấy trang ở cổng $Port. Mở Task Scheduler xem tác vụ DaoKhamPha-Web." }

Step '7/7  Cloudflare Tunnel -> sakejino.com'
if ($TunnelToken) {
  Install-IfMissing 'cloudflared' 'Cloudflare.cloudflared' @('C:\Program Files (x86)\cloudflared\cloudflared.exe', 'C:\Program Files\cloudflared\cloudflared.exe')
  $cf = (Get-Command cloudflared -ErrorAction SilentlyContinue).Source
  if (-not $cf) { $cf = @('C:\Program Files (x86)\cloudflared\cloudflared.exe', 'C:\Program Files\cloudflared\cloudflared.exe') | Where-Object { Test-Path $_ } | Select-Object -First 1 }
  if (Get-Service -Name cloudflared -ErrorAction SilentlyContinue) {
    Ok 'dịch vụ cloudflared đã có sẵn (muốn đổi token: cloudflared service uninstall rồi chạy lại)'
  } else {
    & $cf service install $TunnelToken
    Ok 'đã cài dịch vụ cloudflared, tự chạy khi bật máy'
  }
} else {
  Warn 'chưa có -TunnelToken: trang mới chạy trong mini PC. Làm theo deploy\HUONG-DAN.md phần Cloudflare rồi chạy lại với -TunnelToken.'
}

if ($KeepAwake) {
  powercfg /change standby-timeout-ac 0
  powercfg /change hibernate-timeout-ac 0
  Ok 'đã tắt chế độ ngủ khi cắm điện'
}

Write-Host "`nXONG! Từ giờ chỉ cần đẩy code lên GitHub (nhánh $Branch), khoảng $EveryMinutes phút sau sakejino.com tự cập nhật." -ForegroundColor Green
Write-Host "Nhật ký cập nhật: $Root\logs\cap-nhat.log"
Start-Sleep -Seconds 2
if (Test-Path $configFile) {
  $code = (Get-Content $configFile -Raw | ConvertFrom-Json).inviteCode
  Write-Host "`nMÃ MỜI tạo tài khoản gia đình: $code" -ForegroundColor Yellow
  Write-Host "(lưu trong $configFile - chỉ đưa cho người nhà, không đưa lên GitHub)"
}
Write-Host "Dữ liệu các bé và bản sao lưu hằng ngày: $Root\data"

