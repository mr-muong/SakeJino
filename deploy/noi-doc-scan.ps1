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
#    [IO.Path] instead of Join-Path: Join-Path fails on a drive this PC does not have
function Find-Token([string]$dir) {
  if (-not $dir) { return $null }
  $dir = $dir.Trim().Trim('"').TrimEnd('\')
  foreach ($f in @("$dir\data\token-sakejino.txt", "$dir\token-sakejino.txt")) {
    try { if ([IO.File]::Exists($f)) { return $f } } catch { }   # a bad path (other programs' command lines) is just not it
  }
  return $null
}
$token = $null
if ($DocScan) { $token = Find-Token $DocScan }
# the running doc-scan service: its command line has "--data <folder>" (the token sits in that folder)
if (-not $token) {
  foreach ($proc in @(Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -match 'scan\.py|start_server|doc-scan' })) {
    $cl = [string]$proc.CommandLine
    if ($cl -match '--data\s+"([^"]+)"' -or $cl -match '--data\s+(\S+)' -or $cl -match '-Data\s+"([^"]+)"' -or $cl -match '-Data\s+(\S+)') {
      $token = Find-Token $Matches[1]; if ($token) { break }
    }
    if ($cl -match '([A-Za-z]:\\[^"]*?)\\app\\') { $token = Find-Token $Matches[1]; if ($token) { break } }
  }
}
$drives = @(Get-PSDrive -PSProvider FileSystem -ErrorAction SilentlyContinue | ForEach-Object Root)
if (-not $token) {
  foreach ($d in $drives) {
    foreach ($name in 'doc-scan', 'doc-scan-server', 'Tools\doc-scan-server', 'doc-scan-data') {
      $token = Find-Token ([IO.Path]::Combine($d, $name)); if ($token) { break }
    }
    if ($token) { break }
  }
}
if (-not $token) {
  # look one and two folders deep on every drive, then in the user folders (Desktop, Downloads, Documents)
  $roots = @($drives) + @(Get-ChildItem 'C:\Users' -Directory -ErrorAction SilentlyContinue | ForEach-Object { foreach ($s in 'Desktop', 'Downloads', 'Documents') { [IO.Path]::Combine($_.FullName, $s) } })
  foreach ($r in $roots) {
    if (-not [IO.Directory]::Exists($r)) { continue }
    foreach ($a in @(Get-ChildItem $r -Directory -ErrorAction SilentlyContinue)) {
      $token = Find-Token $a.FullName; if ($token) { break }
      foreach ($b in @(Get-ChildItem $a.FullName -Directory -ErrorAction SilentlyContinue)) { $token = Find-Token $b.FullName; if ($token) { break } }
      if ($token) { break }
    }
    if ($token) { break }
  }
}
if (-not $token) { Fail "không thấy file token-sakejino.txt. Chạy bước 3-token.ps1 của doc-scan, hoặc thêm -DocScan <thư mục doc-scan>." }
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
