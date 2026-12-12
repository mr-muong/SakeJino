# Đảo Khám Phá - tự cập nhật từ GitHub.
# Task Scheduler chạy file này mỗi 2 phút (do cai-dat.ps1 đăng ký). Có thể chạy tay để cập nhật ngay:
#   powershell -ExecutionPolicy Bypass -File C:\DaoKhamPha\repo\deploy\cap-nhat.ps1
#
# Quy trình: lấy bản mới trên GitHub -> chạy kiểm tra 20 màn -> đạt thì chép sang thư mục đang chạy.
# Kiểm tra không đạt thì GIỮ NGUYÊN bản cũ và ghi lỗi vào C:\DaoKhamPha\logs\cap-nhat.log.
param(
  [string]$Root = 'C:\DaoKhamPha',
  [string]$Branch = 'main',
  [string]$WebTask = 'DaoKhamPha-Web',
  [switch]$Force
)

$ErrorActionPreference = 'Stop'
$repo   = Join-Path $Root 'repo'
$site   = Join-Path $Root 'site'
$server = Join-Path $Root 'server'
$logs   = Join-Path $Root 'logs'
New-Item -ItemType Directory -Force -Path $site, $server, $logs | Out-Null
$log = Join-Path $logs 'cap-nhat.log'

function Write-Log([string]$msg) {
  $line = '{0}  {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $msg
  Add-Content -Path $log -Value $line -Encoding UTF8
  Write-Output $line
}

function Find-Exe([string]$name, [string[]]$fallback) {
  $cmd = Get-Command $name -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  foreach ($f in $fallback) { if (Test-Path $f) { return $f } }
  throw "Không tìm thấy $name. Hãy chạy lại deploy\cai-dat.ps1."
}

# Gọi chương trình ngoài, trả về mã thoát (không để lỗi stderr của git làm dừng script)
function Invoke-Tool([string]$exe, [string[]]$arguments) {
  $old = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
  try { $out = & $exe @arguments 2>&1 | Out-String } finally { $ErrorActionPreference = $old }
  return @{ Code = $LASTEXITCODE; Out = $out.Trim() }
}

# Không cho hai lần cập nhật chạy chồng lên nhau
$lockPath = Join-Path $Root 'cap-nhat.lock'
try { $lock = [System.IO.File]::Open($lockPath, 'OpenOrCreate', 'ReadWrite', 'None') }
catch { exit 0 }

try {
  $git  = Find-Exe 'git'  @('C:\Program Files\Git\cmd\git.exe')
  $node = Find-Exe 'node' @('C:\Program Files\nodejs\node.exe')

  $r = Invoke-Tool $git @('-C', $repo, 'fetch', '--quiet', 'origin', $Branch)
  if ($r.Code -ne 0) { Write-Log "Không kết nối được GitHub (sẽ thử lại sau): $($r.Out)"; exit 1 }

  $local  = (Invoke-Tool $git @('-C', $repo, 'rev-parse', 'HEAD')).Out
  $remote = (Invoke-Tool $git @('-C', $repo, 'rev-parse', "origin/$Branch")).Out
  $deployedFile = Join-Path $Root 'deployed.txt'
  $deployed = if (Test-Path $deployedFile) { (Get-Content $deployedFile -Raw).Trim() } else { '' }

  if (-not $Force -and $remote -eq $deployed) { exit 0 }           # đã chạy bản mới nhất
  if (-not $Force -and $local -eq $remote -and $deployed -eq "FAILED:$remote") { exit 0 }  # bản này đã kiểm tra lỗi rồi

  $short = $remote.Substring(0, 7)
  $msg = (Invoke-Tool $git @('-C', $repo, 'log', '-1', '--format=%s', "origin/$Branch")).Out
  Write-Log "Có bản mới $short : $msg"

  $r = Invoke-Tool $git @('-C', $repo, 'reset', '--hard', '--quiet', "origin/$Branch")
  if ($r.Code -ne 0) { Write-Log "LỖI git reset: $($r.Out)"; exit 1 }

  # 1) Kiểm tra mọi màn chơi trước khi đưa lên
  $r = Invoke-Tool $node @((Join-Path $repo 'tools\kiem-tra-man.mjs'))
  if ($r.Code -ne 0) {
    Write-Log "KIỂM TRA KHÔNG ĐẠT - giữ nguyên bản cũ. Chi tiết:`r`n$($r.Out)"
    Set-Content -Path $deployedFile -Value "FAILED:$remote" -Encoding ASCII
    exit 1
  }

  # 2) Chép sang thư mục đang chạy (bỏ các file chỉ dùng khi phát triển)
  $null = & robocopy $repo $site /MIR /NFL /NDL /NJH /NJS /NP /R:2 /W:1 `
            /XD .git .github .claude tools deploy node_modules `
            /XF *.md package.json package-lock.json .gitignore .gitattributes
  if ($LASTEXITCODE -ge 8) { Write-Log "LỖI chép file (robocopy mã $LASTEXITCODE)"; exit 1 }

  # 3) Đóng dấu phiên bản cho chế độ ngoại tuyến để máy của con tải lại bộ nhớ đệm mới
  $sw = Join-Path $site 'sw.js'
  if (Test-Path $sw) {
    $text = [System.IO.File]::ReadAllText($sw)
    $text = [regex]::Replace($text, "const VERSION = '[^']*';", "const VERSION = 'dkp-$short';")
    [System.IO.File]::WriteAllText($sw, $text, (New-Object System.Text.UTF8Encoding($false)))
  }

  # 4) Máy chủ web: nếu serve.mjs đổi thì cập nhật và khởi động lại
  $newServe = Join-Path $repo 'tools\serve.mjs'
  $curServe = Join-Path $server 'serve.mjs'
  $changed = -not (Test-Path $curServe) -or ((Get-FileHash $newServe).Hash -ne (Get-FileHash $curServe).Hash)
  if ($changed) {
    Copy-Item $newServe $curServe -Force
    if (Get-ScheduledTask -TaskName $WebTask -ErrorAction SilentlyContinue) {
      Stop-ScheduledTask -TaskName $WebTask -ErrorAction SilentlyContinue
      Start-Sleep -Seconds 1
      Start-ScheduledTask -TaskName $WebTask
      Write-Log 'Đã khởi động lại máy chủ web (serve.mjs thay đổi).'
    }
  }

  Set-Content -Path $deployedFile -Value $remote -Encoding ASCII
  Write-Log "ĐÃ CẬP NHẬT lên $short"
}
catch {
  Write-Log "LỖI: $($_.Exception.Message)"
  exit 1
}
finally {
  $lock.Close()
}
