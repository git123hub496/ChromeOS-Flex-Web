import express from 'express';
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const OFFICIAL_FEED_URL = 'https://dl.google.com/dl/edgedl/chromeos/recovery/cloudready_recovery2.json';
const ALLOWED_HOST = 'dl.google.com';
const ALLOWED_PATH_PREFIX = '/dl/edgedl/chromeos/recovery/';
const FEED_CACHE_TTL_MS = 5 * 60 * 1000;

type ChannelKey = 'stable' | 'beta' | 'dev' | 'ltr' | 'ltc';

interface FeedRawItem {
  channel?: string;
  desc?: string;
  file?: string;
  filesize?: number;
  zipfilesize?: number;
  hwidmatch?: string;
  manufacturer?: string;
  md5?: string;
  model?: string;
  name?: string;
  sha1?: string;
  url?: string;
  version?: string;
  chrome_version?: string;
}

interface NormalizedBuild {
  id: string;
  channel: ChannelKey;
  channelLabel: string;
  chromeVersion: string;
  platformVersion: string;
  board: string;
  filename: string;
  url: string;
  zipFilesizeBytes: number;
  uncompressedBytes: number;
  sha1: string;
  md5: string;
  model: string;
  manufacturer: string;
  name: string;
  hwidMatches: string[];
  desc: string;
  releaseNote: string;
}

interface VerificationResult {
  exists: boolean;
  status: number;
  statusText: string;
  contentLength: number | null;
  lastModified: string | null;
  etag: string | null;
  acceptRanges: boolean;
  contentType: string | null;
  checkedAt: string;
  url: string;
}

interface ZipEntryPreview {
  filename: string;
  compressedBytes: number;
  uncompressedBytes: number;
  compressionMethod: string;
}

interface ZipInspectionResult {
  url: string;
  remoteTotalBytes: number;
  entries: ZipEntryPreview[];
  inspectedAt: string;
}

interface RunnerLogEntry {
  timestamp: string;
  level: 'info' | 'ok' | 'warn' | 'error';
  step: string;
  message: string;
}

interface RunnerJob {
  id: string;
  status: 'running' | 'completed' | 'failed';
  channel: ChannelKey;
  targetId: string;
  startedAt: string;
  finishedAt: string | null;
  logs: RunnerLogEntry[];
  build: NormalizedBuild | null;
  verification: VerificationResult | null;
  zipInspection: ZipInspectionResult | null;
  bashScript: string | null;
  powershellScript: string | null;
  bashFilename: string;
  psFilename: string;
  error: string | null;
}

interface ToolStatus {
  name: string;
  available: boolean;
  version: string | null;
}

const feedCache: {
  fetchedAt: number;
  builds: NormalizedBuild[];
  rawCount: number;
} = {
  fetchedAt: 0,
  builds: [],
  rawCount: 0,
};

const runnerJobs = new Map<string, RunnerJob>();

