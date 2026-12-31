import { BootTargetSpec } from '../types';

export const BOOT_TARGETS: BootTargetSpec[] = [
  {
    id: 'usb',
    optionLetter: 'Option A',
    name: 'Bootable USB (Physical PC / Mac)',
    shortTitle: 'Bootable USB',
    outputExtension: '.bin',
    outputLabel: 'Raw disk image (.bin)',
    conversionSummary: 'No conversion needed; extract .bin and flash directly with Rufus or balenaEtcher.',
    description:
      'Best for installing or live-booting ChromeOS Flex on real laptops and desktops. Preserves the complete 12-partition GPT disk layout intact.',
    requiredToolsBash: ['curl', 'unzip'],
    requiredToolsPs: ['Invoke-WebRequest', 'Expand-Archive'],
    recommendedRamGb: 4,
    recommendedDiskGb: 16,
    extraOverheadGb: 0.5,
    firmwareMode: 'UEFI (64-bit)',
    diskController: 'USB 3.0+ Flash Drive (8 GB or larger)',
    graphicsController: 'Native hardware GPU',
    steps: [
      {
        title: 'Download and extract the recovery archive',
        detail: 'Unzip the downloaded .bin.zip archive to obtain the raw chromeos_*_reven_recovery_*.bin image.',
      },
      {
        title: 'Flash to an 8 GB or larger USB drive',
        detail: 'Open Rufus (Windows, select DD Image mode if prompted) or balenaEtcher (Windows/macOS/Linux) and write the .bin directly to your USB stick.',
      },
      {
        title: 'Boot from the PC or Mac firmware menu',
        detail: 'Restart and press your boot menu key (F12, F10, Esc, or Option on Mac). Select the UEFI USB entry to launch ChromeOS Flex.',
      },
    ],
    postSetupNotes: [
      'Warning: Flashing permanently erases all data on the selected USB drive.',
      'Prefer USB 3.0 drives over older USB 2.0 sticks for faster boot and install times.',
    ],
  },
  {
    id: 'ventoy',
    optionLetter: 'Option B',
    name: 'Ventoy Multi-Boot USB',
    shortTitle: 'Ventoy USB',
    outputExtension: '.img',
    outputLabel: 'Renamed disk image (.img)',
    conversionSummary: 'Extracts .bin and renames the file extension to .img for Ventoy UEFI disk image booting.',
    description:
      'Keep ChromeOS Flex alongside Linux, Windows, and recovery tools on a single Ventoy drive without wiping the stick every time.',
    requiredToolsBash: ['curl', 'unzip'],
    requiredToolsPs: ['Invoke-WebRequest', 'Expand-Archive'],
    recommendedRamGb: 4,
    recommendedDiskGb: 16,
    extraOverheadGb: 0.5,
    firmwareMode: 'UEFI (Ventoy v1.0.70+)',
    diskController: 'Ventoy exFAT / NTFS Data Partition',
    graphicsController: 'Native hardware GPU',
    steps: [
      {
        title: 'Extract and rename to .img',
        detail: 'Ventoy recognizes raw disk images when the extension is .img instead of .bin.',
      },
      {
        title: 'Copy to your Ventoy USB partition',
        detail: 'Place the resulting .img file in the root or an organized folder on the main Ventoy data partition.',
      },
      {
        title: 'Launch in UEFI mode',
        detail: 'Boot the Ventoy USB in UEFI mode and pick the ChromeOS Flex .img file from the Ventoy menu.',
      },
    ],
    postSetupNotes: [
      'Ensure your Ventoy stick was updated to v1.0.70 or newer for improved GPT image handling.',
      'If Ventoy displays an image error, confirm the file extension is strictly .img (not .img.bin).',
    ],
  },
  {
    id: 'virtualbox',
    optionLetter: 'Option C',
    name: 'VirtualBox VM',
    shortTitle: 'VirtualBox',
    outputExtension: '.vdi',
    outputLabel: 'VirtualBox Disk Image (.vdi)',
    conversionSummary: 'Converts raw .bin directly to a bootable .vdi drive via VBoxManage convertfromraw.',
    description:
      'Ideal for testing ChromeOS Flex safely on Windows, macOS (Intel), or Linux desktops using Oracle VirtualBox.',
    requiredToolsBash: ['curl', 'unzip', 'VBoxManage'],
    requiredToolsPs: ['Invoke-WebRequest', 'Expand-Archive', 'VBoxManage.exe'],
    recommendedRamGb: 4,
    recommendedDiskGb: 20,
    extraOverheadGb: 7.5,
    firmwareMode: 'Enable EFI (Special OSes only)',
    diskController: 'SATA Controller (AHCI) — NOT IDE',
    graphicsController: 'VMSVGA (128 MB VRAM, 3D Off first)',
    steps: [
      {
        title: 'Convert raw .bin to .vdi format',
        detail: 'The setup script executes VBoxManage convertfromraw --format VDI to produce a natively bootable virtual hard drive.',
      },
      {
        title: 'Create a Linux (Other Linux 64-bit) VM',
        detail: 'Assign at least 4096 MB RAM, 2+ CPU cores, and enable EFI under System > Motherboard.',
      },
      {
        title: 'Attach the .vdi to SATA and configure display',
        detail: 'Under Storage, attach the .vdi under the SATA controller. Under Display, select VMSVGA with 128 MB video memory.',
      },
    ],
    postSetupNotes: [
      'Start with Enable 3D Acceleration unchecked if you encounter a black screen after the ChromeOS Flex logo.',
      'Never mount the image as an Optical CD/DVD drive; ChromeOS Flex must boot from a hard disk controller.',
    ],
  },
  {
    id: 'qemu',
    optionLetter: 'Option D',
    name: 'QEMU / KVM (Linux / WSL)',
    shortTitle: 'QEMU / KVM',
    outputExtension: '.qcow2',
    outputLabel: 'QEMU Copy-on-Write v2 (.qcow2)',
    conversionSummary: 'Converts .bin to sparse .qcow2 via qemu-img convert and emits a ready UEFI launch command.',
    description:
      'Delivers near-native virtualization speed on Linux (and WSL2 with nested KVM) using OVMF UEFI firmware and VirtIO devices.',
    requiredToolsBash: ['curl', 'unzip', 'qemu-img'],
    requiredToolsPs: ['Invoke-WebRequest', 'Expand-Archive', 'qemu-img.exe'],
    recommendedRamGb: 4,
    recommendedDiskGb: 20,
    extraOverheadGb: 4.0,
    firmwareMode: 'OVMF UEFI (pflash read-only)',
    diskController: 'VirtIO / SATA (if=virtio or ich9-ahci)',
    graphicsController: 'virtio-vga-gl / virtio-vga',
    steps: [
      {
        title: 'Convert raw .bin to sparse .qcow2',
        detail: 'The script runs qemu-img convert -f raw -O qcow2 so unused zero blocks stay compact on disk.',
      },
      {
        title: 'Verify OVMF firmware availability',
        detail: 'Install the ovmf package (Debian/Ubuntu) or edk2-ovmf (Arch/Fedora) to boot the GPT UEFI bootloader.',
      },
      {
        title: 'Run the generated qemu-system-x86_64 command',
        detail: 'Includes KVM acceleration, host CPU passthrough, USB tablet pointer, VirtIO networking, and VirtIO display.',
      },
    ],
    postSetupNotes: [
      'If /dev/kvm is unavailable on WSL2 or older systems, omit -enable-kvm and switch -cpu host to -cpu max.',
      'You can resize the disk later with qemu-img resize chromeos-flex.qcow2 24G before running the installer.',
    ],
  },
  {
    id: 'vmware',
    optionLetter: 'Option E',
    name: 'VMware Workstation / Player',
    shortTitle: 'VMware',
    outputExtension: '.vmdk',
    outputLabel: 'VMware Virtual Disk (.vmdk)',
    conversionSummary: 'Converts .bin to monolithicSparse .vmdk using qemu-img convert -O vmdk.',
    description:
      'Run ChromeOS Flex inside VMware Workstation Pro, Player, or Fusion with UEFI firmware enabled.',
    requiredToolsBash: ['curl', 'unzip', 'qemu-img'],
    requiredToolsPs: ['Invoke-WebRequest', 'Expand-Archive', 'qemu-img.exe'],
    recommendedRamGb: 4,
    recommendedDiskGb: 20,
    extraOverheadGb: 7.5,
    firmwareMode: 'UEFI (firmware = "efi" in .vmx)',
    diskController: 'SATA or NVMe Virtual Controller',
    graphicsController: 'SVGA with 3D Acceleration enabled/tested',
    steps: [
      {
        title: 'Convert raw .bin to .vmdk',
        detail: 'Uses qemu-img convert -f raw -O vmdk -o subformat=monolithicSparse for broad VMware compatibility.',
      },
      {
        title: 'Create a custom VM using an existing virtual disk',
        detail: 'Select Guest OS: Linux > Other Linux 5.x or later kernel 64-bit, then point it to the converted .vmdk file.',
      },
      {
        title: 'Switch VM firmware to UEFI',
        detail: 'Open VM Settings > Options > Advanced and select UEFI (or add firmware = "efi" to the .vmx config file).',
      },
    ],
    postSetupNotes: [
      'Remove any empty virtual CD/DVD drive from boot order if VMware attempts PXE or optical boot first.',
      'If booting stalls at the splash screen, toggle Accelerate 3D graphics in Display settings.',
    ],
  },
  {
    id: 'iso',
    optionLetter: 'Option F',
    name: 'Hybrid .iso Wrapper (Experimental)',
    shortTitle: 'Hybrid ISO',
    outputExtension: '.iso',
    outputLabel: 'Hybrid GPT-wrapped .iso (Experimental)',
    conversionSummary: 'Wraps the raw ChromeOS Flex disk image inside a hybrid ISO 9660/GPT container via xorriso.',
    description:
      'Use only when a deployment console or tool strictly rejects .bin/.img/.vdi/.qcow2/.vmdk extensions. Explains the 12-partition GPT limitation.',
    requiredToolsBash: ['curl', 'unzip', 'xorriso'],
    requiredToolsPs: ['Invoke-WebRequest', 'Expand-Archive', 'wsl'],
    recommendedRamGb: 4,
    recommendedDiskGb: 24,
    extraOverheadGb: 8.5,
    firmwareMode: 'UEFI Hybrid Boot (GPT preserved)',
    diskController: 'Virtual Disk preferred over Optical CD',
    graphicsController: 'VirtIO / VMSVGA',
    isExperimental: true,
    steps: [
      {
        title: 'Understand why ChromeOS Flex is not a native ISO',
        detail: 'ChromeOS Flex ships a writable 12-partition GPT disk layout (EFI-SYSTEM, KERN-A/B, ROOT-A/B, STATE, etc.) rather than a read-only ISO 9660 optical image.',
      },
      {
        title: 'Package with xorriso on Linux / WSL',
        detail: 'The script builds a wrapper ISO while embedding the original GPT disk image payload so tools expecting .iso can ingest it.',
      },
      {
        title: 'Fallback to direct disk boot if hypervisor rejects CD mode',
        detail: 'Most VMs still require booting the inner .bin / .vdi / .qcow2 image as a hard drive rather than an optical disc.',
      },
    ],
    postSetupNotes: [
      'Experimental: Hypervisors that strictly emulate read-only ISO 9660 El Torito optical drives may fail to mount the writable STATE partition.',
      'For reliable daily use, prefer Options A through E.',
    ],
  },
];

export function getBootTargetById(id: string): BootTargetSpec {
  return BOOT_TARGETS.find((t) => t.id === id) ?? BOOT_TARGETS[0];
}
