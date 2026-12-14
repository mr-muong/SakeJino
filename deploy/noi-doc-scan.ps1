# Đảo Khám Phá - nối trang với máy đọc đề doc-scan đã cài trên cùng máy chủ.
# Chạy một lần sau khi cài doc-scan (bước 1..5 của doc-scan), PowerShell "Run as administrator":
#   powershell -ExecutionPolicy Bypass -File C:\DaoKhamPha\repo\deploy\noi-doc-scan.ps1
# Nếu doc-scan nằm ở chỗ lạ: thêm -DocScan D:\duong-dan\doc-scan-server
#
# Việc làm: tìm file token của "sakejino" -> hỏi doc-scan có chạy không, token có đúng không ->
# ghi "docScan" vào C:\DaoKhamPha\data\config.json (giữ nguyên phần còn lại, có bản sao lưu) -> khởi động lại máy chủ web.
# Không in token ra màn hình.
param(
  [string]$Root = 'C:\DaoKhamPha',
  [string]$DocScan = '',
  [string]$Url = 'http://127.0.0.1:8847/v1',
  [string]$WebTask = 'DaoKhamPha-Web'
)
$ErrorActionPreference = 'Stop'

function Fail([string]$msg) { Write-Host "CHƯA XONG: $msg" -ForegroundColor Red; exit 1 }

# 1. token file of the caller "sakejino" (doc-scan step 3 writes <install>\data\token-sakejino.txt)
$token = $null
$places = @()
if ($DocScan) { $places += $DocScan }
$places += 'C:\doc-scan', 'C:\doc-scan-server', 'D:\doc-scan', 'D:\doc-scan-server', 'C:\Tools\doc-scan-server'
foreach ($p in $places) {
  $f = Join-Path $p 'data\token-sakejino.txt'
  if (Test-Path $f) { $token = (Resolve-Path $f).Path; break }
}
if (-not $token) {
  # look one and two folders deep on C:\ and D:\
  foreach ($drive in 'C:\', 'D:\') {
    if (-not (Test-Path $drive)) { continue }
    $hit = Get-ChildItem $drive -Directory -ErrorAction SilentlyContinue | ForEach-Object {
      foreach ($sub in @($_.FullName) + @(Get-ChildItem $_.FullName -Directory -ErrorAction SilentlyContinue | ForEach-Object FullName)) {
        $f = Join-Path $sub 'data\token-sakejino.txt'
        if (Test-Path $f) { $f }
      }
    } | Select-Object -First 1
    if ($hit) { $token = $hit; break }
  }
}
if (-not $token) { Fail "không thấy file data\token-sakejino.txt. Chạy bước 3-token.ps1 của doc-scan, hoặc thêm -DocScan <thư mục doc-scan>." }
Write-Host "File token: $token"

# 2. doc-scan answers, and the token is accepted
try { $h = Invoke-RestMethod -Uri "$Url/health" -TimeoutSec 10 }
catch { Fail "doc-scan không trả lời ở $Url. Xem status.ps1 của doc-scan (dịch vụ đã chạy chưa, bước 5-autostart.ps1)." }
Write-Host ("doc-scan đang chạy: bản {0}, chờ {1}, đang đọc {2}" -f $h.version, $h.queued, $h.running)
$key = (Get-Content $token -Raw).Trim()
try { Invoke-RestMethod -Uri "$Url/jobs" -Headers @{ Authorization = "Bearer $key" } -TimeoutSec 10 | Out-Null }
catch { Fail "doc-scan không nhận token này. Chạy lại 3-token.ps1 của doc-scan rồi chạy lại file này." }
Write-Host 'Token đúng.'

# 3. config.json: add / replace "docScan", keep everything else (UTF-8 without BOM)
$cfgFile = Join-Path $Root 'data\config.json'
if (-not (Test-Path $cfgFile)) { Fail "không thấy $cfgFile (máy chủ web đã chạy lần nào chưa?)." }
$raw = [IO.File]::ReadAllText($cfgFile).TrimStart([char]0xFEFF)
$cfg = $raw | ConvertFrom-Json
$backup = "$cfgFile.truoc-doc-scan"
if (-not (Test-Path $backup)) { Copy-Item $cfgFile $backup }
$value = [pscustomobject]@{ url = $Url; tokenFile = $token }
if ($cfg.PSObject.Properties['docScan']) { $cfg.docScan = $value } else { $cfg | Add-Member -NotePropertyName docScan -NotePropertyValue $value }
[IO.File]::WriteAllText($cfgFile, ($cfg | ConvertTo-Json -Depth 20), (New-Object Text.UTF8Encoding($false)))
$check = [IO.File]::ReadAllText($cfgFile) | ConvertFrom-Json
if ($check.docScan.url -ne $Url -or -not $check.inviteCode) { Copy-Item $backup $cfgFile -Force; Fail 'ghi config.json không đúng, đã trả lại bản cũ.' }
Write-Host "Đã ghi docScan vào $cfgFile (bản cũ: $backup)."

# 4. restart the web server so it reads the new config
if (Get-ScheduledTask -TaskName $WebTask -ErrorAction SilentlyContinue) {
  Stop-ScheduledTask -TaskName $WebTask -ErrorAction SilentlyContinue
  Start-Sleep -Seconds 2
  Start-ScheduledTask -TaskName $WebTask
  Start-Sleep -Seconds 3
  Write-Host 'Đã khởi động lại máy chủ web.'
} else {
  Write-Host "Không thấy task ${WebTask}: hãy tự khởi động lại máy chủ web." -ForegroundColor Yellow
}
Write-Host 'XONG. Vào sakejino.com bằng tài khoản quản trị -> Quản trị -> Nhập đề mới: trang sẽ không còn báo máy đọc đề chưa chạy.' -ForegroundColor Green
