import { TroubleshootingItem, VersionEntry, WikiArticle } from '../types';

export const TROUBLESHOOTING_ITEMS: TroubleshootingItem[] = [
  {
    id: 'uefi-mode',
    title: 'Enable UEFI Instead of Legacy BIOS / CSM',
    summary: 'ChromeOS Flex recovery images boot via the EFI-SYSTEM partition (GPT) and will stall or say "No bootable device" under Legacy BIOS.',
    appliesTo: ['usb', 'ventoy', 'virtualbox', 'qemu', 'vmware', 'iso'],
    severityLabel: 'Critical',
    symptoms: 'Black screen with blinking cursor, "Operating System not found", or USB stick skipped automatically.',
    fixSteps: [
      'On physical PCs, enter UEFI/BIOS settings (F2, Del, F10, or Esc) and set Boot Mode to UEFI only (disable Legacy / CSM support).',
      'In VirtualBox, open Settings > System > Motherboard and check "Enable EFI (special OSes only)".',
      'In VMware Workstation/Player, open Settings > Options > Advanced and select UEFI (or add firmware = "efi" to the .vmx file).',
      'In QEMU/KVM, attach read-only OVMF_CODE.fd via -drive if=pflash,format=raw,readonly=on,file=... as shown in Step 3.',
    ],
    diagnosticCommand: {
      label: 'Check OVMF firmware paths on Linux',
      code: 'find /usr/share -maxdepth 4 -iname "OVMF*.fd" 2>/dev/null',
    },
  },
  {
    id: 'secure-boot',
    title: 'Disable Secure Boot if the Firmware Blocks Booting',
    summary: 'While ChromeOS Flex supports UEFI, third-party hypervisors, Ventoy setups, and older PC firmware often reject custom bootloaders when Secure Boot is active.',
    appliesTo: ['usb', 'ventoy', 'virtualbox', 'qemu', 'vmware'],
    severityLabel: 'Firmware',
    symptoms: '"Verification failed: (0x1A) Security Violation", blue firmware rejection dialog, or immediate return to boot menu.',
    fixSteps: [
      'Temporarily disable Secure Boot in your PC UEFI Security settings during initial live boot and installation.',
      'For Ventoy USB sticks, either disable Secure Boot or enroll the Ventoy MOK key when prompted.',
      'In VMware and QEMU, ensure you are using the non-Secure-Boot OVMF_CODE.fd image (not OVMF_CODE.secboot.fd).',
    ],
  },
  {
    id: 'controller-sata-virtio',
    title: 'Switch Virtual Disk Controller to SATA or VirtIO (Not CD-ROM)',
    summary: 'Attaching the ChromeOS Flex image as an optical CD/DVD drive or legacy IDE device prevents the kernel from mounting the 12-partition GPT disk.',
    appliesTo: ['virtualbox', 'qemu', 'vmware', 'iso'],
    severityLabel: 'Critical',
    symptoms: 'Stuck in UEFI Interactive Shell, cannot find root device, or read-only filesystem panic.',
    fixSteps: [
      'In VirtualBox, remove any optical attachment and attach the .vdi under Storage > Controller: SATA (Type: AHCI).',
      'In QEMU/KVM, pass the .qcow2 with if=virtio (or attach to ich9-ahci SATA controller if testing compatibility).',
      'In VMware, select SATA or NVMe as the virtual disk node type and detach any blank ISO drives from boot order.',
      'Avoid booting Option F (.iso wrapper) as an optical disc unless your tool explicitly re-mounts the inner GPT image.',
    ],
  },
  {
    id: 'ram-disk-allocation',
    title: 'Allocate at Least 4 GB RAM and 16 GB+ Disk Storage',
    summary: 'Undersized virtual machines run out of memory during initial setup or fail when ChromeOS Flex expands the stateful partition.',
    appliesTo: ['virtualbox', 'qemu', 'vmware', 'usb'],
    severityLabel: 'Common',
    symptoms: 'Kernel panic during boot, installer refuses to complete, or extreme sluggishness after sign-in.',
    fixSteps: [
      'Set VM memory to at least 4096 MB (8192 MB recommended for smoother Android/web performance).',
      'Assign 2 or more CPU cores with hardware virtualization (VT-x / AMD-V) enabled in host BIOS.',
      'Ensure target internal drives or expanded virtual disks have at least 16 GB total capacity (20 GB+ recommended for VMs).',
    ],
  },
  {
    id: 'graphics-black-screen',
    title: 'Fix Black Screen or Freeze After ChromeOS Flex Splash',
    summary: 'Mismatched virtual graphics controllers or 3D acceleration flags are the #1 cause of hanging right after the boot logo.',
    appliesTo: ['virtualbox', 'qemu', 'vmware'],
    severityLabel: 'Common',
    symptoms: 'Boot logo animates then screen turns permanently black or freezes on a static frame.',
    fixSteps: [
      'In VirtualBox, select Graphics Controller: VMSVGA, set Video Memory to 128 MB, and uncheck Enable 3D Acceleration for first boot.',
      'In QEMU/KVM, use -vga virtio (or try -device virtio-vga-gl with SDL/GTK OpenGL if host Mesa drivers support it).',
      'In VMware, toggle "Accelerate 3D graphics" off, boot once to verify the desktop loads, then re-test with it enabled.',
    ],
  },
  {
    id: 'verify-checksum',
    title: 'Verify Downloaded .bin.zip Integrity Before Converting',
    summary: 'Corrupted downloads cause silent unzip errors, invalid GPT headers, or failed VM disk conversions.',
    appliesTo: ['usb', 'ventoy', 'virtualbox', 'qemu', 'vmware', 'iso'],
    severityLabel: 'Common',
    symptoms: 'unzip reports "bad CRC", VBoxManage fails with raw header error, or PC loops back to firmware.',
    fixSteps: [
      'Compare the SHA-1 hash of your downloaded .bin.zip archive with the SHA-1 value displayed on the build card in Step 1.',
      'Re-run the generated script with the existing corrupted zip removed so curl/Invoke-WebRequest pulls a clean copy.',
    ],
    diagnosticCommand: {
      label: 'Compute SHA-1 checksum (Linux / macOS)',
      code: 'sha1sum chromeos_*_reven_recovery_*.bin.zip   # macOS: shasum -a 1 chromeos_*.zip',
    },
  },
];

