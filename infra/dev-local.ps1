<#
.SYNOPSIS
  Chay toan bo he thong Tram Thuoc Xa Nha tren Windows khong can Docker.
  Gom: PostgreSQL 16 nhung (5434), kho S3 gia lap cho anh don (9000),
  AI FastAPI (8000), Backend Spring Boot (8080), seed danh muc DAV that,
  va Frontend Next.js (3000).

.EXAMPLE
  .\infra\dev-local.ps1
  .\infra\dev-local.ps1 -Stop
  .\infra\dev-local.ps1 -Rebuild
  .\infra\dev-local.ps1 -SkipSeed -SkipFrontend
#>
[CmdletBinding()]
param(
  [switch]$Stop,
  [switch]$Rebuild,
  [switch]$SkipSeed,
  [switch]$SkipFrontend
)

$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
$stateDir = Join-Path $env:TEMP 'health-dev-local'
$logDir = Join-Path $stateDir 'logs'
$pidsFile = Join-Path $stateDir 'pids.json'
$pgBase = Join-Path $env:TEMP 'health-postgres16'
$pgBin = Join-Path $pgBase 'node_modules\@embedded-postgres\windows-x64\native\bin'
$pgDevData = Join-Path $pgBase 'dev-data'
$pgPassFile = Join-Path $stateDir 'dev-password'
$s3PassFile = Join-Path $stateDir 's3-password'
$motoExe = Join-Path $env:TEMP 'health-s3-test-venv\Scripts\moto_server.exe'
$uvicornExe = Join-Path $repoRoot 'ai\.venv\Scripts\uvicorn.exe'

$pgPort = 5434
$s3Port = 9000
$aiPort = 8000
$bePort = 8080
$fePort = 3000
$dbName = 'postgres'
$dbUser = 'tram_thuoc'
$s3Bucket = 'don-thuoc'

$jdkDir = $null
$jdkSearchRoot = Join-Path $env:TEMP 'health-jdk21'
if (Test-Path $jdkSearchRoot) {
  $jdkCandidate = Get-ChildItem $jdkSearchRoot -Directory -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($jdkCandidate -and (Test-Path (Join-Path $jdkCandidate.FullName 'bin\java.exe'))) {
    $jdkDir = $jdkCandidate.FullName
  }
}
if (-not $jdkDir -and $env:JAVA_HOME -and (Test-Path (Join-Path $env:JAVA_HOME 'bin\java.exe'))) {
  $jdkDir = $env:JAVA_HOME
}

function Test-PortListening([int]$Port) {
  $conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
  return ($null -ne $conn)
}

function Wait-Port([int]$Port, [int]$TimeoutSeconds = 30) {
  $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
  while ((Get-Date) -lt $deadline) {
    if (Test-PortListening $Port) { return $true }
    Start-Sleep -Milliseconds 400
  }
  return $false
}

function Wait-HttpOk([string]$Url, [int]$TimeoutSeconds = 30) {
  $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
  while ((Get-Date) -lt $deadline) {
    try {
      $resp = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 2
      if ($resp.StatusCode -ge 200 -and $resp.StatusCode -lt 300) {
        return $true
      }
    } catch {
      Start-Sleep -Milliseconds 500
    }
  }
  return $false
}

function Get-OrCreateSecret([string]$Path) {
  if (-not (Test-Path $Path)) {
    $parent = Split-Path -Parent $Path
    if (-not (Test-Path $parent)) { New-Item -ItemType Directory -Force -Path $parent | Out-Null }
    $val = [guid]::NewGuid().ToString('N')
    [System.IO.File]::WriteAllText($Path, $val, [System.Text.Encoding]::ASCII)
  }
  return ([System.IO.File]::ReadAllText($Path, [System.Text.Encoding]::ASCII)).Trim()
}

