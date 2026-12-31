import { ChannelType, RawRecoveryEntry, RecoveryBuild } from '../types';

export const OFFICIAL_RECOVERY_FEED_URL =
  'https://dl.google.com/dl/edgedl/chromeos/recovery/cloudready_recovery2.json';

export const FLEX_BOARD_NAME = 'reven';

/**
 * Verified snapshot pulled directly from Google's official cloudready_recovery2.json.
 * Used strictly as an offline fallback if the backend server and browser cannot reach Google.
 */
export const CACHED_FALLBACK_BUILDS: RecoveryBuild[] = [
  {
    id: 'cached-stable-reven',
    channel: 'stable',
    channelLabel: 'Stable',
    chromeVersion: '158.0.8127.135',
    platformVersion: '16868.39.0',
    board: 'reven',
    filename: 'chromeos_16868.39.0_reven_recovery_stable-channel_RevenMPKeys-v11.bin.zip',
    url: 'https://dl.google.com/dl/edgedl/chromeos/recovery/chromeos_16868.39.0_reven_recovery_stable-channel_RevenMPKeys-v11.bin.zip',
    zipFilesizeBytes: 1357594618,
    uncompressedBytes: 9523261952,
    sha1: 'd01e6af20189455a1667f12ee0dc1295547368cc',
    md5: '7f694eaf80e494a9bf8b96f3e7f45ab2',
    model: 'ChromeOS Flex',
    manufacturer: 'Google ChromeOS Flex',
    name: 'ChromeOS Flex',
    hwidMatches: ['^REVEN($|-.*)'],
    desc: 'Recommended official release for everyday deployment across certified PCs, Macs, and VMs.',
    releaseNote: 'Verified snapshot from official Google recovery feed. Backend refreshes live automatically.',
  },
  {
    id: 'cached-beta-reven',
    channel: 'beta',
    channelLabel: 'Beta',
    chromeVersion: '160.0.8195.41',
    platformVersion: '16905.17.0',
    board: 'reven',
    filename: 'chromeos_16905.17.0_reven_recovery_beta-channel_RevenMPKeys-v11.bin.zip',
    url: 'https://dl.google.com/dl/edgedl/chromeos/recovery/chromeos_16905.17.0_reven_recovery_beta-channel_RevenMPKeys-v11.bin.zip',
    zipFilesizeBytes: 1347982104,
    uncompressedBytes: 9523261952,
    sha1: '0a5bddfd7eff8bd0fc7e1c41576b5a86689c7ead',
    md5: '88bc32fd2704f83e901770be434cc9aa',
    model: 'ChromeOS Flex',
    manufacturer: 'Google ChromeOS Flex',
    name: 'ChromeOS Flex',
    hwidMatches: ['^REVEN($|-.*)'],
    desc: 'Preview upcoming kernel drivers, graphics updates, and features ahead of Stable rollout.',
    releaseNote: 'Verified snapshot from official Google recovery feed. Best for testing newer hardware.',
  },
  {
    id: 'cached-dev-reven',
    channel: 'dev',
    channelLabel: 'Dev',
    chromeVersion: '161.0.8210.0_pre1766068',
    platformVersion: '16916.0.0',
    board: 'reven',
    filename: 'chromeos_16916.0.0_reven_recovery_dev-channel_RevenMPKeys-v11.bin.zip',
    url: 'https://dl.google.com/dl/edgedl/chromeos/recovery/chromeos_16916.0.0_reven_recovery_dev-channel_RevenMPKeys-v11.bin.zip',
    zipFilesizeBytes: 1342292726,
    uncompressedBytes: 9523261952,
    sha1: '02616f2703ccf15bdf0a3c5bdd7c8ef97a051cd9',
    md5: 'f10a8dd4fd6f07abfb4c810c511dd2dc',
    model: 'ChromeOS Flex',
    manufacturer: 'Google ChromeOS Flex',
    name: 'ChromeOS Flex',
    hwidMatches: ['^REVEN($|-.*)'],
    desc: 'Earliest public build with bleeding-edge platform changes; expect occasional instability.',
    releaseNote: 'Verified snapshot from official Google recovery feed. Use a separate USB or VM snapshot.',
  },
  {
    id: 'cached-ltr-reven',
    channel: 'ltr',
    channelLabel: 'LTS',
    chromeVersion: '150.0.7871.290',
    platformVersion: '16700.71.0',
    board: 'reven',
    filename: 'chromeos_16700.71.0_reven_recovery_lts-channel_RevenMPKeys-v11.bin.zip',
    url: 'https://dl.google.com/dl/edgedl/chromeos/recovery/chromeos_16700.71.0_reven_recovery_lts-channel_RevenMPKeys-v11.bin.zip',
    zipFilesizeBytes: 1327208674,
    uncompressedBytes: 9523261952,
    sha1: '773c559c6fa9f91caef49927456f81e929cbff4d',
    md5: 'aa215fcba174ab7e92a4875acd6ab83b',
    model: 'ChromeOS Flex',
    manufacturer: 'Google ChromeOS Flex',
    name: 'ChromeOS Flex',
    hwidMatches: ['^REVEN($|-.*)'],
    desc: 'Long-Term Support release designed for managed fleets and extended stability cycles.',
    releaseNote: 'Verified snapshot from official Google recovery feed.',
  },
  {
    id: 'cached-ltc-reven',
    channel: 'ltc',
    channelLabel: 'LTC',
    chromeVersion: '150.0.7871.290',
    platformVersion: '16700.71.0',
    board: 'reven',
    filename: 'chromeos_16700.71.0_reven_recovery_ltc-channel_RevenMPKeys-v11.bin.zip',
    url: 'https://dl.google.com/dl/edgedl/chromeos/recovery/chromeos_16700.71.0_reven_recovery_ltc-channel_RevenMPKeys-v11.bin.zip',
    zipFilesizeBytes: 1327208109,
    uncompressedBytes: 9523261952,
    sha1: 'aa107a9ed1ffd24d7b31108fc78c6e655ac38caa',
    md5: '857de3e482307a1051f2f2828e676952',
    model: 'ChromeOS Flex',
    manufacturer: 'Google ChromeOS Flex',
    name: 'ChromeOS Flex',
    hwidMatches: ['^REVEN($|-.*)'],
    desc: 'Long-Term Support Candidate build for validating upcoming LTS updates before rollout.',
    releaseNote: 'Verified snapshot from official Google recovery feed.',
  },
];

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return 'Unknown';
  }
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, exponent);
  return `${value >= 100 || exponent === 0 ? value.toFixed(0) : value.toFixed(2)} ${units[exponent]}`;
}