export const WIKI_ARTICLES: WikiArticle[] = [
  {
    id: 'overview',
    category: 'Getting Started',
    title: 'Overview and Browser-First Architecture',
    summary:
      'ChromeOS Flex Web runs entirely inside your browser with zero required local CLI installation to browse builds, compare targets, and generate automated scripts.',
    sections: [
      {
        heading: 'What this application does',
        body: [
          'Finding the correct ChromeOS Flex (reven) recovery image URL and translating it into the right disk format for VirtualBox, QEMU/KVM, VMware, or Ventoy usually takes manual JSON digging and command-line trial and error.',
          'ChromeOS Flex Web streamlines that workflow into four sequential steps: fetching the official build metadata, picking your boot target, generating a ready-to-run Bash or PowerShell setup script, and referencing the boot troubleshooting checklist.',
        ],
        bullets: [
          'Zero server-side login or local commands required to inspect builds or export scripts.',
          'Direct links point straight to Google official recovery servers (dl.google.com).',
          'Supports both Dark and Light flat orange themes with crisp vector SVG diagrams and zero gradients.',
        ],
      },
    ],
  },
  {
    id: 'recovery-feed',
    category: 'Step 1',
    title: 'Fetching Official Builds and CORS Fallback',
    summary:
      'How the app queries cloudready_recovery2.json for the reven board, handles browser CORS policies, and imports raw JSON payloads locally.',
    sections: [
      {
        heading: 'Live feed vs cached fallback dataset',
        body: [
          'When you click Fetch Latest Official Builds, ChromeOS Flex Web attempts a direct browser fetch from https://dl.google.com/dl/edgedl/chromeos/recovery/cloudready_recovery2.json and parses the Stable, Beta, and Dev entries for the reven board.',
          'Because browsers enforce Cross-Origin Resource Sharing (CORS), some networks or environments block cross-origin reads to dl.google.com. When blocked, the app automatically falls back to a clearly labeled Cached Offline Build Dataset so every workflow continues uninterrupted.',
        ],
      },
      {
        heading: 'Manual Raw JSON Paste and File Import',
        body: [
          'You can download cloudready_recovery2.json manually in a new browser tab or curl it locally, then open "Paste Raw JSON" in Step 1 to paste the JSON text or load a local .json file. The parser validates every entry directly in the browser, extracts reven Stable/Beta/Dev channels, and updates direct download links and generated scripts instantly.',
        ],
      },
    ],
  },
  {
    id: 'boot-targets',
    category: 'Step 2',
    title: 'Boot Targets and Format Conversion Matrix',
    summary:
      'Complete reference for Physical USB, Ventoy, VirtualBox (.vdi), QEMU/KVM (.qcow2), VMware (.vmdk), and Experimental Hybrid .iso wrapping.',
    sections: [
      {
        heading: 'Why ChromeOS Flex ships as a raw .bin disk image',
        body: [
          'Unlike Linux distributions distributed as read-only ISO 9660 images, ChromeOS Flex ships as a full 12-partition GPT disk image (.bin inside a .bin.zip archive). It relies on separate partitions for the EFI bootloader (EFI-SYSTEM), dual kernels (KERN-A/B), dual root filesystems (ROOT-A/B), and a writable STATE partition.',
        ],
        bullets: [
          'Option A (Bootable USB): Writes .bin directly with Rufus or balenaEtcher. Zero conversion.',
          'Option B (Ventoy USB): Renames .bin to .img so Ventoy recognizes the GPT disk image.',
          'Option C (VirtualBox): Runs VBoxManage convertfromraw to produce a native .vdi virtual hard drive.',
          'Option D (QEMU / KVM): Runs qemu-img convert -f raw -O qcow2 for compact sparse storage plus OVMF UEFI launch flags.',
          'Option E (VMware): Runs qemu-img convert -f raw -O vmdk -o subformat=monolithicSparse for Workstation, Player, or Fusion.',
          'Option F (Hybrid .iso Wrapper): Experimental xorriso container wrapping the GPT image when a tool strictly checks for .iso.',
        ],
      },
      {
        heading: 'Local Disk Space Estimator',
        body: [
          'Step 2 includes a live browser-side disk calculator that computes compressed download size, extracted .bin size, estimated converted virtual disk overhead, and recommended free host disk space based on your selected channel build and target.',
        ],
      },
    ],
  },
  {
    id: 'script-generator',
    category: 'Step 3',
    title: 'Automated Setup Script Generator (Bash & PowerShell)',
    summary:
      'Generate syntactically valid, properly escaped .sh and .ps1 scripts customized to your selected build channel, boot target, and workspace preferences.',
    sections: [
      {
        heading: 'Built-in safety checks and customization',
        body: [
          'Every generated script runs in safe fail-fast mode (set -euo pipefail in Bash, $ErrorActionPreference = "Stop" in PowerShell) and properly single-quote escapes all filenames, URLs, and directory paths.',
        ],
        bullets: [
          'Tool verification: checks curl/unzip/VBoxManage/qemu-img/xorriso and prints OS-specific install hints if missing.',
          'Disk verification: verifies at least 10 GB free disk space before downloading or extracting.',
          'Customization options: set a custom output folder, toggle keeping the .bin.zip archive, tune VM RAM/CPU suggestions, and choose live JSON feed lookup vs pinned URL.',
          'One-click actions: copy full script, download .sh/.ps1 directly as a file, or copy the one-line run command.',
        ],
      },
    ],
  },
  {
    id: 'troubleshooting',
    category: 'Step 4',
    title: 'Boot Troubleshooting Checklist',
    summary:
      'Actionable fixes for the most common UEFI, Secure Boot, disk controller, RAM, graphics, and checksum blockers.',
    sections: [
      {
        heading: 'Quick diagnostic priority order',
        body: [
          'If a ChromeOS Flex drive or VM fails to boot, verify these four items in order: (1) UEFI mode enabled rather than Legacy BIOS, (2) virtual disk attached to SATA/VirtIO instead of Optical CD/DVD, (3) Secure Boot disabled when testing custom hypervisors or Ventoy, and (4) at least 4 GB RAM and 16 GB+ disk allocated.',
        ],
      },
    ],
  },
  {
    id: 'theme-and-versions',
    category: 'Interface',
    title: 'Orange Theme, Vector Graphics, and Version Log',
    summary:
      'Design standards used across ChromeOS Flex Web, including flat solid-orange light and dark themes, double-outlined orange buttons, SVG schematics, and release tracking.',
    sections: [
      {
        heading: 'Visual system',
        body: [
          'ChromeOS Flex Web uses a solid flat orange theme in both Dark and Light modes with zero gradients and zero emojis. Every interactive button uses an orange interior fill paired with a matching outer outline ring. All diagrams and illustrations are crisp inline vector SVGs.',
          'Switch between Dark and Light mode at any time using the theme toggle button in the status bar directly beneath the top navigation.',
        ],
      },
      {
        heading: 'Version tracking policy',
        body: [
          'Every application update is recorded in the Version Log tab with version numbers incrementing by 0.1 per update starting from Version 1.0. Newly introduced features are documented here inside the Wiki.',
        ],
      },
    ],
  },
  {
    id: 'backend-runner',
    category: 'Backend',
    title: 'Backend Machine Runner and Live Verification',
    summary:
      'How the Node.js Express backend eliminates browser CORS errors, verifies real Google recovery files exist, inspects remote ZIP archives, and runs pull-and-verify jobs.',
    sections: [
      {
        heading: 'Live official feed fetching without CORS failures',
        body: [
          'On load and whenever you click Fetch Latest Official Builds, ChromeOS Flex Web calls /api/recovery-builds on the app backend machine. The backend queries Google directly and returns the real Stable, Beta, Dev, LTS, and LTC reven recovery builds with authentic RevenMPKeys filenames.',
        ],
        bullets: [
          'Verify Exists: performs an HTTP HEAD check from the backend directly against dl.google.com to confirm HTTP 200 OK, exact byte size, and Last-Modified timestamp.',
          'Inspect .bin: fetches only the trailing 64 KB of the remote .bin.zip via HTTP Range to confirm the inner ChromeOS Flex .bin filename, uncompressed size, and compression method without filling disk space.',
          'Download Proxy: streams verified Google .bin.zip downloads directly through /api/download-image with proper attachment filenames.',
        ],
      },
      {
        heading: 'Backend Runner execution console',
        body: [
          'Open the Backend Runner tab to view live server diagnostics (OS, architecture, CPU cores, free memory, free disk space, hardware KVM availability, and installed CLI utilities). Clicking Run Backend Pull & Verify starts a real background job that pulls Google live JSON, verifies HTTP status, inspects the remote ZIP trailer, logs every step in real time, and serves verified .sh and .ps1 script artifacts.',
        ],
      },
    ],
  },
];

