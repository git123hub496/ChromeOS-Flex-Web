export type ChannelType = 'stable' | 'beta' | 'dev' | 'ltr' | 'ltc';

export type FeedSourceKind = 'live' | 'cached' | 'manual';

export type BootTargetId = 'usb' | 'ventoy' | 'virtualbox' | 'qemu' | 'vmware' | 'iso';

export type ScriptPlatform = 'bash' | 'powershell';

export type ActiveView = 'builder' | 'runner' | 'wiki' | 'versions';

export interface RecoveryBuild {
  id: string;
  channel: ChannelType;
  channelLabel: string;
  chromeVersion: string;
  platformVersion: string;
  board: string;
  filename: string;
  url: string;
  zipFilesizeBytes: number;
  uncompressedBytes: number;
  sha1: string;
  md5?: string;
  model: string;
  manufacturer: string;
  name: string;
  hwidMatches: string[];
  desc: string;
  releaseNote: string;
}

export interface RawRecoveryEntry {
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

export interface BootTargetSpec {
  id: BootTargetId;
  optionLetter: string;
  name: string;
  shortTitle: string;
  outputExtension: string;
  outputLabel: string;
  conversionSummary: string;
  description: string;
  requiredToolsBash: string[];
  requiredToolsPs: string[];
  recommendedRamGb: number;
  recommendedDiskGb: number;
  extraOverheadGb: number;
  firmwareMode: string;
  diskController: string;
  graphicsController: string;
  isExperimental?: boolean;
  steps: {
    title: string;
    detail: string;
  }[];
  postSetupNotes: string[];
}

export interface ScriptOptions {
  outputDir: string;
  keepZip: boolean;
  lookupLiveFeed: boolean;
  vmRamMb: number;
  vmCpus: number;
}

export interface TroubleshootingItem {
  id: string;
  title: string;
  summary: string;
  appliesTo: BootTargetId[];
  severityLabel: 'Critical' | 'Common' | 'Firmware';
  symptoms: string;
  fixSteps: string[];
  diagnosticCommand?: {
    label: string;
    code: string;
  };
}

export interface WikiArticle {
  id: string;
  category: string;
  title: string;
  summary: string;
  sections: {
    heading: string;
    body: string[];
    bullets?: string[];
    codeSnippet?: {
      label: string;
      code: string;
    };
  }[];
}

export interface VersionEntry {
  version: string;
  date: string;
  summary: string;
  changes: {
    category: 'Added' | 'Interface' | 'Documentation' | 'Updated';
    text: string;
  }[];
}

export interface ToastMessage {
  id: number;
  text: string;
  kind: 'info' | 'success' | 'warning';
}

export interface ToolStatus {
  name: string;
  available: boolean;
  version: string | null;
}

export interface HostInfo {
  hostname: string;
  platform: string;
  arch: string;
  nodeVersion: string;
  cpuCount: number;
  totalMemoryBytes: number;
  freeMemoryBytes: number;
  freeDiskBytes: number | null;
  totalDiskBytes: number | null;
  kvmAvailable: boolean;
  tools: ToolStatus[];
  checkedAt: string;
}

export interface BuildVerification {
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

export interface ZipEntryPreview {
  filename: string;
  compressedBytes: number;
  uncompressedBytes: number;
  compressionMethod: string;
}

export interface ZipInspectionResult {
  url: string;
  remoteTotalBytes: number;
  entries: ZipEntryPreview[];
  inspectedAt: string;
}

export interface RunnerLogEntry {
  timestamp: string;
  level: 'info' | 'ok' | 'warn' | 'error';
  step: string;
  message: string;
}

export interface RunnerJob {
  id: string;
  status: 'running' | 'completed' | 'failed';
  channel: ChannelType;
  targetId: BootTargetId;
  startedAt: string;
  finishedAt: string | null;
  logs: RunnerLogEntry[];
  build: RecoveryBuild | null;
  verification: BuildVerification | null;
  zipInspection: ZipInspectionResult | null;
  bashFilename: string;
  psFilename: string;
  error: string | null;
}