export function extractFilenameFromUrl(url: string, fallback: string): string {
  try {
    const parsed = new URL(url);
    const segments = parsed.pathname.split('/').filter(Boolean);
    const last = segments[segments.length - 1];
    return last && last.length > 0 ? last : fallback;
  } catch {
    const parts = url.split('/').filter(Boolean);
    return parts[parts.length - 1] || fallback;
  }
}

function normalizeChannel(rawChannel?: string, filename?: string, name?: string): ChannelType | null {
  const combined = `${rawChannel ?? ''} ${filename ?? ''} ${name ?? ''}`.toLowerCase();
  if (combined.includes('lts-channel') || combined.includes('ltr')) {
    return 'ltr';
  }
  if (combined.includes('ltc-channel') || combined.includes('ltc')) {
    return 'ltc';
  }
  if (combined.includes('dev-channel') || combined.includes('dev')) {
    return 'dev';
  }
  if (combined.includes('beta-channel') || combined.includes('beta')) {
    return 'beta';
  }
  if (combined.includes('stable-channel') || combined.includes('stable')) {
    return 'stable';
  }
  return null;
}

function sanitizeHttpsUrl(candidate?: string): string | null {
  if (!candidate || typeof candidate !== 'string') {
    return null;
  }
  try {
    const parsed = new URL(candidate.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export interface ParseFeedResult {
  builds: RecoveryBuild[];
  totalEntriesInspected: number;
  error?: string;
}

export function parseRecoveryFeedJson(rawPayload: unknown, sourceLabel: 'live' | 'manual'): ParseFeedResult {
  let entries: RawRecoveryEntry[] = [];

  if (Array.isArray(rawPayload)) {
    entries = rawPayload as RawRecoveryEntry[];
  } else if (rawPayload && typeof rawPayload === 'object') {
    const record = rawPayload as Record<string, unknown>;
    if (Array.isArray(record.images)) {
      entries = record.images as RawRecoveryEntry[];
    } else if (Array.isArray(record.recovery)) {
      entries = record.recovery as RawRecoveryEntry[];
    } else if (typeof record.url === 'string') {
      entries = [record as RawRecoveryEntry];
    }
  }

  if (entries.length === 0) {
    return {
      builds: [],
      totalEntriesInspected: 0,
      error: 'Expected a JSON array from cloudready_recovery2.json containing ChromeOS Flex entries.',
    };
  }

  const byChannel = new Map<ChannelType, RecoveryBuild>();

  entries.forEach((entry, index) => {
    const url = sanitizeHttpsUrl(entry.url);
    if (!url) {
      return;
    }
    const filename =
      entry.file && entry.file.trim().length > 0
        ? `${entry.file.trim()}${entry.file.trim().endsWith('.zip') ? '' : '.zip'}`
        : extractFilenameFromUrl(url, `chromeos_flex_reven_${index}.bin.zip`);

    const isReven =
      filename.toLowerCase().includes('reven') ||
      (entry.model ?? '').toLowerCase().includes('flex') ||
      (entry.name ?? '').toLowerCase().includes('flex') ||
      (entry.hwidmatch ?? '').toLowerCase().includes('reven');

    if (!isReven && entries.length > 5) {
      return;
    }

    const channel = normalizeChannel(entry.channel, filename, entry.name) ?? 'stable';
    const labelMap: Record<ChannelType, string> = {
      stable: 'Stable',
      beta: 'Beta',
      dev: 'Dev',
      ltr: 'LTS',
      ltc: 'LTC',
    };
    const descMap: Record<ChannelType, string> = {
      stable: 'Recommended official release for everyday deployment across certified PCs, Macs, and VMs.',
      beta: 'Preview upcoming kernel drivers, graphics updates, and features ahead of Stable rollout.',
      dev: 'Earliest public build with bleeding-edge platform changes; expect occasional instability.',
      ltr: 'Long-Term Support release designed for managed fleets and extended stability cycles.',
      ltc: 'Long-Term Support Candidate build for validating upcoming LTS updates before rollout.',
    };

    const parsedBuild: RecoveryBuild = {
      id: `${sourceLabel}-${channel}-${entry.version ?? index}`,
      channel,
      channelLabel: labelMap[channel],
      chromeVersion: (entry.chrome_version ?? '').trim() || 'Unknown',
      platformVersion: (entry.version ?? '').trim() || 'Unknown',
      board: 'reven',
      filename,
      url,
      zipFilesizeBytes: typeof entry.zipfilesize === 'number' ? entry.zipfilesize : 0,
      uncompressedBytes: typeof entry.filesize === 'number' ? entry.filesize : 0,
      sha1: (entry.sha1 ?? '').trim() || 'Not provided',
      md5: entry.md5?.trim(),
      model: (entry.model ?? 'ChromeOS Flex').trim(),
      manufacturer: (entry.manufacturer ?? 'Google ChromeOS Flex').trim(),
      name: (entry.name ?? 'ChromeOS Flex').trim(),
      hwidMatches: entry.hwidmatch ? entry.hwidmatch.split('|').filter(Boolean) : ['^REVEN($|-.*)'],
      desc: (entry.desc ?? '').trim() || descMap[channel],
      releaseNote:
        sourceLabel === 'live'
          ? 'Fetched live from Google cloudready_recovery2.json.'
          : 'Loaded from user-provided JSON payload.',
    };

    if (!byChannel.has(channel)) {
      byChannel.set(channel, parsedBuild);
    }
  });

  const ordered: ChannelType[] = ['stable', 'beta', 'dev', 'ltr', 'ltc'];
  const builds = ordered.map((ch) => byChannel.get(ch)).filter((b): b is RecoveryBuild => Boolean(b));

  if (builds.length === 0) {
    return {
      builds: [],
      totalEntriesInspected: entries.length,
      error: 'No valid ChromeOS Flex (reven) entries with download URLs were found in the JSON.',
    };
  }

  return {
    builds,
    totalEntriesInspected: entries.length,
  };
}

export function getBinFilename(zipFilename: string): string {
  if (zipFilename.toLowerCase().endsWith('.bin.zip')) {
    return zipFilename.slice(0, -4);
  }
  if (zipFilename.toLowerCase().endsWith('.zip')) {
    return `${zipFilename.slice(0, -4)}.bin`;
  }
  return `${zipFilename}.bin`;
}

export function getSampleRawJson(): string {
  return JSON.stringify(
    CACHED_FALLBACK_BUILDS.slice(0, 3).map((b) => ({
      channel: b.channel.toUpperCase(),
      chrome_version: b.chromeVersion,
      version: b.platformVersion,
      file: getBinFilename(b.filename),
      filesize: b.uncompressedBytes,
      zipfilesize: b.zipFilesizeBytes,
      hwidmatch: b.hwidMatches.join('|'),
      manufacturer: b.manufacturer,
      md5: b.md5,
      model: b.model,
      name: b.name,
      sha1: b.sha1,
      url: b.url,
    })),
    null,
    2
  );
}
