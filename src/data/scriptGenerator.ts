import { BootTargetSpec, RecoveryBuild, ScriptOptions, ScriptPlatform } from '../types';
import { getBinFilename, OFFICIAL_RECOVERY_FEED_URL } from './builds';

function escapeBashSingle(value: string): string {
  return `'${value.replace(/'/g, "'\\''")}'`;
}

function escapePsSingle(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

export function getScriptFilename(target: BootTargetSpec, build: RecoveryBuild, platform: ScriptPlatform): string {
  const ext = platform === 'bash' ? 'sh' : 'ps1';
  return `setup-chromeos-flex-${build.channel}-${target.id}.${ext}`;
}

export function getOneLineRunCommand(filename: string, platform: ScriptPlatform): string {
  if (platform === 'bash') {
    return `chmod +x ${escapeBashSingle(filename)} && ./${filename}`;
  }
  return `powershell -ExecutionPolicy Bypass -File .\\${filename}`;
}

export function generateSetupScript(
  build: RecoveryBuild,
  target: BootTargetSpec,
  platform: ScriptPlatform,
  options: ScriptOptions
): string {
  const cleanDir = options.outputDir.trim() || './chromeos-flex';
  const binName = getBinFilename(build.filename);
  const baseName = binName.replace(/\.bin$/i, '');

  if (platform === 'bash') {
    return generateBashScript(build, target, options, cleanDir, binName, baseName);
  }
  return generatePowerShellScript(build, target, options, cleanDir, binName, baseName);
}

function generateBashScript(
  build: RecoveryBuild,
  target: BootTargetSpec,
  options: ScriptOptions,
  outputDir: string,
  binName: string,
  baseName: string
): string {
  const channelToken = `${build.channel}-channel`;
  const lines: string[] = [
    '#!/usr/bin/env bash',
    '# ChromeOS Flex Web - Automated Setup Script (Bash)',
    `# Target:  ${target.name} (${target.outputExtension})`,
    `# Channel: ${build.channelLabel} (ChromeOS ${build.chromeVersion} / Platform ${build.platformVersion})`,
    '# Board:   reven',
    '# Generated directly in the browser. Review before running.',
    '',
    'set -euo pipefail',
    '',
    `OUTPUT_DIR=${escapeBashSingle(outputDir)}`,
    `FEED_URL=${escapeBashSingle(OFFICIAL_RECOVERY_FEED_URL)}`,
    `CHANNEL_TOKEN=${escapeBashSingle(channelToken)}`,
    `PINNED_URL=${escapeBashSingle(build.url)}`,
    `PINNED_ZIP=${escapeBashSingle(build.filename)}`,
    `KEEP_ZIP=${options.keepZip ? 'true' : 'false'}`,
    `LOOKUP_LIVE_FEED=${options.lookupLiveFeed ? 'true' : 'false'}`,
    'REQUIRED_GB=10',
    '',
    'print_step() {',
    '  printf "\\n==> %s\\n" "$1"',
    '}',
    '',
    'print_warn() {',
    '  printf "[Warning] %s\\n" "$1" >&2',
    '}',
    '',
    'install_hint() {',
    '  local tool="$1"',
    '  case "$tool" in',
    '    curl)',
    '      echo "  Debian/Ubuntu: sudo apt update && sudo apt install -y curl"',
    '      echo "  macOS (Brew):  brew install curl"',
    '      echo "  Fedora:        sudo dnf install -y curl"',
    '      ;;',
    '    unzip)',
    '      echo "  Debian/Ubuntu: sudo apt update && sudo apt install -y unzip"',
    '      echo "  macOS (Brew):  brew install unzip"',
    '      echo "  Fedora:        sudo dnf install -y unzip"',
    '      ;;',
    '    VBoxManage)',
    '      echo "  Install Oracle VirtualBox: https://www.virtualbox.org/wiki/Downloads"',
    '      echo "  Debian/Ubuntu: sudo apt install -y virtualbox"',
    '      echo "  macOS (Brew):  brew install --cask virtualbox"',
    '      ;;',
    '    qemu-img)',
    '      echo "  Debian/Ubuntu: sudo apt update && sudo apt install -y qemu-utils qemu-system-x86 ovmf"',
    '      echo "  macOS (Brew):  brew install qemu"',
    '      echo "  Fedora:        sudo dnf install -y qemu-img qemu-system-x86 edk2-ovmf"',
    '      ;;',
    '    xorriso)',
    '      echo "  Debian/Ubuntu: sudo apt update && sudo apt install -y xorriso"',
    '      echo "  macOS (Brew):  brew install xorriso"',
    '      echo "  Fedora:        sudo dnf install -y xorriso"',
    '      ;;',
    '  esac',
    '}',
    '',
    'require_tool() {',
    '  local tool="$1"',
    '  if ! command -v "$tool" >/dev/null 2>&1; then',
    '    printf "Error: Required tool \\"%s\\" is not installed.\\n" "$tool" >&2',
    '    install_hint "$tool" >&2',
    '    exit 1',
    '  fi',
    '}',
    '',
    'print_step "1. Checking required tools"',
  ];

  target.requiredToolsBash.forEach((tool) => {
    lines.push(`require_tool ${escapeBashSingle(tool)}`);
  });

  lines.push(
    'printf "All required tools are available.\\n"',
    '',
    'mkdir -p "$OUTPUT_DIR"',
    'cd "$OUTPUT_DIR"',
    '',
    'print_step "2. Checking available disk space (minimum ${REQUIRED_GB} GB)"',
    'AVAILABLE_KB=$(df -Pk . | awk \'NR==2 {print $4}\')',
    'AVAILABLE_GB=$((AVAILABLE_KB / 1024 / 1024))',
    'if [ "$AVAILABLE_GB" -lt "$REQUIRED_GB" ]; then',
    '  printf "Error: Only %s GB free in %s. At least %s GB is required.\\n" "$AVAILABLE_GB" "$(pwd)" "$REQUIRED_GB" >&2',
    '  exit 1',
    'fi',
    'printf "Detected %s GB free disk space.\\n" "$AVAILABLE_GB"',
    '',
    'print_step "3. Resolving official ChromeOS Flex (reven) download URL"',
    'DOWNLOAD_URL="$PINNED_URL"',
    'ZIP_FILE="$PINNED_ZIP"',
    '',
    'if [ "$LOOKUP_LIVE_FEED" = "true" ]; then',
    '  if command -v python3 >/dev/null 2>&1; then',
    '    RESOLVED=$(curl -fsSL --connect-timeout 10 "$FEED_URL" | python3 -c \'',
    'import json, sys',
    'target = sys.argv[1]',
    'data = json.load(sys.stdin)',
    'for item in data:',
    '    url = str(item.get("url", ""))',
    '    fname = str(item.get("file", ""))',
    '    ch = str(item.get("channel", "")).lower()',
    '    if "reven" in (url + fname).lower() and target in (url + fname + ch).lower():',
    '        print(url)',
    '        break',
    '\' "$CHANNEL_TOKEN" || true)',
    '    if [ -n "$RESOLVED" ]; then',
    '      DOWNLOAD_URL="$RESOLVED"',
    '      ZIP_FILE=$(basename "$DOWNLOAD_URL")',
    '      printf "Resolved live official URL: %s\\n" "$DOWNLOAD_URL"',
    '    else',
    '      print_warn "Could not resolve live feed via python3; using pinned build URL."',
    '    fi',
    '  else',
    '    print_warn "python3 not installed; using pinned build URL instead of live JSON query."',
    '  fi',
    'else',
    '  printf "Using selected build URL directly.\\n"',
    'fi',
    '',
    'print_step "4. Downloading ChromeOS Flex recovery image"',
    'if [ -f "$ZIP_FILE" ]; then',
    '  printf "Existing archive found (%s). Resuming or verifying with curl.\\n" "$ZIP_FILE"',
    'fi',
    'curl -fL --retry 3 --continue-at - -o "$ZIP_FILE" "$DOWNLOAD_URL"',
    '',
    'print_step "5. Extracting .bin disk image"',
    'unzip -o "$ZIP_FILE"',
    'BIN_FILE=$(ls -1t chromeos_*_reven_recovery_*.bin 2>/dev/null | head -n 1 || true)',
    'if [ -z "$BIN_FILE" ]; then',
    `  BIN_FILE=${escapeBashSingle(binName)}`,
    'fi',
    'if [ ! -f "$BIN_FILE" ]; then',
    '  printf "Error: Extracted .bin file was not found in %s\\n" "$(pwd)" >&2',
    '  exit 1',
    'fi',
    'printf "Extracted image: %s\\n" "$BIN_FILE"',
    ''
  );

  if (target.id === 'usb') {
    lines.push(
      'print_step "6. Ready for physical USB flashing"',
      'printf "No image conversion is required for Option A (Physical USB).\\n"',
      'printf "Image path: %s/%s\\n" "$(pwd)" "$BIN_FILE"',
      'printf "Flash this .bin file directly using balenaEtcher or Rufus (DD mode).\\n"'
    );
  } else if (target.id === 'ventoy') {
    lines.push(
      'print_step "6. Renaming .bin to .img for Ventoy"',
      'IMG_FILE="${BIN_FILE%.bin}.img"',
      'mv -f "$BIN_FILE" "$IMG_FILE"',
      'printf "Ventoy image ready: %s/%s\\n" "$(pwd)" "$IMG_FILE"',
      'printf "Copy this .img file onto your Ventoy USB drive and boot in UEFI mode.\\n"'
    );
  } else if (target.id === 'virtualbox') {
    lines.push(
      'print_step "6. Converting .bin to VirtualBox .vdi"',
      'VDI_FILE="${BIN_FILE%.bin}.vdi"',
      'rm -f "$VDI_FILE"',
      'VBoxManage convertfromraw "$BIN_FILE" "$VDI_FILE" --format VDI',
      'printf "VirtualBox disk ready: %s/%s\\n" "$(pwd)" "$VDI_FILE"',
      'printf "Recommended VM settings:\\n"',
      `printf "  - RAM: ${options.vmRamMb} MB | CPUs: ${options.vmCpus}\\n"`,
      'printf "  - System > Motherboard: Enable EFI (special OSes only)\\n"',
      'printf "  - Storage: Attach .vdi to SATA Controller (AHCI), NOT Optical CD\\n"',
      'printf "  - Display: VMSVGA, 128 MB VRAM, start with 3D Acceleration off\\n"'
    );
  } else if (target.id === 'qemu') {
    lines.push(
      'print_step "6. Converting .bin to sparse QEMU .qcow2"',
      'QCOW_FILE="${BIN_FILE%.bin}.qcow2"',
      'rm -f "$QCOW_FILE"',
      'qemu-img convert -p -f raw -O qcow2 "$BIN_FILE" "$QCOW_FILE"',
      'printf "QEMU disk ready: %s/%s\\n" "$(pwd)" "$QCOW_FILE"',
      '',
      'print_step "7. Suggested QEMU / KVM UEFI launch command"',
      'OVMF_CODE="/usr/share/OVMF/OVMF_CODE.fd"',
      'if [ ! -f "$OVMF_CODE" ]; then',
      '  OVMF_CODE="/usr/share/edk2-ovmf/x64/OVMF_CODE.fd"',
      'fi',
      `printf "Run the following command to launch:\\n"`,
      `printf "  qemu-system-x86_64 -enable-kvm -m ${options.vmRamMb} -smp ${options.vmCpus} -cpu host \\\\\\n"`,
      'printf "    -machine q35,accel=kvm \\\\\\n"',
      'printf "    -drive if=pflash,format=raw,readonly=on,file=%s \\\\\\n" "$OVMF_CODE"',
      'printf "    -drive file=%s,if=virtio,format=qcow2 \\\\\\n" "$QCOW_FILE"',
      'printf "    -vga virtio -display default,show-cursor=on \\\\\\n"',
      'printf "    -device qemu-xhci -device usb-tablet -net nic,model=virtio -net user\\n"'
    );
  } else if (target.id === 'vmware') {
    lines.push(
      'print_step "6. Converting .bin to VMware .vmdk"',
      'VMDK_FILE="${BIN_FILE%.bin}.vmdk"',
      'rm -f "$VMDK_FILE"',
      'qemu-img convert -p -f raw -O vmdk -o subformat=monolithicSparse "$BIN_FILE" "$VMDK_FILE"',
      'printf "VMware disk ready: %s/%s\\n" "$(pwd)" "$VMDK_FILE"',
      'printf "Recommended VM settings:\\n"',
      `printf "  - Guest OS: Other Linux 5.x or later kernel 64-bit\\n"`,
      `printf "  - RAM: ${options.vmRamMb} MB | CPUs: ${options.vmCpus}\\n"`,
      'printf "  - Firmware: UEFI (Options > Advanced, or firmware = \\"efi\\" in .vmx)\\n"',
      'printf "  - Disk Controller: SATA or NVMe (Use existing virtual disk)\\n"'
    );
  } else if (target.id === 'iso') {
    lines.push(
      'print_step "6. Wrapping raw GPT image in experimental Hybrid .iso"',
      'ISO_STAGE="./iso_stage"',
      'ISO_FILE="${BIN_FILE%.bin}-hybrid.iso"',
      'rm -rf "$ISO_STAGE" "$ISO_FILE"',
      'mkdir -p "$ISO_STAGE"',
      'cp -f "$BIN_FILE" "$ISO_STAGE/chromeos-flex-reven.img"',
      'cat > "$ISO_STAGE/README.txt" <<EOF',
      'ChromeOS Flex uses a writable 12-partition GPT disk layout rather than a native ISO 9660 filesystem.',
      'This hybrid wrapper packages chromeos-flex-reven.img inside an .iso container.',
      'If your hypervisor fails to boot as a read-only optical disc, mount the inner .img as a hard drive.',
      'EOF',
      'xorriso -as mkisofs \\',
      '  -volid "CHROMEOS_FLEX_REVEN" \\',
      '  -output "$ISO_FILE" \\',
      '  -joliet -rock \\',
      '  "$ISO_STAGE"',
      'rm -rf "$ISO_STAGE"',
      'printf "Experimental hybrid ISO created: %s/%s\\n" "$(pwd)" "$ISO_FILE"',
      'printf "Note: For reliable UEFI boot, prefer Option A-E disk formats over ISO 9660.\\n"'
    );
  }

  lines.push(
    '',
    'if [ "$KEEP_ZIP" = "false" ] && [ -f "$ZIP_FILE" ]; then',
    '  rm -f "$ZIP_FILE"',
    `  printf "Cleaned up archive %s to save disk space.\\n" "$ZIP_FILE"`,
    'fi',
    '',
    `printf "\\nDone. Output artifacts are located in %s (base: %s)\\n" "$(pwd)" ${escapeBashSingle(baseName)}`,
    ''
  );

  return lines.join('\n');
}

function generatePowerShellScript(
  build: RecoveryBuild,
  target: BootTargetSpec,
  options: ScriptOptions,
  outputDir: string,
  binName: string,
  baseName: string
): string {
  const channelToken = `${build.channel}-channel`;
  const psOutputDir = outputDir.replace(/\//g, '\\');
  const lines: string[] = [
    '# ChromeOS Flex Web - Automated Setup Script (Windows PowerShell)',
    `# Target:  ${target.name} (${target.outputExtension})`,
    `# Channel: ${build.channelLabel} (ChromeOS ${build.chromeVersion} / Platform ${build.platformVersion})`,
    '# Board:   reven',
    '# Generated directly in the browser. Review before running.',
    '',
    '$ErrorActionPreference = "Stop"',
    '$ProgressPreference = "SilentlyContinue"',
    '',
    `$OutputDir = ${escapePsSingle(psOutputDir)}`,
    `$FeedUrl = ${escapePsSingle(OFFICIAL_RECOVERY_FEED_URL)}`,
    `$ChannelToken = ${escapePsSingle(channelToken)}`,
    `$PinnedUrl = ${escapePsSingle(build.url)}`,
    `$PinnedZip = ${escapePsSingle(build.filename)}`,
    `$KeepZip = ${options.keepZip ? '$true' : '$false'}`,
    `$LookupLiveFeed = ${options.lookupLiveFeed ? '$true' : '$false'}`,
    '$RequiredGB = 10',
    '',
    'function Write-Step {',
    '    param([string]$Message)',
    '    Write-Host ""',
    '    Write-Host ("==> " + $Message) -ForegroundColor DarkYellow',
    '}',
    '',
    'function Find-ToolPath {',
    '    param([string]$Name, [string[]]$FallbackPaths = @())',
    '    $cmd = Get-Command $Name -ErrorAction SilentlyContinue',
    '    if ($cmd) { return $cmd.Source }',
    '    foreach ($path in $FallbackPaths) {',
    '        if (Test-Path -LiteralPath $path) { return $path }',
    '    }',
    '    return $null',
    '}',
    '',
    'Write-Step "1. Checking required tools"',
  ];

  if (target.id === 'virtualbox') {
    lines.push(
      '$VBoxManage = Find-ToolPath "VBoxManage.exe" @("C:\\Program Files\\Oracle\\VirtualBox\\VBoxManage.exe")',
      'if (-not $VBoxManage) {',
      '    Write-Error "VBoxManage.exe not found. Install VirtualBox: winget install Oracle.VirtualBox"',
      '}'
    );
  } else if (target.id === 'qemu' || target.id === 'vmware') {
    lines.push(
      '$QemuImg = Find-ToolPath "qemu-img.exe" @("C:\\Program Files\\qemu\\qemu-img.exe")',
      'if (-not $QemuImg) {',
      '    Write-Error "qemu-img.exe not found. Install QEMU: winget install SoftwareFreedomConservancy.QEMU"',
      '}'
    );
  } else if (target.id === 'iso') {
    lines.push(
      '$WslExe = Find-ToolPath "wsl.exe"',
      'if (-not $WslExe) {',
      '    Write-Warning "WSL is not installed. Use Linux or WSL with xorriso to wrap the .iso image."',
      '}'
    );
  }

  lines.push(
    'Write-Host "Required PowerShell utilities verified."',
    '',
    'if (-not (Test-Path -LiteralPath $OutputDir)) {',
    '    New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null',
    '}',
    'Set-Location -LiteralPath $OutputDir',
    '',
    'Write-Step "2. Checking available disk space (minimum 10 GB)"',
    '$DriveName = (Get-Location).Drive.Name',
    '$DriveInfo = Get-PSDrive -Name $DriveName -PSProvider FileSystem',
    '$FreeGB = [math]::Floor($DriveInfo.Free / 1GB)',
    'if ($FreeGB -lt $RequiredGB) {',
    '    Write-Error ("Only " + $FreeGB + " GB free on drive " + $DriveName + ":. At least " + $RequiredGB + " GB is required.")',
    '}',
    'Write-Host ("Detected " + $FreeGB + " GB free on drive " + $DriveName + ":.")',
    '',
    'Write-Step "3. Resolving official ChromeOS Flex (reven) download URL"',
    '$DownloadUrl = $PinnedUrl',
    '$ZipFile = $PinnedZip',
    'if ($LookupLiveFeed) {',
    '    try {',
    '        $FeedData = Invoke-RestMethod -Uri $FeedUrl -Method Get -TimeoutSec 15',
    '        $Match = $FeedData | Where-Object {',
    '            (($_.url + $_.file) -match "reven") -and (($_.url + $_.file + $_.channel) -match [regex]::Escape($ChannelToken))',
    '        } | Select-Object -First 1',
    '        if ($Match -and $Match.url) {',
    '            $DownloadUrl = [string]$Match.url',
    '            $ZipFile = [System.IO.Path]::GetFileName(([System.Uri]$DownloadUrl).AbsolutePath)',
    '            Write-Host ("Resolved live official URL: " + $DownloadUrl)',
    '        } else {',
    '            Write-Warning "No matching channel entry found in live feed; using pinned build URL."',
    '        }',
    '    } catch {',
    '        Write-Warning "Live feed lookup failed; using pinned build URL."',
    '    }',
    '}',
    '',
    'Write-Step "4. Downloading ChromeOS Flex recovery image"',
    'if (-not (Test-Path -LiteralPath $ZipFile)) {',
    '    Invoke-WebRequest -Uri $DownloadUrl -OutFile $ZipFile -UseBasicParsing',
    '} else {',
    '    Write-Host ("Using existing archive: " + $ZipFile)',
    '}',
    '',
    'Write-Step "5. Extracting .bin disk image"',
    'Expand-Archive -LiteralPath $ZipFile -DestinationPath "." -Force',
    '$BinItem = Get-ChildItem -Filter "chromeos_*_reven_recovery_*.bin" | Sort-Object LastWriteTime -Descending | Select-Object -First 1',
    `if (-not $BinItem -and (Test-Path -LiteralPath ${escapePsSingle(binName)})) { $BinItem = Get-Item -LiteralPath ${escapePsSingle(binName)} }`,
    'if (-not $BinItem) {',
    '    Write-Error "Extracted .bin disk image was not found."',
    '}',
    '$BinFile = $BinItem.Name',
    'Write-Host ("Extracted image: " + $BinFile)',
    ''
  );

  if (target.id === 'usb') {
    lines.push(
      'Write-Step "6. Ready for physical USB flashing"',
      'Write-Host "No conversion is required for Option A (Physical USB)."',
      'Write-Host ("Image path: " + (Join-Path (Get-Location) $BinFile))',
      'Write-Host "Flash directly using Rufus (DD Image mode) or balenaEtcher."'
    );
  } else if (target.id === 'ventoy') {
    lines.push(
      'Write-Step "6. Renaming .bin to .img for Ventoy"',
      '$ImgFile = [System.IO.Path]::ChangeExtension($BinFile, ".img")',
      'Move-Item -LiteralPath $BinFile -Destination $ImgFile -Force',
      'Write-Host ("Ventoy image ready: " + (Join-Path (Get-Location) $ImgFile))',
      'Write-Host "Copy this .img file onto your Ventoy USB drive and boot in UEFI mode."'
    );
  } else if (target.id === 'virtualbox') {
    lines.push(
      'Write-Step "6. Converting .bin to VirtualBox .vdi"',
      '$VdiFile = [System.IO.Path]::ChangeExtension($BinFile, ".vdi")',
      'if (Test-Path -LiteralPath $VdiFile) { Remove-Item -LiteralPath $VdiFile -Force }',
      '& $VBoxManage convertfromraw $BinFile $VdiFile --format VDI',
      'if ($LASTEXITCODE -ne 0) { Write-Error "VBoxManage conversion failed." }',
      'Write-Host ("VirtualBox disk ready: " + (Join-Path (Get-Location) $VdiFile))',
      `Write-Host "Recommended VM: ${options.vmRamMb} MB RAM, ${options.vmCpus} CPUs, Enable EFI, SATA (AHCI), VMSVGA (128 MB, 3D off)."`
    );
  } else if (target.id === 'qemu') {
    lines.push(
      'Write-Step "6. Converting .bin to sparse QEMU .qcow2"',
      '$QcowFile = [System.IO.Path]::ChangeExtension($BinFile, ".qcow2")',
      'if (Test-Path -LiteralPath $QcowFile) { Remove-Item -LiteralPath $QcowFile -Force }',
      '& $QemuImg convert -p -f raw -O qcow2 $BinFile $QcowFile',
      'if ($LASTEXITCODE -ne 0) { Write-Error "qemu-img conversion failed." }',
      'Write-Host ("QEMU disk ready: " + (Join-Path (Get-Location) $QcowFile))',
      'Write-Host "Launch from Linux/WSL2 with OVMF UEFI firmware and VirtIO disk controller."'
    );
  } else if (target.id === 'vmware') {
    lines.push(
      'Write-Step "6. Converting .bin to VMware .vmdk"',
      '$VmdkFile = [System.IO.Path]::ChangeExtension($BinFile, ".vmdk")',
      'if (Test-Path -LiteralPath $VmdkFile) { Remove-Item -LiteralPath $VmdkFile -Force }',
      '& $QemuImg convert -p -f raw -O vmdk -o subformat=monolithicSparse $BinFile $VmdkFile',
      'if ($LASTEXITCODE -ne 0) { Write-Error "qemu-img VMDK conversion failed." }',
      'Write-Host ("VMware disk ready: " + (Join-Path (Get-Location) $VmdkFile))',
      `Write-Host "Recommended VM: Other Linux 64-bit, ${options.vmRamMb} MB RAM, ${options.vmCpus} CPUs, UEFI firmware, SATA or NVMe disk."`
    );
  } else if (target.id === 'iso') {
    lines.push(
      'Write-Step "6. Experimental Hybrid .iso wrapper (requires xorriso in WSL)"',
      '$IsoFile = [System.IO.Path]::ChangeExtension($BinFile, "-hybrid.iso")',
      'if ($WslExe) {',
      '    Write-Host "Invoking xorriso inside WSL to build hybrid ISO container..."',
      '    $Stage = "iso_stage"',
      '    if (Test-Path -LiteralPath $Stage) { Remove-Item -LiteralPath $Stage -Recurse -Force }',
      '    New-Item -ItemType Directory -Path $Stage | Out-Null',
      '    Copy-Item -LiteralPath $BinFile -Destination (Join-Path $Stage "chromeos-flex-reven.img") -Force',
      '    Set-Content -Path (Join-Path $Stage "README.txt") -Value "ChromeOS Flex uses a 12-partition GPT disk layout. Mount the inner .img as a hard drive if CD boot fails."',
      '    & $WslExe xorriso -as mkisofs -volid "CHROMEOS_FLEX_REVEN" -output $IsoFile -joliet -rock $Stage',
      '    Remove-Item -LiteralPath $Stage -Recurse -Force',
      '    Write-Host ("Output ISO (if xorriso is installed in WSL): " + $IsoFile)',
      '} else {',
      '    Write-Host "Install WSL + xorriso (sudo apt install xorriso) or switch to Options A-E for native disk boot."',
      '}'
    );
  }

  lines.push(
    '',
    'if (-not $KeepZip -and (Test-Path -LiteralPath $ZipFile)) {',
    '    Remove-Item -LiteralPath $ZipFile -Force',
    '    Write-Host ("Removed archive " + $ZipFile + " to save disk space.")',
    '}',
    '',
    `Write-Host ""`,
    `Write-Host ("Done. Output directory: " + (Get-Location) + " (base: " + ${escapePsSingle(baseName)} + ")")`,
    ''
  );

  return lines.join('\n');
}
