<#
.SYNOPSIS
  Nap du lieu demo vao he thong dang chay bang Docker Compose tren may nay:
  danh muc thuoc DAV, ba chi nhanh, bon tai khoan mau va quyen chi nhanh cua duoc si.
  Chay lai nhieu lan khong tao trung. Chi chay voi localhost.

.DESCRIPTION
  Mat khau lay theo thu tu: bien moi truong, tep .env, hoi khi chay.
  DEMO_CUSTOMER_PASSWORD, DEMO_PHARMACIST_PASSWORD, DEMO_DOCTOR_PASSWORD, DEMO_ADMIN_PASSWORD

.PARAMETER ApiUrl
  Goc dia chi, khong kem /api/v1. Mac dinh la trang web: http://localhost:<FRONTEND_PORT>.

.PARAMETER Project
  Ten project Docker Compose dang chay CSDL cua API do.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\infra\seed-demo.ps1
  powershell -ExecutionPolicy Bypass -File .\infra\seed-demo.ps1 -ApiUrl http://localhost:8080
#>
[CmdletBinding()]
param(
  [string]$ApiUrl,
  [string]$Project = 'tram-thuoc-xa-nha'
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $repoRoot '.env'
$composeFile = Join-Path $PSScriptRoot 'compose.yml'

function Get-Setting([string]$Name) {
  $value = [Environment]::GetEnvironmentVariable($Name)
  if ($value) { return $value }
  $line = Get-Content -LiteralPath $envFile -Encoding UTF8 |
    Where-Object { $_ -match "^\s*$Name\s*=" } | Select-Object -Last 1
  if (-not $line) { return '' }
  $value = $line.Substring($line.IndexOf('=') + 1).Trim()
  if ($value -match '^"(.*)"$' -or $value -match "^'(.*)'$") { $value = $Matches[1] }
  return $value
}

function Get-DemoPassword([string]$Name, [string]$Email) {
  $value = Get-Setting $Name
  if (-not $value) {
    try { $secure = Read-Host "Mat khau cho $Email ($Name)" -AsSecureString }
    catch { throw "Thieu $Name. Dien vao .env hoac chay trong cua so PowerShell de nhap." }
    $value = (New-Object Net.NetworkCredential('', $secure)).Password
  }
  if ($value.Length -lt 8 -or [Text.Encoding]::UTF8.GetByteCount($value) -gt 72) {
    throw "$Name phai dai tu 8 ky tu va khong qua 72 byte."
  }
  return $value
}

# Tra ve Status va Body. Khong in noi dung gui di vi co mat khau.
function Invoke-Api([string]$Method, [string]$Path, $Body) {
  $request = @{ Method = $Method; Uri = "$api$Path"; TimeoutSec = 30; MaximumRedirection = 0; UseBasicParsing = $true }
  if ($Body) {
    $request.ContentType = 'application/json; charset=utf-8'
    $request.Body = [Text.Encoding]::UTF8.GetBytes(($Body | ConvertTo-Json -Compress))
  }
  try {
    $response = Invoke-WebRequest @request
    $json = $null
    if ($response.Content) { $json = $response.Content | ConvertFrom-Json }
    return [pscustomobject]@{ Status = [int]$response.StatusCode; Body = $json }
  } catch {
    $failed = $_.Exception.PSObject.Properties['Response']
    if ($failed -and $failed.Value) {
      return [pscustomobject]@{ Status = [int]$failed.Value.StatusCode; Body = $null }
    }
    throw "Khong goi duoc $api. Backend da chay chua? $($_.Exception.Message)"
  }
}

function Invoke-Compose {
  & docker compose -p $Project --env-file $envFile -f $composeFile @args
  if ($LASTEXITCODE -ne 0) { throw "Lenh docker compose $($args[0]) that bai voi project $Project." }
}

# Chep tep vao container roi chay psql -f: PowerShell khong co '<', con noi ong lam hong dau tieng Viet.
function Invoke-SqlFile([string]$File, [string[]]$Variables = @()) {
  $target = "/tmp/seed-demo-$([guid]::NewGuid().ToString('N')).sql"
  $vars = ($Variables | ForEach-Object { "-v $_" }) -join ' '
  try {
    Invoke-Compose cp $File "postgres:$target" | Out-Null
    Invoke-Compose exec -T -e PGCLIENTENCODING=UTF8 postgres sh -c "exec psql -X -q -At -v ON_ERROR_STOP=1 $vars -U `$POSTGRES_USER -d `$POSTGRES_DB -f $target"
  } finally {
    & docker compose -p $Project --env-file $envFile -f $composeFile exec -T postgres rm -f $target
  }
}

# --- Chi localhost ---
if (-not (Test-Path -LiteralPath $envFile)) { throw 'Chua co tep .env o goc repo. Chep tu .env.example.' }
if (-not $ApiUrl) {
  $port = Get-Setting 'FRONTEND_PORT'
  if (-not $port) { $port = '3000' }
  $ApiUrl = "http://localhost:$port"
}
$uri = $null
if (-not [Uri]::TryCreate($ApiUrl, [UriKind]::Absolute, [ref]$uri) -or
    $uri.Scheme -notin 'http', 'https' -or $uri.UserInfo -or $uri.AbsolutePath -ne '/' -or
    $uri.Host -notin 'localhost', '127.0.0.1', '[::1]') {
  throw 'Chi chay voi localhost. ApiUrl co dang http://localhost:<cong>, khong kem /api/v1.'
}
$api = "$($uri.Scheme)://$($uri.Authority)/api/v1"
[Net.WebRequest]::DefaultWebProxy = New-Object Net.WebProxy   # khong dua mat khau qua proxy

$dockerHost = $env:DOCKER_HOST
if ($env:DOCKER_CONTEXT -or -not $dockerHost) {
  $dockerHost = & docker context inspect --format '{{.Endpoints.docker.Host}}'
  if ($LASTEXITCODE -ne 0) { throw 'Khong doc duoc cau hinh Docker.' }
}
if ($dockerHost -notmatch '^(npipe:////\./|unix://)') { throw 'Docker dang tro toi may khac. Chi chay voi Docker tren may nay.' }

# --- Kiem tra truoc khi ghi ---
if ((Invoke-Api GET '/health').Status -ne 200) { throw "$api/health khong tra 200. Kiem tra backend." }

$accounts = @(
  [pscustomobject]@{ Key = 'customer';   Email = 'khachhang@demo.example'; Name = 'Khách hàng demo'; Env = 'DEMO_CUSTOMER_PASSWORD';   Role = 'NGUOI_DUNG'; Id = '' }
  [pscustomobject]@{ Key = 'pharmacist'; Email = 'duocsi@demo.example';    Name = 'Dược sĩ demo';    Env = 'DEMO_PHARMACIST_PASSWORD'; Role = 'DUOC_SI';    Id = '' }
  [pscustomobject]@{ Key = 'doctor';     Email = 'bacsi@demo.example';     Name = 'Bác sĩ demo';     Env = 'DEMO_DOCTOR_PASSWORD';     Role = 'BAC_SI';     Id = '' }
  [pscustomobject]@{ Key = 'admin';      Email = 'quantri@demo.example';   Name = 'Quản trị demo';   Env = 'DEMO_ADMIN_PASSWORD';      Role = 'ADMIN';      Id = '' }
)
$passwords = @{}
foreach ($account in $accounts) { $passwords[$account.Key] = Get-DemoPassword $account.Env $account.Email }

# --- Danh muc va chi nhanh ---
Write-Host '1/4 Nap danh muc thuoc va chi nhanh...'
Invoke-SqlFile (Join-Path $repoRoot 'data\dav\import-dav.sql')
Invoke-SqlFile (Join-Path $repoRoot 'data\dav\seed-dev-branches.sql')

# --- Tai khoan ---
Write-Host '2/4 Dang ky tai khoan qua API...'
foreach ($account in $accounts) {
  $password = $passwords[$account.Key]
  $registered = Invoke-Api POST '/auth/register' @{ email = $account.Email; password = $password; name = $account.Name }
  if ($registered.Status -notin 201, 409) { throw "Dang ky $($account.Email) tra ma $($registered.Status)." }
  # Dang nhap de chac tai khoan da co dung la cua nguoi biet mat khau demo.
  $login = Invoke-Api POST '/auth/login' @{ email = $account.Email; password = $password }
  if ($login.Status -ne 200) {
    throw "Khong dang nhap duoc $($account.Email) (ma $($login.Status)). Neu tai khoan da co, dung lai mat khau cu trong $($account.Env)."
  }
  $account.Id = ([guid]$login.Body.user.id).ToString()
  $state = if ($registered.Status -eq 201) { 'moi tao' } else { 'da co' }
  Write-Host "    $($account.Email): $state"
}

# --- Vai tro va quyen ---
Write-Host '3/4 Dat vai tro va quyen chi nhanh...'
$variables = $accounts | ForEach-Object { "$($_.Key)=$($_.Id)" }
$counts = Invoke-SqlFile (Join-Path $PSScriptRoot 'seed-demo.sql') $variables

# --- Doc lai qua API ---
Write-Host '4/4 Kiem tra dang nhap va vai tro...'
foreach ($account in $accounts) {
  $login = Invoke-Api POST '/auth/login' @{ email = $account.Email; password = $passwords[$account.Key] }
  if ($login.Status -ne 200 -or $login.Body.user.role -ne $account.Role) { throw "$($account.Email) chua co vai tro $($account.Role)." }
}
$counts | ForEach-Object { Write-Host "    $_" }
Write-Host 'Xong. Dang nhap bang bon email tren va mat khau demo da dat.'
