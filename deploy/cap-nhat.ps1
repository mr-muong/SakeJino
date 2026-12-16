# Đảo Khám Phá - tự cập nhật từ GitHub.
# Task Scheduler chạy file này mỗi 2 phút (do cai-dat.ps1 đăng ký). Có thể chạy tay để cập nhật ngay:
#   powershell -ExecutionPolicy Bypass -File C:\DaoKhamPha\repo\deploy\cap-nhat.ps1
#
# Quy trình: lấy bản mới trên GitHub -> chạy kiểm tra màn chơi + tài khoản -> đạt thì chép sang thư mục đang chạy.
# Dữ liệu tài khoản ở $Root\data không bao giờ bị đụng tới.
# Kiểm tra không đạt thì GIỮ NGUYÊN bản cũ và ghi lỗi vào C:\DaoKhamPha\logs\cap-nhat.log.
param(
  [string]$Root = 'C:\DaoKhamPha',
  [string]$Branch = 'main',
  [string]$WebTask = 'DaoKhamPha-Web',
  [string]$DevTask = 'DaoKhamPha-Dev',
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
  if ($r.Code -eq 0) { $r = Invoke-Tool $node @((Join-Path $repo 'tools\kiem-tra-api.mjs')) }
  # ... and run the server the way this machine does (server, site and data in separate folders)
  if ($r.Code -eq 0 -and (Test-Path (Join-Path $repo 'tools\kiem-tra-trien-khai.mjs'))) { $r = Invoke-Tool $node @((Join-Path $repo 'tools\kiem-tra-trien-khai.mjs')) }
  if ($r.Code -ne 0) {
    Write-Log "KIỂM TRA KHÔNG ĐẠT - giữ nguyên bản cũ. Chi tiết:`r`n$($r.Out)"
    Set-Content -Path $deployedFile -Value "FAILED:$remote" -Encoding ASCII
    exit 1
  }

  # 2) Chép sang thư mục đang chạy (bỏ các file chỉ dùng khi phát triển)
  $null = & robocopy $repo $site /MIR /NFL /NDL /NJH /NJS /NP /R:2 /W:1 `
            /XD .git .github .claude tools deploy server data node_modules `
            /XF *.md package.json package-lock.json .gitignore .gitattributes
  if ($LASTEXITCODE -ge 8) { Write-Log "LỖI chép file (robocopy mã $LASTEXITCODE)"; exit 1 }

  # 3) Đóng dấu phiên bản cho chế độ ngoại tuyến để máy của con tải lại bộ nhớ đệm mới
  $sw = Join-Path $site 'sw.js'
  if (Test-Path $sw) {
    $text = [System.IO.File]::ReadAllText($sw)
    $text = [regex]::Replace($text, "const VERSION = '[^']*';", "const VERSION = 'dkp-$short';")
    [System.IO.File]::WriteAllText($sw, $text, (New-Object System.Text.UTF8Encoding($false)))
  }

  # 4) Máy chủ web: nếu mã trong thư mục server (.mjs, và tts-worker.py của giọng đọc) đổi thì chép sang và khởi động lại
  $changed = $false
  foreach ($f in Get-ChildItem (Join-Path $repo 'server\*') -Include *.mjs, *.py) {
    $cur = Join-Path $server $f.Name
    if (-not (Test-Path $cur) -or ((Get-FileHash $f.FullName).Hash -ne (Get-FileHash $cur).Hash)) {
      Copy-Item $f.FullName $cur -Force
      $changed = $true
    }
  }
  # ... and the ready-made courses (server\mau\*.json), which the server reads from the folder next to it
  $mauSrc = Join-Path $repo 'server\mau'
  if (Test-Path $mauSrc) {
    $null = & robocopy $mauSrc (Join-Path $server 'mau') /MIR /NFL /NDL /NJH /NJS /NP /R:2 /W:1
    if ($LASTEXITCODE -ge 8) { Write-Log "LỖI chép khung mẫu (robocopy mã $LASTEXITCODE)" }
    elseif ($LASTEXITCODE -ge 1) { $changed = $true }   # templates are read once: restart to pick up new ones
  }
  # ... the online voice (HoaiMy, Jenny) needs the Python package edge-tts next to Piper: install it once
  $venvPy = Join-Path $Root 'tts\.venv\Scripts\python.exe'
  if ((Test-Path $venvPy) -and -not (Test-Path (Join-Path $Root 'tts\.venv\Lib\site-packages\edge_tts'))) {
    $null = & $venvPy -m pip install --quiet edge-tts 2>&1
    if ($LASTEXITCODE -eq 0) { Write-Log 'Đã cài gói edge-tts (giọng HoaiMy / Jenny).'; $changed = $true }
    else { Write-Log 'Chưa cài được gói edge-tts (sẽ thử lại lần cập nhật sau); máy chủ vẫn đọc bằng Piper.' }
  }
  # ... and the LAN station (deploy\tram-lan.mjs, installed by cai-tram-lan.ps1): copy a new one; the station stops by
  # itself when it is idle and its task starts the new one within 5 minutes
  $tramDir = Join-Path $Root 'tram'
  $tramNew = Join-Path $repo 'deploy\tram-lan.mjs'
  if ((Test-Path $tramDir) -and (Test-Path $tramNew)) {
    $tramCur = Join-Path $tramDir 'tram-lan.mjs'
    if (-not (Test-Path $tramCur) -or ((Get-FileHash $tramNew).Hash -ne (Get-FileHash $tramCur).Hash)) {
      Copy-Item $tramNew $tramCur -Force
      Write-Log 'Đã chép bản Trạm LAN mới (trạm tự chạy lại trong vài phút).'
    }
  }
  if ($changed) {
    if (Get-ScheduledTask -TaskName $WebTask -ErrorAction SilentlyContinue) {
      Stop-ScheduledTask -TaskName $WebTask -ErrorAction SilentlyContinue
      Start-Sleep -Seconds 1
      Start-ScheduledTask -TaskName $WebTask
      Write-Log 'Đã khởi động lại máy chủ web (mã máy chủ thay đổi).'
    }
    # ... and the test copy (dev.sakejino.com, cai-ban-thu.ps1): same code, its own data
    if (Get-ScheduledTask -TaskName $DevTask -ErrorAction SilentlyContinue) {
      Stop-ScheduledTask -TaskName $DevTask -ErrorAction SilentlyContinue
      Start-Sleep -Seconds 1
      Start-ScheduledTask -TaskName $DevTask
      Write-Log 'Đã khởi động lại bản thử.'
    }
  }

  Set-Content -Path $deployedFile -Value $remote -Encoding ASCII
  Write-Log "ĐÃ CẬP NHẬT lên $short"

  # 5) Giọng đọc làm sẵn: máy chủ tạo trước giọng HoaiMy / Jenny cho mọi câu của các bài (chỉ câu còn thiếu), chạy nền,
  #    nhật ký ở logs\tao-giong.log. Không chạy hai lần cùng lúc.
  $tool = Join-Path $repo 'tools\tao-giong.mjs'
  if ((Test-Path $tool) -and (Test-Path (Join-Path $Root 'tts\.venv\Lib\site-packages\edge_tts'))) {
    $running = Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -like '*tao-giong.mjs*' }
    if (-not $running) {
      $out = Join-Path $logs 'tao-giong.log'
      Start-Process -FilePath $node -ArgumentList @("`"$tool`"", '--data', "`"$(Join-Path $Root 'data')`"") -WindowStyle Hidden -RedirectStandardOutput $out -RedirectStandardError (Join-Path $logs 'tao-giong-loi.log')
      Write-Log 'Đang tạo sẵn giọng đọc cho các bài (chạy nền, xem logs\tao-giong.log).'
    }
  }
}
catch {
  Write-Log "LỖI: $($_.Exception.Message)"
  exit 1
}
finally {
  $lock.Close()
}