function validateGoogleRecoveryUrl(candidate: unknown): URL | null {
  if (typeof candidate !== 'string' || candidate.trim().length === 0) {
    return null;
  }
  try {
    const parsed = new URL(candidate.trim());
    if (parsed.protocol !== 'https:') {
      return null;
    }
    if (parsed.hostname !== ALLOWED_HOST) {
      return null;
    }
    if (!parsed.pathname.startsWith(ALLOWED_PATH_PREFIX)) {
      return null;
    }
    if (!parsed.pathname.toLowerCase().endsWith('.bin.zip')) {
      return null;
    }
    if (parsed.pathname.includes('..') || parsed.pathname.includes('\\')) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function mapChannelKey(rawChannel: string | undefined, filename: string): ChannelKey {
  const token = `${rawChannel ?? ''} ${filename}`.toLowerCase();
  if (token.includes('lts-channel') || token.includes('ltr')) {
    return 'ltr';
  }
  if (token.includes('ltc-channel') || token.includes('ltc')) {
    return 'ltc';
  }
  if (token.includes('dev-channel') || token.includes('dev')) {
    return 'dev';
  }
  if (token.includes('beta-channel') || token.includes('beta')) {
    return 'beta';
  }
  return 'stable';
}

const CHANNEL_META: Record<ChannelKey, { label: string; desc: string }> = {
  stable: {
    label: 'Stable',
    desc: 'Recommended official release for everyday deployment across certified PCs, Macs, and VMs.',
  },
  beta: {
    label: 'Beta',
    desc: 'Preview upcoming kernel drivers, graphics updates, and features ahead of Stable rollout.',
  },
  dev: {
    label: 'Dev',
    desc: 'Earliest public build with bleeding-edge platform changes; expect occasional instability.',
  },
  ltr: {
    label: 'LTS',
    desc: 'Long-Term Support release designed for managed fleets and extended stability cycles.',
  },
  ltc: {
    label: 'LTC',
    desc: 'Long-Term Support Candidate build for validating upcoming LTS updates before rollout.',
  },
};

function normalizeFeed(entries: FeedRawItem[]): NormalizedBuild[] {
  const byChannel = new Map<ChannelKey, NormalizedBuild>();

  entries.forEach((entry, index) => {
    const validUrl = validateGoogleRecoveryUrl(entry.url);
    if (!validUrl) {
      return;
    }
    const urlPathName = validUrl.pathname.split('/').pop() ?? `chromeos_flex_${index}.bin.zip`;
    const filename = urlPathName;
    const channel = mapChannelKey(entry.channel, filename);
    const meta = CHANNEL_META[channel];

    const normalized: NormalizedBuild = {
      id: `live-${channel}-${entry.version ?? index}`,
      channel,
      channelLabel: meta.label,
      chromeVersion: (entry.chrome_version ?? '').trim() || 'Unknown',
      platformVersion: (entry.version ?? '').trim() || 'Unknown',
      board: 'reven',
      filename,
      url: validUrl.toString(),
      zipFilesizeBytes: typeof entry.zipfilesize === 'number' ? entry.zipfilesize : 0,
      uncompressedBytes: typeof entry.filesize === 'number' ? entry.filesize : 0,
      sha1: (entry.sha1 ?? '').trim() || 'Not provided',
      md5: (entry.md5 ?? '').trim(),
      model: (entry.model ?? 'ChromeOS Flex').trim(),
      manufacturer: (entry.manufacturer ?? 'Google ChromeOS Flex').trim(),
      name: (entry.name ?? 'ChromeOS Flex').trim(),
      hwidMatches: entry.hwidmatch ? entry.hwidmatch.split('|').filter(Boolean) : ['^REVEN($|-.*)'],
      desc: (entry.desc ?? '').trim() || meta.desc,
      releaseNote: 'Fetched live from Google cloudready_recovery2.json by the backend machine.',
    };

    if (!byChannel.has(channel)) {
      byChannel.set(channel, normalized);
    }
  });

  const order: ChannelKey[] = ['stable', 'beta', 'dev', 'ltr', 'ltc'];
  return order.map((key) => byChannel.get(key)).filter((item): item is NormalizedBuild => Boolean(item));
}

async function fetchLiveRecoveryBuilds(forceRefresh: boolean): Promise<{
  builds: NormalizedBuild[];
  rawCount: number;
  cached: boolean;
  fetchedAt: string;
}> {
  const now = Date.now();
  if (!forceRefresh && feedCache.builds.length > 0 && now - feedCache.fetchedAt < FEED_CACHE_TTL_MS) {
    return {
      builds: feedCache.builds,
      rawCount: feedCache.rawCount,
      cached: true,
      fetchedAt: new Date(feedCache.fetchedAt).toISOString(),
    };
  }

  const response = await fetch(OFFICIAL_FEED_URL, {
    method: 'GET',
    headers: {
      'User-Agent': 'ChromeOS-Flex-Web-Backend/1.1',
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(12000),
  });

  if (!response.ok) {
    throw new Error(`Google recovery feed returned HTTP ${response.status}`);
  }

  const payload: unknown = await response.json();
  if (!Array.isArray(payload)) {
    throw new Error('Unexpected recovery feed format from Google');
  }

  const builds = normalizeFeed(payload as FeedRawItem[]);
  if (builds.length === 0) {
    throw new Error('No valid reven recovery builds found in feed');
  }

  feedCache.fetchedAt = now;
  feedCache.builds = builds;
  feedCache.rawCount = payload.length;

  return {
    builds,
    rawCount: payload.length,
    cached: false,
    fetchedAt: new Date(now).toISOString(),
  };
}

async function verifyRemoteBuildUrl(validUrl: URL): Promise<VerificationResult> {
  const response = await fetch(validUrl.toString(), {
    method: 'HEAD',
    headers: {
      'User-Agent': 'ChromeOS-Flex-Web-Backend/1.1',
    },
    signal: AbortSignal.timeout(10000),
  });

  const rawLength = response.headers.get('content-length');
  const contentLength = rawLength ? Number(rawLength) : null;

  return {
    exists: response.ok,
    status: response.status,
    statusText: response.statusText || (response.ok ? 'OK' : 'Error'),
    contentLength: contentLength !== null && Number.isFinite(contentLength) ? contentLength : null,
    lastModified: response.headers.get('last-modified'),
    etag: response.headers.get('etag'),
    acceptRanges: (response.headers.get('accept-ranges') ?? '').toLowerCase().includes('bytes'),
    contentType: response.headers.get('content-type'),
    checkedAt: new Date().toISOString(),
    url: validUrl.toString(),
  };
}

function parseZipTailEntries(buffer: Buffer): ZipEntryPreview[] {
  const entries: ZipEntryPreview[] = [];
  // Scan backwards for End of Central Directory (0x06054b50)
  let eocdOffset = -1;
  for (let i = buffer.length - 22; i >= 0; i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    return entries;
  }

  // Scan for Central Directory File Headers (0x02014b50) within fetched tail
  let cursor = 0;
  while (cursor + 46 <= eocdOffset) {
    if (buffer.readUInt32LE(cursor) !== 0x02014b50) {
      cursor += 1;
      continue;
    }
    const methodCode = buffer.readUInt16LE(cursor + 10);
    let compSize = buffer.readUInt32LE(cursor + 20);
    let uncompSize = buffer.readUInt32LE(cursor + 24);
    const nameLen = buffer.readUInt16LE(cursor + 28);
    const extraLen = buffer.readUInt16LE(cursor + 30);
    const commentLen = buffer.readUInt16LE(cursor + 32);

    if (cursor + 46 + nameLen > buffer.length) {
      break;
    }
    const filename = buffer.subarray(cursor + 46, cursor + 46 + nameLen).toString('utf8');

    // Parse ZIP64 extended information extra field (header ID 0x0001) for >4GB .bin images
    const extraStart = cursor + 46 + nameLen;
    const extraEnd = Math.min(extraStart + extraLen, buffer.length);
    let exCursor = extraStart;
    while (exCursor + 4 <= extraEnd) {
      const headerId = buffer.readUInt16LE(exCursor);
      const dataSize = buffer.readUInt16LE(exCursor + 2);
      if (headerId === 0x0001) {
        let fieldOffset = exCursor + 4;
        if (uncompSize === 0xffffffff && fieldOffset + 8 <= extraEnd) {
          uncompSize = Number(buffer.readBigUInt64LE(fieldOffset));
          fieldOffset += 8;
        }
        if (compSize === 0xffffffff && fieldOffset + 8 <= extraEnd) {
          compSize = Number(buffer.readBigUInt64LE(fieldOffset));
        }
        break;
      }
      exCursor += 4 + dataSize;
    }

    const methodMap: Record<number, string> = {
      0: 'Store (uncompressed)',
      8: 'Deflate',
      12: 'BZip2',
      14: 'LZMA',
      93: 'Zstd',
    };

    entries.push({
      filename,
      compressedBytes: compSize,
      uncompressedBytes: uncompSize,
      compressionMethod: methodMap[methodCode] ?? `Method ${methodCode}`,
    });

    cursor = cursor + 46 + nameLen + extraLen + commentLen;
  }

  return entries;
}

async function inspectRemoteZip(validUrl: URL): Promise<ZipInspectionResult> {
  const head = await verifyRemoteBuildUrl(validUrl);
  if (!head.exists) {
    throw new Error(`Remote archive unavailable (HTTP ${head.status})`);
  }

  const rangeRes = await fetch(validUrl.toString(), {
    method: 'GET',
    headers: {
      'User-Agent': 'ChromeOS-Flex-Web-Backend/1.1',
      Range: 'bytes=-65536',
    },
    signal: AbortSignal.timeout(12000),
  });

  if (rangeRes.status !== 206 && rangeRes.status !== 200) {
    throw new Error(`Range inspection failed with HTTP ${rangeRes.status}`);
  }

  const contentRange = rangeRes.headers.get('content-range') ?? '';
  const totalMatch = /\/(\d+)$/.exec(contentRange);
  const remoteTotalBytes = totalMatch
    ? Number(totalMatch[1])
    : head.contentLength ?? 0;

  const arrayBuffer = await rangeRes.arrayBuffer();
  const tailBuffer = Buffer.from(arrayBuffer);
  const entries = parseZipTailEntries(tailBuffer);

  return {
    url: validUrl.toString(),
    remoteTotalBytes,
    entries,
    inspectedAt: new Date().toISOString(),
  };
}

function checkTool(binary: string, flag: string): Promise<ToolStatus> {
  return new Promise((resolve) => {
    execFile(binary, [flag], { timeout: 2500 }, (error, stdout, stderr) => {
      if (error && (error as NodeJS.ErrnoException).code === 'ENOENT') {
        resolve({ name: binary, available: false, version: null });
        return;
      }
      const firstLine = `${stdout ?? ''}\n${stderr ?? ''}`
        .split('\n')
        .map((line) => line.trim())
        .find(Boolean);
      resolve({
        name: binary,
        available: true,
        version: firstLine ? firstLine.slice(0, 72) : 'Installed',
      });
    });
  });
}

function escapeBashSingle(value: string): string {
  return `'${value.replace(/'/g, "'\\''")}'`;
}

function escapePsSingle(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

function buildServerBashScript(build: NormalizedBuild, targetId: string): string {
  const binName = build.filename.replace(/\.zip$/i, '');
  const lines = [
    '#!/usr/bin/env bash',
    '# ChromeOS Flex Web Backend - Verified Setup Script (Bash)',
    `# Channel: ${build.channelLabel} (ChromeOS ${build.chromeVersion} / Platform ${build.platformVersion})`,
    `# Target:  ${targetId}`,
    `# Source:  ${build.url}`,
    'set -euo pipefail',
    '',
    'OUTPUT_DIR="./chromeos-flex"',
    `ZIP_URL=${escapeBashSingle(build.url)}`,
    `ZIP_FILE=${escapeBashSingle(build.filename)}`,
    `BIN_FILE=${escapeBashSingle(binName)}`,
    'mkdir -p "$OUTPUT_DIR"',
    'cd "$OUTPUT_DIR"',
    'curl -fL --retry 3 --continue-at - -o "$ZIP_FILE" "$ZIP_URL"',
    'unzip -o "$ZIP_FILE"',
  ];

  if (targetId === 'ventoy') {
    lines.push('mv -f "$BIN_FILE" "${BIN_FILE%.bin}.img"');
  } else if (targetId === 'virtualbox') {
    lines.push('VBoxManage convertfromraw "$BIN_FILE" "${BIN_FILE%.bin}.vdi" --format VDI');
  } else if (targetId === 'qemu') {
    lines.push('qemu-img convert -p -f raw -O qcow2 "$BIN_FILE" "${BIN_FILE%.bin}.qcow2"');
  } else if (targetId === 'vmware') {
    lines.push('qemu-img convert -p -f raw -O vmdk -o subformat=monolithicSparse "$BIN_FILE" "${BIN_FILE%.bin}.vmdk"');
  } else if (targetId === 'iso') {
    lines.push('mkdir -p ./iso_stage && cp -f "$BIN_FILE" ./iso_stage/chromeos-flex-reven.img');
    lines.push('xorriso -as mkisofs -volid "CHROMEOS_FLEX_REVEN" -output "${BIN_FILE%.bin}-hybrid.iso" -joliet -rock ./iso_stage');
    lines.push('rm -rf ./iso_stage');
  }
  lines.push('echo "Ready in $(pwd)"');
  lines.push('');
  return lines.join('\n');
}

function buildServerPsScript(build: NormalizedBuild, targetId: string): string {
  const binName = build.filename.replace(/\.zip$/i, '');
  const lines = [
    '# ChromeOS Flex Web Backend - Verified Setup Script (PowerShell)',
    `# Channel: ${build.channelLabel} (ChromeOS ${build.chromeVersion} / Platform ${build.platformVersion})`,
    `# Target:  ${targetId}`,
    `# Source:  ${build.url}`,
    '$ErrorActionPreference = "Stop"',
    '$OutputDir = ".\\chromeos-flex"',
    `$ZipUrl = ${escapePsSingle(build.url)}`,
    `$ZipFile = ${escapePsSingle(build.filename)}`,
    `$BinFile = ${escapePsSingle(binName)}`,
    'if (-not (Test-Path -LiteralPath $OutputDir)) { New-Item -ItemType Directory -Path $OutputDir | Out-Null }',
    'Set-Location -LiteralPath $OutputDir',
    'Invoke-WebRequest -Uri $ZipUrl -OutFile $ZipFile -UseBasicParsing',
    'Expand-Archive -LiteralPath $ZipFile -DestinationPath "." -Force',
  ];

  if (targetId === 'ventoy') {
    lines.push('Move-Item -LiteralPath $BinFile -Destination ([System.IO.Path]::ChangeExtension($BinFile, ".img")) -Force');
  } else if (targetId === 'virtualbox') {
    lines.push('& "C:\\Program Files\\Oracle\\VirtualBox\\VBoxManage.exe" convertfromraw $BinFile ([System.IO.Path]::ChangeExtension($BinFile, ".vdi")) --format VDI');
  } else if (targetId === 'qemu') {
    lines.push('& "C:\\Program Files\\qemu\\qemu-img.exe" convert -p -f raw -O qcow2 $BinFile ([System.IO.Path]::ChangeExtension($BinFile, ".qcow2"))');
  } else if (targetId === 'vmware') {
    lines.push('& "C:\\Program Files\\qemu\\qemu-img.exe" convert -p -f raw -O vmdk -o subformat=monolithicSparse $BinFile ([System.IO.Path]::ChangeExtension($BinFile, ".vmdk"))');
  } else if (targetId === 'iso') {
    lines.push('Write-Host "Use Linux/WSL with xorriso to wrap the .bin into an experimental hybrid .iso."');
  }
  lines.push('Write-Host ("Ready in " + (Get-Location))');
  lines.push('');
  return lines.join('\n');
}

function appendJobLog(job: RunnerJob, level: RunnerLogEntry['level'], step: string, message: string) {
  job.logs.push({
    timestamp: new Date().toISOString(),
    level,
    step,
    message,
  });
}

async function runBackendPullJob(job: RunnerJob) {
  try {
    appendJobLog(job, 'info', 'Backend', `Started job ${job.id} on ${os.platform()} (${os.arch()})`);

    const feed = await fetchLiveRecoveryBuilds(true);
    appendJobLog(
      job,
      'ok',
      'Feed',
      `Pulled ${feed.rawCount} entries from cloudready_recovery2.json (${feed.builds.length} reven channels)`
    );

    const matched =
      feed.builds.find((b) => b.channel === job.channel) ??
      feed.builds.find((b) => b.channel === 'stable') ??
      feed.builds[0];

    if (!matched) {
      throw new Error(`No build available for channel ${job.channel}`);
    }
    job.build = matched;
    appendJobLog(
      job,
      'info',
      'Select',
      `Matched ${matched.channelLabel}: ChromeOS ${matched.chromeVersion} (${matched.filename})`
    );

    const validUrl = validateGoogleRecoveryUrl(matched.url);
    if (!validUrl) {
      throw new Error('Build URL did not pass dl.google.com allowlist validation');
    }

    const head = await verifyRemoteBuildUrl(validUrl);
    job.verification = head;
    if (!head.exists) {
      throw new Error(`Google CDN returned HTTP ${head.status} for ${matched.filename}`);
    }
    appendJobLog(
      job,
      'ok',
      'Verify',
      `Verified HTTP ${head.status} ${head.statusText} (${head.contentLength ?? matched.zipFilesizeBytes} bytes, Last-Modified: ${head.lastModified ?? 'n/a'})`
    );

    try {
      const inspection = await inspectRemoteZip(validUrl);
      job.zipInspection = inspection;
      const firstEntry = inspection.entries[0];
      if (firstEntry) {
        appendJobLog(
          job,
          'ok',
          'Archive',
          `Inspected remote ZIP trailer: found "${firstEntry.filename}" (${firstEntry.uncompressedBytes} bytes uncompressed, ${firstEntry.compressionMethod})`
        );
      } else {
        appendJobLog(job, 'warn', 'Archive', 'ZIP trailer fetched, no central directory entries parsed in last 64 KB.');
      }
    } catch (inspectErr) {
      appendJobLog(
        job,
        'warn',
        'Archive',
        inspectErr instanceof Error ? inspectErr.message : 'ZIP trailer inspection skipped.'
      );
    }

    job.bashScript = buildServerBashScript(matched, job.targetId);
    job.powershellScript = buildServerPsScript(matched, job.targetId);
    job.bashFilename = `setup-chromeos-flex-${matched.channel}-${job.targetId}.sh`;
    job.psFilename = `setup-chromeos-flex-${matched.channel}-${job.targetId}.ps1`;
    appendJobLog(
      job,
      'ok',
      'Export',
      `Prepared verified script artifacts: ${job.bashFilename} and ${job.psFilename}`
    );

    job.status = 'completed';
    job.finishedAt = new Date().toISOString();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Backend runner job failed';
    job.error = message;
    job.status = 'failed';
    job.finishedAt = new Date().toISOString();
    appendJobLog(job, 'error', 'Failed', message);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health & host backend machine diagnostics
  app.get('/api/host-info', async (_req, res) => {
    try {
      const [curl, unzip, python3, qemuImg, qemuSys, vbox, xorriso] = await Promise.all([
        checkTool('curl', '--version'),
        checkTool('unzip', '-v'),
        checkTool('python3', '--version'),
        checkTool('qemu-img', '--version'),
        checkTool('qemu-system-x86_64', '--version'),
        checkTool('VBoxManage', '--version'),
        checkTool('xorriso', '-version'),
      ]);

      let freeDiskBytes: number | null = null;
      let totalDiskBytes: number | null = null;
      try {
        const stats = await fs.statfs(__dirname);
        freeDiskBytes = Number(stats.bavail) * Number(stats.bsize);
        totalDiskBytes = Number(stats.blocks) * Number(stats.bsize);
      } catch {
        freeDiskBytes = null;
        totalDiskBytes = null;
      }

      let kvmAvailable = false;
      try {
        await fs.access('/dev/kvm');
        kvmAvailable = true;
      } catch {
        kvmAvailable = false;
      }

      res.json({
        hostname: os.hostname(),
        platform: os.platform(),
        arch: os.arch(),
        nodeVersion: process.version,
        cpuCount: os.cpus().length,
        totalMemoryBytes: os.totalmem(),
        freeMemoryBytes: os.freemem(),
        freeDiskBytes,
        totalDiskBytes,
        kvmAvailable,
        tools: [curl, unzip, python3, qemuImg, qemuSys, vbox, xorriso],
        checkedAt: new Date().toISOString(),
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to read host machine info',
      });
    }
  });

  // Fetch official ChromeOS Flex recovery feed server-side (bypasses browser CORS)
  app.get('/api/recovery-builds', async (req, res) => {
    try {
      const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
      const data = await fetchLiveRecoveryBuilds(forceRefresh);
      res.json({
        source: 'live',
        feedUrl: OFFICIAL_FEED_URL,
        ...data,
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to reach Google recovery feed',
      });
    }
  });

  // Verify a real dl.google.com .bin.zip URL exists using HTTP HEAD from the backend machine
  app.post('/api/verify-build', async (req, res) => {
    const validUrl = validateGoogleRecoveryUrl(req.body?.url);
    if (!validUrl) {
      res.status(400).json({
        error: 'URL must be an official https://dl.google.com/dl/edgedl/chromeos/recovery/*.bin.zip link.',
      });
      return;
    }

    try {
      const result = await verifyRemoteBuildUrl(validUrl);
      res.json(result);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to verify build URL',
      });
    }
  });

  // Inspect remote .bin.zip central directory over HTTP Range (no giant disk write)
  app.post('/api/inspect-zip', async (req, res) => {
    const validUrl = validateGoogleRecoveryUrl(req.body?.url);
    if (!validUrl) {
      res.status(400).json({
        error: 'URL must be an official https://dl.google.com/dl/edgedl/chromeos/recovery/*.bin.zip link.',
      });
      return;
    }

    try {
      const inspection = await inspectRemoteZip(validUrl);
      res.json(inspection);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to inspect remote ZIP archive',
      });
    }
  });

  // Stream verified Google recovery .bin.zip through the backend machine if requested
  app.get('/api/download-image', async (req, res) => {
    const validUrl = validateGoogleRecoveryUrl(req.query.url);
    if (!validUrl) {
      res.status(400).send('Invalid official ChromeOS Flex recovery URL.');
      return;
    }

    try {
      const upstream = await fetch(validUrl.toString(), {
        method: 'GET',
        headers: {
          'User-Agent': 'ChromeOS-Flex-Web-Backend/1.1',
        },
        signal: AbortSignal.timeout(30000),
      });

      if (!upstream.ok || !upstream.body) {
        res.status(upstream.status).send(`Google CDN returned HTTP ${upstream.status}`);
        return;
      }

      const filename = path.basename(validUrl.pathname);
      res.setHeader('Content-Type', upstream.headers.get('content-type') ?? 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${filename.replace(/[^a-zA-Z0-9._-]/g, '_')}"`);
      const len = upstream.headers.get('content-length');
      if (len) {
        res.setHeader('Content-Length', len);
      }

      const nodeStream = Readable.fromWeb(upstream.body as unknown as import('node:stream/web').ReadableStream);
      nodeStream.on('error', () => {
        if (!res.headersSent) {
          res.status(502).end();
        } else {
          res.end();
        }
      });
      nodeStream.pipe(res);
    } catch (err) {
      res.status(502).send(err instanceof Error ? err.message : 'Download stream failed.');
    }
  });

  // Start a real backend pull + verify + inspect + script generation job
  app.post('/api/runner/start', (req, res) => {
    const allowedChannels: ChannelKey[] = ['stable', 'beta', 'dev', 'ltr', 'ltc'];
    const allowedTargets = ['usb', 'ventoy', 'virtualbox', 'qemu', 'vmware', 'iso'];

    const channel = allowedChannels.includes(req.body?.channel) ? (req.body.channel as ChannelKey) : 'stable';
    const targetId = allowedTargets.includes(req.body?.targetId) ? String(req.body.targetId) : 'virtualbox';

    // Prune oldest jobs if map grows large
    if (runnerJobs.size > 30) {
      const oldestKey = runnerJobs.keys().next().value;
      if (oldestKey) {
        runnerJobs.delete(oldestKey);
      }
    }

    const jobId = crypto.randomBytes(6).toString('hex');
    const job: RunnerJob = {
      id: jobId,
      status: 'running',
      channel,
      targetId,
      startedAt: new Date().toISOString(),
      finishedAt: null,
      logs: [],
      build: null,
      verification: null,
      zipInspection: null,
      bashScript: null,
      powershellScript: null,
      bashFilename: `setup-chromeos-flex-${channel}-${targetId}.sh`,
      psFilename: `setup-chromeos-flex-${channel}-${targetId}.ps1`,
      error: null,
    };

    runnerJobs.set(jobId, job);
    void runBackendPullJob(job);

    res.status(202).json(job);
  });

  app.get('/api/runner/jobs/:id', (req, res) => {
    const id = req.params.id;
    if (!/^[a-f0-9]{12}$/.test(id)) {
      res.status(400).json({ error: 'Invalid job identifier' });
      return;
    }
    const job = runnerJobs.get(id);
    if (!job) {
      res.status(404).json({ error: 'Job not found' });
      return;
    }
    res.json(job);
  });

  app.get('/api/runner/jobs/:id/script', (req, res) => {
    const id = req.params.id;
    if (!/^[a-f0-9]{12}$/.test(id)) {
      res.status(400).send('Invalid job identifier');
      return;
    }
    const job = runnerJobs.get(id);
    if (!job || job.status !== 'completed') {
      res.status(404).send('Script artifact not ready');
      return;
    }
    const platform = req.query.platform === 'powershell' ? 'powershell' : 'bash';
    const content = platform === 'powershell' ? job.powershellScript : job.bashScript;
    const filename = platform === 'powershell' ? job.psFilename : job.bashFilename;
    if (!content) {
      res.status(404).send('Script missing');
      return;
    }
    res.setHeader('Content-Type', platform === 'powershell' ? 'text/plain; charset=utf-8' : 'text/x-shellscript; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename.replace(/[^a-zA-Z0-9._-]/g, '_')}"`);
    res.send(content);
  });

  // Mount Vite middleware in dev, or static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ChromeOS Flex Web backend listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
