import { BootTargetId } from '../types';

export function BrandMarkSvg({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="36" height="36" rx="8" fill="#c2410c" stroke="#fdba74" strokeWidth="2" />
      <rect x="7" y="7" width="26" height="26" rx="5" fill="#1b120c" />
      <path d="M20 11L29 16.2V25.8L20 31L11 25.8V16.2L20 11Z" fill="#ea580c" />
      <path d="M20 11L29 16.2L20 21.4L11 16.2L20 11Z" fill="#fb923c" />
      <path d="M20 21.4L29 16.2V25.8L20 31V21.4Z" fill="#9a3412" />
      <circle cx="20" cy="21" r="3.4" fill="#fff7ed" stroke="#1b120c" strokeWidth="1.5" />
    </svg>
  );
}

export function HeroPipelineSvg({ className = 'w-full h-auto' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 560 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="ChromeOS Flex reven recovery pipeline from official JSON feed to bootable target"
    >
      {/* Solid dark frame inside pure orange hero */}
      <rect x="4" y="4" width="552" height="312" rx="14" fill="#1b120c" stroke="#fdba74" strokeWidth="2" />

      {/* Precision background grid lines (flat solid stroke, zero gradients) */}
      <g stroke="#3a2214" strokeWidth="1">
        <line x1="40" y1="0" x2="40" y2="320" />
        <line x1="120" y1="0" x2="120" y2="320" />
        <line x1="200" y1="0" x2="200" y2="320" />
        <line x1="280" y1="0" x2="280" y2="320" />
        <line x1="360" y1="0" x2="360" y2="320" />
        <line x1="440" y1="0" x2="440" y2="320" />
        <line x1="520" y1="0" x2="520" y2="320" />
        <line x1="0" y1="64" x2="560" y2="64" />
        <line x1="0" y1="128" x2="560" y2="128" />
        <line x1="0" y1="192" x2="560" y2="192" />
        <line x1="0" y1="256" x2="560" y2="256" />
      </g>

      {/* Top label bar */}
      <rect x="24" y="22" width="512" height="30" rx="6" fill="#2b190f" stroke="#c2410c" strokeWidth="1.5" />
      <rect x="34" y="31" width="12" height="12" rx="3" fill="#f97316" />
      <text x="56" y="42" fill="#ffedd5" fontSize="11" fontFamily="JetBrains Mono, monospace" fontWeight="600">
        reven recovery pipeline · cloudready_recovery2.json
      </text>

      {/* Node 1: Official JSON Feed */}
      <g transform="translate(26, 86)">
        <rect x="0" y="0" width="144" height="148" rx="10" fill="#28170d" stroke="#f97316" strokeWidth="2" />
        <rect x="12" y="12" width="120" height="24" rx="5" fill="#c2410c" />
        <text x="72" y="28" textAnchor="middle" fill="#ffffff" fontSize="11" fontFamily="DM Sans, sans-serif" fontWeight="700">
          1. Recovery Feed
        </text>
        <rect x="14" y="50" width="116" height="18" rx="3" fill="#140c07" stroke="#7c2d12" strokeWidth="1" />
        <text x="22" y="63" fill="#fdba74" fontSize="10" fontFamily="JetBrains Mono, monospace">
          stable-channel
        </text>
        <rect x="14" y="76" width="116" height="18" rx="3" fill="#140c07" stroke="#ea580c" strokeWidth="1" />
        <text x="22" y="89" fill="#ffedd5" fontSize="10" fontFamily="JetBrains Mono, monospace">
          beta-channel
        </text>
        <rect x="14" y="102" width="116" height="18" rx="3" fill="#140c07" stroke="#7c2d12" strokeWidth="1" />
        <text x="22" y="115" fill="#fdba74" fontSize="10" fontFamily="JetBrains Mono, monospace">
          dev-channel
        </text>
        <text x="72" y="138" textAnchor="middle" fill="#d6a27e" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
          board: reven
        </text>
      </g>

      {/* Connector 1 -> 2 */}
      <g stroke="#fb923c" strokeWidth="2.5">
        <line x1="172" y1="160" x2="202" y2="160" />
        <polygon points="200,154 210,160 200,166" fill="#fb923c" stroke="none" />
      </g>

      {/* Node 2: Raw .bin.zip -> GPT .bin */}
      <g transform="translate(212, 86)">
        <rect x="0" y="0" width="136" height="148" rx="10" fill="#c2410c" stroke="#ffedd5" strokeWidth="2" />
        <rect x="12" y="12" width="112" height="24" rx="5" fill="#1b120c" />
        <text x="68" y="28" textAnchor="middle" fill="#ffedd5" fontSize="11" fontFamily="DM Sans, sans-serif" fontWeight="700">
          2. .bin.zip Image
        </text>
        {/* Disk platter / stacked GPT blocks */}
        <rect x="24" y="52" width="88" height="16" rx="3" fill="#ffedd5" />
        <text x="68" y="64" textAnchor="middle" fill="#7c2d12" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fontWeight="600">
          EFI-SYSTEM (p12)
        </text>
        <rect x="24" y="72" width="42" height="16" rx="3" fill="#fb923c" />
        <text x="45" y="84" textAnchor="middle" fill="#1c0f07" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fontWeight="600">
          KERN-A
        </text>
        <rect x="70" y="72" width="42" height="16" rx="3" fill="#fdba74" />
        <text x="91" y="84" textAnchor="middle" fill="#1c0f07" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fontWeight="600">
          KERN-B
        </text>
        <rect x="24" y="92" width="88" height="18" rx="3" fill="#1b120c" stroke="#fdba74" strokeWidth="1" />
        <text x="68" y="105" textAnchor="middle" fill="#ffedd5" fontSize="9" fontFamily="JetBrains Mono, monospace">
          ROOT-A / STATE
        </text>
        <text x="68" y="138" textAnchor="middle" fill="#ffedd5" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fontWeight="600">
          12-part GPT disk
        </text>
      </g>

      {/* Connector 2 -> 3 */}
      <g stroke="#fb923c" strokeWidth="2.5">
        <line x1="350" y1="160" x2="380" y2="160" />
        <polygon points="378,154 388,160 378,166" fill="#fb923c" stroke="none" />
      </g>

      {/* Node 3: Boot Targets */}
      <g transform="translate(390, 86)">
        <rect x="0" y="0" width="144" height="148" rx="10" fill="#28170d" stroke="#f97316" strokeWidth="2" />
        <rect x="12" y="12" width="120" height="24" rx="5" fill="#c2410c" />
        <text x="72" y="28" textAnchor="middle" fill="#ffffff" fontSize="11" fontFamily="DM Sans, sans-serif" fontWeight="700">
          3. Ready Target
        </text>
        <g fontSize="9.5" fontFamily="JetBrains Mono, monospace" fontWeight="600">
          <rect x="14" y="48" width="54" height="24" rx="4" fill="#ea580c" />
          <text x="41" y="64" textAnchor="middle" fill="#ffffff">.bin</text>
          <rect x="76" y="48" width="54" height="24" rx="4" fill="#9a3412" />
          <text x="103" y="64" textAnchor="middle" fill="#ffedd5">.img</text>

          <rect x="14" y="79" width="54" height="24" rx="4" fill="#9a3412" />
          <text x="41" y="95" textAnchor="middle" fill="#ffedd5">.vdi</text>
          <rect x="76" y="79" width="54" height="24" rx="4" fill="#ea580c" />
          <text x="103" y="95" textAnchor="middle" fill="#ffffff">.qcow2</text>

          <rect x="14" y="110" width="54" height="24" rx="4" fill="#ea580c" />
          <text x="41" y="126" textAnchor="middle" fill="#ffffff">.vmdk</text>
          <rect x="76" y="110" width="54" height="24" rx="4" fill="#140c07" stroke="#fb923c" strokeWidth="1.2" />
          <text x="103" y="126" textAnchor="middle" fill="#fdba74">.iso*</text>
        </g>
      </g>

      {/* Bottom script export bar */}
      <rect x="26" y="256" width="508" height="36" rx="8" fill="#2b190f" stroke="#ea580c" strokeWidth="1.5" />
      <rect x="38" y="266" width="66" height="16" rx="4" fill="#c2410c" />
      <text x="71" y="278" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fontWeight="600">
        BASH .SH
      </text>
      <rect x="112" y="266" width="90" height="16" rx="4" fill="#ea580c" />
      <text x="157" y="278" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fontWeight="600">
        POWERSHELL .PS1
      </text>
      <text x="216" y="278" fill="#ffedd5" fontSize="11" fontFamily="DM Sans, sans-serif" fontWeight="500">
        Zero CLI required in browser · Export one-click setup scripts
      </text>
    </svg>
  );
}