export const VERSION_LOG: VersionEntry[] = [
  {
    version: '1.1',
    date: '2026-12-31',
    summary:
      'Added a real Node.js Express backend machine to fetch Google live recovery builds without CORS failures, verify every .bin.zip exists, inspect inner .bin archive entries over HTTP Range, and run live pull-and-verify jobs in the browser.',
    changes: [
      {
        category: 'Added',
        text: 'Express backend server (server.ts) serving live /api/recovery-builds directly from Google cloudready_recovery2.json including Stable, Beta, Dev, LTS, and LTC channels.',
      },
      {
        category: 'Added',
        text: 'Real CDN file verification (/api/verify-build) and remote ZIP central directory inspection (/api/inspect-zip) with Verify Exists and Inspect .bin buttons on every build card.',
      },
      {
        category: 'Added',
        text: 'Backend Runner view with live server environment diagnostics, installed tool detection, real-time job execution logs, verified script downloads, and streaming .bin.zip download proxy.',
      },
      {
        category: 'Updated',
        text: 'Replaced offline fallback snapshot with verified live RevenMPKeys-v11.bin.zip build metadata so links never point to missing files.',
      },
      {
        category: 'Documentation',
        text: 'Added Backend Machine Runner and Live Verification documentation to the Wiki and bumped Version Log to Version 1.1.',
      },
    ],
  },
  {
    version: '1.0',
    date: '2026-12-31',
    summary:
      'Initial release of ChromeOS Flex Web with browser-based recovery build fetching, six boot target workflows, automated Bash and PowerShell script generation, boot troubleshooting, in-app wiki, and dual flat-orange themes.',
    changes: [
      {
        category: 'Added',
        text: 'Step 1 Official Build Fetcher querying cloudready_recovery2.json for the reven board (Stable, Beta, Dev) with graceful CORS fallback and manual raw JSON paste/file import.',
      },
      {
        category: 'Added',
        text: 'Step 2 Interactive Boot Target Selector covering Physical USB, Ventoy (.img), VirtualBox (.vdi), QEMU/KVM (.qcow2), VMware (.vmdk), and Experimental Hybrid .iso Wrapper with live disk space estimator.',
      },
      {
        category: 'Added',
        text: 'Step 3 Automated Setup Script Generator producing syntactically valid Bash (.sh) and PowerShell (.ps1) scripts with tool checks, 10 GB disk checks, customization toggles, copy toast, and direct script download.',
      },
      {
        category: 'Added',
        text: 'Step 4 Boot Troubleshooting Checklist accordion covering UEFI, Secure Boot, SATA/VirtIO controllers, RAM/disk sizing, graphics freezes, and SHA-1 verification.',
      },
      {
        category: 'Interface',
        text: 'Solid flat orange Light and Dark theme system with zero gradients, zero emojis, double-outlined matching orange buttons, and crisp custom inline SVG diagrams.',
      },
      {
        category: 'Documentation',
        text: 'Integrated searchable Wiki documenting all core workflows and added this Version Log starting at Version 1.0.',
      },
    ],
  },
];