function Load-Pids {
  $map = @{}
  if (Test-Path $pidsFile) {
    try {
      $obj = Get-Content -Path $pidsFile -Raw | ConvertFrom-Json
      if ($null -ne $obj) {
        foreach ($prop in $obj.PSObject.Properties) {
          if ($null -ne $prop.Value) {
            $map[$prop.Name] = [int]$prop.Value
          }
        }
      }
    } catch {
      return @{}
    }
  }
  return $map
}

function Save-Pids([hashtable]$Map) {
  if (-not (Test-Path $stateDir)) { New-Item -ItemType Directory -Force -Path $stateDir | Out-Null }
  $json = $Map | ConvertTo-Json
  [System.IO.File]::WriteAllText($pidsFile, $json, (New-Object System.Text.UTF8Encoding($false)))
}

function Show-Tail([string]$Label, [string]$Path, [int]$Lines = 40) {
  if (Test-Path $Path) {
    Write-Host "--- $Label ($Path) ---" -ForegroundColor Yellow
    Get-Content -Path $Path -Tail $Lines | ForEach-Object { Write-Host $_ }
  }
}

# ---------------- Che do dung (-Stop) ----------------
if ($Stop) {
  Write-Host 'Dang dung cac dich vu local cua Tram Thuoc Xa Nha...' -ForegroundColor Cyan
  $pids = Load-Pids
  foreach ($svc in @('frontend', 'backend', 'ai', 's3')) {
    if ($pids.ContainsKey($svc)) {
      $procId = $pids[$svc]
      $proc = Get-Process -Id $procId -ErrorAction SilentlyContinue
      if ($null -ne $proc) {
        Write-Host "  - Dung $svc (PID $procId)"
        Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
      }
    }
  }
  $postmasterPid = Join-Path $pgDevData 'postmaster.pid'
  $pgCtl = Join-Path $pgBin 'pg_ctl.exe'
  if ((Test-Path $postmasterPid) -and (Test-Path $pgCtl) -and (Test-PortListening $pgPort)) {
    Write-Host '  - Dung PostgreSQL 16 nhung (5434)'
    Start-Process -FilePath $pgCtl -ArgumentList @('-D', $pgDevData, 'stop', '-m', 'fast') `
      -WindowStyle Hidden -Wait | Out-Null
    $deadline = (Get-Date).AddSeconds(5)
    while ((Get-Date) -lt $deadline -and (Test-PortListening $pgPort)) {
      Start-Sleep -Milliseconds 300
    }
  }
  if ((Test-PortListening $pgPort) -and $pids.ContainsKey('postgres')) {
    $pgProcId = $pids['postgres']
    Stop-Process -Id $pgProcId -Force -ErrorAction SilentlyContinue
  }
  if (Test-Path $pidsFile) {
    Remove-Item -Path $pidsFile -Force -ErrorAction SilentlyContinue
  }

  Write-Host 'Da dung xong cac tien trinh do script nay khoi tao.' -ForegroundColor Green
  exit 0
}

# ---------------- Kiem tra dieu kien can ----------------
New-Item -ItemType Directory -Force -Path $stateDir | Out-Null
New-Item -ItemType Directory -Force -Path $logDir | Out-Null

$pgCtlExe = Join-Path $pgBin 'pg_ctl.exe'
$initDbExe = Join-Path $pgBin 'initdb.exe'
$postgresExe = Join-Path $pgBin 'postgres.exe'
if (-not $jdkDir -or -not (Test-Path (Join-Path $jdkDir 'bin\java.exe'))) {
  Write-Error "Khong tim thay JDK 21 tai $jdkSearchRoot hoac JAVA_HOME. Vui long cai JDK 21 roi chay lai."
  exit 1
}
if (-not (Test-Path $pgCtlExe) -or -not (Test-Path $initDbExe) -or -not (Test-Path $postgresExe)) {
  Write-Error "Khong tim thay PostgreSQL 16 nhung tai $pgBin."
  exit 1
}

$env:JAVA_HOME = $jdkDir
$javaExe = Join-Path $jdkDir 'bin\java.exe'
$pids = Load-Pids

Write-Host '=== Khoi chay he thong Tram Thuoc Xa Nha (local, khong Docker) ===' -ForegroundColor Cyan

# ---------------- 1. PostgreSQL 16 (5434) ----------------
$pgPass = Get-OrCreateSecret $pgPassFile
if (-not (Test-Path $pgDevData)) {
  Write-Host "[1/6] Khoi tao du lieu PostgreSQL 16 tai $pgDevData..."
  $initOut = Join-Path $logDir 'initdb.out.log'
  $initErr = Join-Path $logDir 'initdb.err.log'
  $initProc = Start-Process -FilePath $initDbExe `
    -ArgumentList @('-D', $pgDevData, '-U', $dbUser, '-A', 'scram-sha-256', "--pwfile=$pgPassFile", '--locale=C', '-E', 'UTF8') `
    -WindowStyle Hidden -PassThru -Wait -RedirectStandardOutput $initOut -RedirectStandardError $initErr
  if ($initProc.ExitCode -ne 0) {
    Show-Tail 'initdb stderr' $initErr 30
    Show-Tail 'initdb stdout' $initOut 30
    Write-Error "initdb.exe that bai (exit code $($initProc.ExitCode))."
    exit 1
  }
}

if (Test-PortListening $pgPort) {
  Write-Host "[1/6] PostgreSQL 16 da chay san tren 127.0.0.1:$pgPort"
} else {
  $pmPidPath = Join-Path $pgDevData 'postmaster.pid'
  if (Test-Path $pmPidPath) {
    Remove-Item -Path $pmPidPath -Force -ErrorAction SilentlyContinue
  }
  Write-Host "[1/6] Dang bat PostgreSQL 16 tren 127.0.0.1:$pgPort..."
  $pgOut = Join-Path $logDir 'postgres.out.log'
  $pgErr = Join-Path $logDir 'postgres.err.log'
  $pgProc = Start-Process -FilePath $postgresExe `
    -ArgumentList @('-D', $pgDevData, '-h', '127.0.0.1', '-p', "$pgPort") `
    -WindowStyle Hidden -PassThru -RedirectStandardOutput $pgOut -RedirectStandardError $pgErr
  $pids['postgres'] = $pgProc.Id
  Save-Pids $pids
  if (-not (Wait-Port $pgPort 20)) {
    Show-Tail 'PostgreSQL stderr' $pgErr 40
    Show-Tail 'PostgreSQL stdout' $pgOut 40
    Write-Error "PostgreSQL 16 khong mo cong $pgPort trong 20 giay."
    exit 1
  }
}

# ---------------- 2. S3 mock cho anh don (9000, tuy chon) ----------------
$s3Ready = $false
if (Test-Path $motoExe) {
  if (Test-PortListening $s3Port) {
    Write-Host "[2/6] Kho S3 gia lap da chay san tren 127.0.0.1:$s3Port"
    $s3Ready = $true
  } else {
    Write-Host "[2/6] Dang bat kho S3 gia lap (moto_server) tren 127.0.0.1:$s3Port..."
    $s3Out = Join-Path $logDir 's3.out.log'
    $s3Err = Join-Path $logDir 's3.err.log'
    $s3Proc = Start-Process -FilePath $motoExe -ArgumentList @('-H', '127.0.0.1', '-p', "$s3Port") `
      -WindowStyle Hidden -PassThru -RedirectStandardOutput $s3Out -RedirectStandardError $s3Err
    $pids['s3'] = $s3Proc.Id
    Save-Pids $pids
    if (Wait-Port $s3Port 15) {
      $s3Ready = $true
    } else {
      Write-Warning 'Kho S3 gia lap khong len kip trong 15 giay; tam bo qua tai anh don.'
      Show-Tail 'S3 stderr' $s3Err 20
    }
  }
  if ($s3Ready) {
    try {
      Invoke-WebRequest -Method Put -Uri "http://127.0.0.1:$s3Port/$s3Bucket" -UseBasicParsing -TimeoutSec 3 | Out-Null
    } catch {
      $statusCode = $null
      if ($_.Exception.Response) {
        $statusCode = [int]$_.Exception.Response.StatusCode
      }
      if ($statusCode -ne 409) {
        Write-Warning "Khong dam bao duoc bucket $s3Bucket (HTTP $statusCode)."
      }
    }
  }
} else {
  Write-Host '[2/6] Khong co moto_server — chuc nang tai anh don se tam chua kha dung (cac luong khac van chay binh thuong).' -ForegroundColor Yellow
}