export function TargetSchematicSvg({
  targetId,
  className = 'w-16 h-12 shrink-0',
}: {
  targetId: BootTargetId;
  className?: string;
}) {
  if (targetId === 'usb') {
    return (
      <svg viewBox="0 0 80 56" fill="none" className={className} aria-hidden="true">
        <rect x="2" y="2" width="76" height="52" rx="8" fill="#1b120c" stroke="#f97316" strokeWidth="2" />
        <rect x="14" y="19" width="16" height="18" rx="2" fill="#fdba74" stroke="#7c2d12" strokeWidth="1.5" />
        <rect x="18" y="23" width="4" height="4" fill="#1b120c" />
        <rect x="18" y="30" width="4" height="4" fill="#1b120c" />
        <rect x="30" y="15" width="36" height="26" rx="4" fill="#c2410c" stroke="#ffedd5" strokeWidth="1.5" />
        <rect x="37" y="22" width="22" height="12" rx="2" fill="#ea580c" />
        <text x="48" y="31" textAnchor="middle" fill="#ffffff" fontSize="8" fontFamily="JetBrains Mono, monospace" fontWeight="700">
          .bin
        </text>
      </svg>
    );
  }

  if (targetId === 'ventoy') {
    return (
      <svg viewBox="0 0 80 56" fill="none" className={className} aria-hidden="true">
        <rect x="2" y="2" width="76" height="52" rx="8" fill="#1b120c" stroke="#f97316" strokeWidth="2" />
        <rect x="12" y="10" width="56" height="10" rx="2" fill="#c2410c" />
        <text x="40" y="18" textAnchor="middle" fill="#ffffff" fontSize="7" fontFamily="JetBrains Mono, monospace" fontWeight="700">
          VENTOY UEFI
        </text>
        <rect x="12" y="23" width="56" height="8" rx="2" fill="#ea580c" />
        <rect x="12" y="34" width="56" height="8" rx="2" fill="#7c2d12" />
        <text x="40" y="30" textAnchor="middle" fill="#fff7ed" fontSize="6.5" fontFamily="JetBrains Mono, monospace" fontWeight="700">
          reven.img
        </text>
        <text x="40" y="40.5" textAnchor="middle" fill="#fdba74" fontSize="6" fontFamily="JetBrains Mono, monospace">
          multi-boot slot
        </text>
      </svg>
    );
  }

  if (targetId === 'virtualbox') {
    return (
      <svg viewBox="0 0 80 56" fill="none" className={className} aria-hidden="true">
        <rect x="2" y="2" width="76" height="52" rx="8" fill="#1b120c" stroke="#f97316" strokeWidth="2" />
        <polygon points="40,10 62,21 40,32 18,21" fill="#fb923c" stroke="#1b120c" strokeWidth="1" />
        <polygon points="18,21 40,32 40,46 18,35" fill="#c2410c" stroke="#1b120c" strokeWidth="1" />
        <polygon points="62,21 40,32 40,46 62,35" fill="#9a3412" stroke="#1b120c" strokeWidth="1" />
        <rect x="27" y="16" width="26" height="10" rx="2" fill="#1b120c" />
        <text x="40" y="23.5" textAnchor="middle" fill="#ffedd5" fontSize="7" fontFamily="JetBrains Mono, monospace" fontWeight="700">
          .vdi
        </text>
      </svg>
    );
  }

  if (targetId === 'qemu') {
    return (
      <svg viewBox="0 0 80 56" fill="none" className={className} aria-hidden="true">
        <rect x="2" y="2" width="76" height="52" rx="8" fill="#1b120c" stroke="#f97316" strokeWidth="2" />
        <rect x="11" y="11" width="58" height="34" rx="4" fill="#28170d" stroke="#ea580c" strokeWidth="1.5" />
        <rect x="16" y="16" width="18" height="24" rx="2" fill="#c2410c" />
        <text x="25" y="30" textAnchor="middle" fill="#ffffff" fontSize="7" fontFamily="JetBrains Mono, monospace" fontWeight="700">
          KVM
        </text>
        <rect x="38" y="16" width="26" height="10" rx="2" fill="#fb923c" />
        <text x="51" y="23.5" textAnchor="middle" fill="#1b120c" fontSize="6.5" fontFamily="JetBrains Mono, monospace" fontWeight="700">
          OVMF
        </text>
        <rect x="38" y="30" width="26" height="10" rx="2" fill="#ea580c" />
        <text x="51" y="37.5" textAnchor="middle" fill="#ffffff" fontSize="6.5" fontFamily="JetBrains Mono, monospace" fontWeight="700">
          .qcow2
        </text>
      </svg>
    );
  }

  if (targetId === 'vmware') {
    return (
      <svg viewBox="0 0 80 56" fill="none" className={className} aria-hidden="true">
        <rect x="2" y="2" width="76" height="52" rx="8" fill="#1b120c" stroke="#f97316" strokeWidth="2" />
        <rect x="14" y="12" width="32" height="24" rx="4" fill="#9a3412" stroke="#fdba74" strokeWidth="1.5" />
        <rect x="34" y="20" width="32" height="24" rx="4" fill="#c2410c" stroke="#ffedd5" strokeWidth="1.5" />
        <text x="50" y="35" textAnchor="middle" fill="#ffffff" fontSize="7.5" fontFamily="JetBrains Mono, monospace" fontWeight="700">
          .vmdk
        </text>
        <text x="27" y="23" textAnchor="middle" fill="#ffedd5" fontSize="6.5" fontFamily="JetBrains Mono, monospace" fontWeight="700">
          EFI
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 80 56" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="76" height="52" rx="8" fill="#1b120c" stroke="#fb923c" strokeWidth="2" strokeDasharray="4 2" />
      <circle cx="40" cy="28" r="18" fill="#c2410c" stroke="#fdba74" strokeWidth="2" />
      <circle cx="40" cy="28" r="6" fill="#1b120c" stroke="#ffedd5" strokeWidth="1.5" />
      <rect x="24" y="36" width="32" height="11" rx="2" fill="#1b120c" stroke="#fb923c" strokeWidth="1" />
      <text x="40" y="44" textAnchor="middle" fill="#fdba74" fontSize="7" fontFamily="JetBrains Mono, monospace" fontWeight="700">
        .iso*
      </text>
    </svg>
  );
}

export function GptLayoutDiagramSvg({ className = 'w-full h-auto' }: { className?: string }) {
  const partitions = [
    { label: 'p1 STATE', width: 92, fill: '#c2410c', fg: '#ffffff' },
    { label: 'p2 KERN-A', width: 48, fill: '#ea580c', fg: '#ffffff' },
    { label: 'p3 ROOT-A', width: 84, fill: '#fb923c', fg: '#1b120c' },
    { label: 'p4 KERN-B', width: 48, fill: '#ea580c', fg: '#ffffff' },
    { label: 'p5 ROOT-B', width: 84, fill: '#fdba74', fg: '#1b120c' },
    { label: 'p6-p11 RES', width: 64, fill: '#7c2d12', fg: '#ffedd5' },
    { label: 'p12 EFI-SYS', width: 80, fill: '#ffedd5', fg: '#7c2d12' },
  ];

  let xCursor = 24;

  return (
    <svg
      viewBox="0 0 560 156"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="ChromeOS Flex 12-partition GPT disk layout compared to read-only ISO 9660"
    >
      <rect x="2" y="2" width="556" height="152" rx="10" fill="#1b120c" stroke="#ea580c" strokeWidth="2" />
      <text x="24" y="28" fill="#ffedd5" fontSize="11.5" fontFamily="DM Sans, sans-serif" fontWeight="700">
        ChromeOS Flex Disk Image (12-Partition Writable GPT Layout)
      </text>

      {partitions.map((p) => {
        const rectX = xCursor;
        xCursor += p.width + 2;
        return (
          <g key={p.label}>
            <rect x={rectX} y="40" width={p.width} height="34" rx="4" fill={p.fill} />
            <text
              x={rectX + p.width / 2}
              y="61"
              textAnchor="middle"
              fill={p.fg}
              fontSize="8.5"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="700"
            >
              {p.label}
            </text>
          </g>
        );
      })}

      <text x="24" y="98" fill="#fdba74" fontSize="11" fontFamily="DM Sans, sans-serif" fontWeight="600">
        Standard Optical ISO 9660 (Read-Only Single Volume)
      </text>
      <rect x="24" y="108" width="512" height="28" rx="4" fill="#2b190f" stroke="#7c2d12" strokeWidth="1.5" strokeDasharray="5 3" />
      <text x="280" y="126" textAnchor="middle" fill="#d6a27e" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
        El Torito Read-Only CD-ROM Container (no writable STATE or A/B GPT partitions)
      </text>
    </svg>
  );
}
