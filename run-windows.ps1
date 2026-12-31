$ErrorActionPreference = 'Stop'
$Repo = 'https://github.com/git123hub496/ChromeOS-Flex-Web'
$InstallDir = Join-Path $env:LOCALAPPDATA 'ChromeOS-Flex-Web'
$TempDir = Join-Path $env:TEMP 'ChromeOS-Flex-Web-Setup'
$Zip = Join-Path $env:TEMP 'ChromeOS-Flex-Web-main.zip'

function Add-PathIfPresent($Path) {
  if ((Test-Path $Path) -and (($env:Path -split ';') -notcontains $Path)) {
    $env:Path = "$Path;$env:Path"
  }
}

Write-Host ''
Write-Host 'ChromeOS Flex Web - Windows setup' -ForegroundColor Cyan
Write-Host 'This installs the required free tools once, then starts the app.'
Write-Host ''

if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
  throw 'Windows Package Manager (winget) is missing. Install App Installer from the Microsoft Store, then run this command again.'
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host 'Installing Node.js LTS...'
  winget install --exact --id OpenJS.NodeJS.LTS --silent --accept-package-agreements --accept-source-agreements
}
if (-not (Get-Command qemu-system-x86_64.exe -ErrorAction SilentlyContinue)) {
  Write-Host 'Installing QEMU...'
  winget install --exact --id SoftwareFreedomConservancy.QEMU --silent --accept-package-agreements --accept-source-agreements
}

Add-PathIfPresent (Join-Path $env:ProgramFiles 'nodejs')
Add-PathIfPresent (Join-Path $env:ProgramFiles 'qemu')
Add-PathIfPresent (Join-Path $env:ProgramFiles 'qemu\bin')
Add-PathIfPresent (Join-Path $env:LOCALAPPDATA 'Programs\nodejs')

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw 'Node.js was installed but is not available in this terminal. Close CMD, open it again, and paste the command again.'
}
if (-not (Get-Command qemu-system-x86_64.exe -ErrorAction SilentlyContinue)) {
  $QemuExe = Join-Path $env:ProgramFiles 'qemu\qemu-system-x86_64.exe'
  if (Test-Path $QemuExe) { Add-PathIfPresent (Split-Path $QemuExe) }
}
if (-not (Get-Command qemu-system-x86_64.exe -ErrorAction SilentlyContinue)) {
  throw 'QEMU installation could not be found. Restart CMD and run the command again.'
}

Write-Host 'Downloading the latest project files...'
Remove-Item $TempDir -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Path $TempDir -Force | Out-Null
Invoke-WebRequest -Uri "$Repo/archive/refs/heads/main.zip" -OutFile $Zip
Expand-Archive -LiteralPath $Zip -DestinationPath $TempDir -Force
$Extracted = Get-ChildItem $TempDir -Directory | Select-Object -First 1
if (-not $Extracted) { throw 'Could not unpack the GitHub project.' }
New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
Get-ChildItem $InstallDir -Force | Remove-Item -Recurse -Force
Copy-Item (Join-Path $Extracted.FullName '*') $InstallDir -Recurse -Force
Remove-Item $Zip -Force -ErrorAction SilentlyContinue
Remove-Item $TempDir -Recurse -Force -ErrorAction SilentlyContinue

Set-Location $InstallDir
Write-Host 'Installing app dependencies...'
npm install --omit=dev
if ($LASTEXITCODE -ne 0) { throw 'npm could not install the app dependencies.' }

Write-Host ''
Write-Host 'Starting ChromeOS Flex Web at http://localhost:3000' -ForegroundColor Green
Start-Process 'http://localhost:3000'
node server.js