# ---------------- 3. AI FastAPI (8000) ----------------
$aiRunning = $false
if (Test-Path $uvicornExe) {
  if (Test-PortListening $aiPort) {
    Write-Host "[3/6] Dich vu AI FastAPI da chay san tren 127.0.0.1:$aiPort"
    $aiRunning = $true
  } else {
    Write-Host "[3/6] Dang bat AI FastAPI tren 127.0.0.1:$aiPort..."
    $aiOut = Join-Path $logDir 'ai.out.log'
    $aiErr = Join-Path $logDir 'ai.err.log'
    $aiProc = Start-Process -FilePath $uvicornExe `
      -ArgumentList @('app.nha_thuoc:app', '--host', '127.0.0.1', '--port', "$aiPort") `
      -WorkingDirectory (Join-Path $repoRoot 'ai') `
      -WindowStyle Hidden -PassThru -RedirectStandardOutput $aiOut -RedirectStandardError $aiErr
    $pids['ai'] = $aiProc.Id
    Save-Pids $pids
    if (Wait-HttpOk "http://127.0.0.1:$aiPort/health" 20) {
      $aiRunning = $true
    } else {
      Write-Warning 'AI FastAPI chua phan hoi /health; backend van chay va se fallback sang chuyen duoc si.'
      Show-Tail 'AI stderr' $aiErr 20
    }
  }
} else {
  Write-Host '[3/6] Khong co ai\.venv — backend se fallback sang chuyen duoc si.' -ForegroundColor Yellow
}

# ---------------- 4. Backend Spring Boot (8080) ----------------
$backendDir = Join-Path $repoRoot 'backend'
$appJar = Join-Path $backendDir 'target\app.jar'
$needsBuild = $Rebuild -or (-not (Test-Path $appJar))
if (-not $needsBuild) {
  $jarTime = (Get-Item $appJar).LastWriteTimeUtc
  $newerSrc = Get-ChildItem (Join-Path $backendDir 'src') -Recurse -File -ErrorAction SilentlyContinue |
    Where-Object { $_.LastWriteTimeUtc -gt $jarTime } | Select-Object -First 1
  if ($newerSrc) { $needsBuild = $true }
}

if ($needsBuild) {
  Write-Host '[4/6] Dang build backend Spring Boot (target\app.jar)...'
  Push-Location $backendDir
  try {
    & .\mvnw.cmd -B -ntp -DskipTests package
    if ($LASTEXITCODE -ne 0) {
      Write-Error "Build backend that bai (exit code $LASTEXITCODE)."
      exit 1
    }
  } finally {
    Pop-Location
  }
}

$beRunning = $false
if (Test-PortListening $bePort) {
  Write-Host "[4/6] Backend Spring Boot da chay san tren cong $bePort"
  $beRunning = $true
} else {
  Write-Host "[4/6] Dang bat Backend Spring Boot tren cong $bePort..."
  $beOut = Join-Path $logDir 'backend.out.log'
  $beErr = Join-Path $logDir 'backend.err.log'

  $env:DB_URL = "jdbc:postgresql://127.0.0.1:$pgPort/$dbName"
  $env:DB_USER = $dbUser
  $env:DB_PASSWORD = $pgPass
  $env:INTAKE_URL = "http://127.0.0.1:$aiPort"
  if ($s3Ready) {
    $env:PRESCRIPTION_STORAGE_URL = "http://127.0.0.1:$s3Port"
    $env:PRESCRIPTION_STORAGE_USER = $dbUser
    $env:PRESCRIPTION_STORAGE_PASSWORD = Get-OrCreateSecret $s3PassFile
    $env:PRESCRIPTION_STORAGE_BUCKET = $s3Bucket
  } else {
    Remove-Item Env:PRESCRIPTION_STORAGE_URL -ErrorAction SilentlyContinue
    Remove-Item Env:PRESCRIPTION_STORAGE_USER -ErrorAction SilentlyContinue
    Remove-Item Env:PRESCRIPTION_STORAGE_PASSWORD -ErrorAction SilentlyContinue
    Remove-Item Env:PRESCRIPTION_STORAGE_BUCKET -ErrorAction SilentlyContinue
  }

  $beProc = Start-Process -FilePath $javaExe -ArgumentList @('-jar', $appJar) `
    -WorkingDirectory $backendDir `
    -WindowStyle Hidden -PassThru -RedirectStandardOutput $beOut -RedirectStandardError $beErr
  $pids['backend'] = $beProc.Id
  Save-Pids $pids

  if (Wait-HttpOk "http://127.0.0.1:$bePort/api/v1/health" 60) {
    $beRunning = $true
  } else {
    Show-Tail 'Backend stderr' $beErr 40
    Show-Tail 'Backend stdout' $beOut 40
    Write-Error "Backend Spring Boot khong san sang tai http://127.0.0.1:$bePort/api/v1/health trong 60 giay."
    exit 1
  }
}

# ---------------- 5. Nap du lieu thuoc DAV (idempotent) ----------------
$davSummary = 'Da bo qua (-SkipSeed)'
if (-not $SkipSeed) {
  $pgJarItem = Get-ChildItem (Join-Path $env:USERPROFILE '.m2\repository\org\postgresql\postgresql') `
    -Filter 'postgresql-*.jar' -Recurse -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1
  if (-not $pgJarItem) {
    Write-Error 'Khong tim thay PostgreSQL JDBC jar trong .m2 repository.'
    exit 1
  }

  $seedJavaPath = Join-Path $stateDir 'SeedSql.java'
  $seedJavaCode = @'
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;

public class SeedSql {
  public static void main(String[] args) throws Exception {
    if (args.length < 3) {
      throw new IllegalArgumentException("Usage: SeedSql <jdbcUrl> <user> <sqlFile1> [sqlFile2...]");
    }
    String url = args[0];
    String user = args[1];
    String pass = System.getenv("SEED_DB_PASSWORD");
    if (pass == null || pass.isEmpty()) {
      throw new IllegalStateException("SEED_DB_PASSWORD is missing");
    }
    try (Connection conn = DriverManager.getConnection(url, user, pass);
         Statement st = conn.createStatement()) {
      for (int i = 2; i < args.length; i++) {
        String sql = Files.readString(Path.of(args[i]), StandardCharsets.UTF_8);
        st.execute(sql);
      }
      try (ResultSet rs = st.executeQuery(
          "SELECT (SELECT count(*) FROM hoat_chat), " +
          "(SELECT count(*) FROM thuoc), " +
          "(SELECT count(*) FROM nha_thuoc), " +
          "(SELECT count(*) FROM ton_kho)")) {
        if (rs.next()) {
          System.out.printf("hoat_chat=%d, thuoc=%d, nha_thuoc=%d, ton_kho=%d%n",
              rs.getLong(1), rs.getLong(2), rs.getLong(3), rs.getLong(4));
        }
      }
    }
  }
}
'@
  [System.IO.File]::WriteAllText($seedJavaPath, $seedJavaCode, (New-Object System.Text.UTF8Encoding($false)))

  Write-Host '[5/6] Dang nap danh muc thuoc DAV va du lieu chi nhanh mau (idempotent)...'
  $env:SEED_DB_PASSWORD = $pgPass
  try {
    $seedOut = & $javaExe -cp $pgJarItem.FullName $seedJavaPath `
      "jdbc:postgresql://127.0.0.1:$pgPort/$dbName" $dbUser `
      (Join-Path $repoRoot 'data\dav\import-dav.sql') `
      (Join-Path $repoRoot 'data\dav\seed-dev-branches.sql')
    if ($LASTEXITCODE -ne 0) {
      Write-Error "Nap du lieu DAV that bai (exit code $LASTEXITCODE)."
      exit 1
    }
    $davSummary = ($seedOut | Out-String).Trim()
    Write-Host "  -> $davSummary"
  } finally {
    Remove-Item Env:SEED_DB_PASSWORD -ErrorAction SilentlyContinue
  }
} else {
  Write-Host '[5/6] Bo qua nap du lieu DAV (-SkipSeed).'
}

# ---------------- 6. Frontend Next.js (3000) ----------------
$feStatus = 'Da bo qua (-SkipFrontend)'
if (-not $SkipFrontend) {
  if (Test-PortListening $fePort) {
    $feStatus = "Dang chay san (http://localhost:$fePort)"
    Write-Host "[6/6] Frontend da chay san tren http://localhost:$fePort (giu nguyen tien trinh hien co)."
  } else {
    Write-Host "[6/6] Dang bat Frontend Next.js tren http://localhost:$fePort..."
    $nextBin = Join-Path $repoRoot 'frontend\node_modules\next\dist\bin\next'
    $feOut = Join-Path $logDir 'frontend.out.log'
    $feErr = Join-Path $logDir 'frontend.err.log'
    $feProc = Start-Process -FilePath 'node.exe' -ArgumentList @($nextBin, 'dev', '--port', "$fePort") `
      -WorkingDirectory (Join-Path $repoRoot 'frontend') `
      -WindowStyle Hidden -PassThru -RedirectStandardOutput $feOut -RedirectStandardError $feErr
    $pids['frontend'] = $feProc.Id
    Save-Pids $pids
    if (Wait-HttpOk "http://localhost:$fePort/" 45) {
      $feStatus = "OK (http://localhost:$fePort)"
    } else {
      Show-Tail 'Frontend stderr' $feErr 30
      Show-Tail 'Frontend stdout' $feOut 30
      Write-Error "Frontend khong phan hoi tai http://localhost:$fePort/ trong 45 giay."
      exit 1
    }
  }
} else {
  Write-Host '[6/6] Bo qua Frontend (-SkipFrontend).'
}

Save-Pids $pids

Write-Host ''
Write-Host '=== HE THONG SAN SANG ===' -ForegroundColor Green
Write-Host ("  PostgreSQL 16 : 127.0.0.1:{0} (db={1}, user={2})" -f $pgPort, $dbName, $dbUser)
Write-Host ("  S3 Mock       : {0}" -f $(if ($s3Ready) { "http://127.0.0.1:$s3Port (bucket=$s3Bucket)" } else { 'Khong bat' }))
Write-Host ("  AI FastAPI    : {0}" -f $(if ($aiRunning) { "http://127.0.0.1:$aiPort/health" } else { 'Khong bat (fallback chuyen duoc si)' }))
Write-Host ("  Backend API   : {0}" -f $(if ($beRunning) { "http://localhost:$bePort/api/v1/health" } else { 'Khong bat' }))
Write-Host ("  Du lieu DAV   : {0}" -f $davSummary)
Write-Host ("  Frontend Web  : {0}" -f $feStatus)
Write-Host ("  Logs          : {0}" -f $logDir)
Write-Host '  Dung he thong : .\infra\dev-local.ps1 -Stop'
