import express from 'express';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { accessSync, constants, createWriteStream, existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWebSocketStream, WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT) || 3000;
const HOSTS = [`localhost:${PORT}`, `127.0.0.1:${PORT}`];
const FEED = 'https://dl.google.com/dl/edgedl/chromeos/recovery/cloudready_recovery2.json';
const DATA = path.join(os.homedir(), '.chromeos-flex-web');
const ZIP = path.join(DATA, 'flex.zip');
const INSTALLER = path.join(DATA, 'installer.bin');
const DISK = path.join(DATA, 'disk.qcow2');
const SOCKET = path.join(DATA, 'vnc.sock');
const WINDOWS = process.platform === 'win32';
const VNC_PORT = 5901;
const findExecutable = (name) => (process.env.PATH || '').split(path.delimiter)
  .map((dir) => path.join(dir, name)).find((file) => existsSync(file)) || name;
const QEMU = WINDOWS ? findExecutable('qemu-system-x86_64.exe') : 'qemu-system-x86_64';
const QEMU_IMG = WINDOWS ? findExecutable('qemu-img.exe') : 'qemu-img';
// ChromeOS Flex needs UEFI. Windows QEMU installs ship EDK2 firmware in share/.
const UEFI_CANDIDATES = WINDOWS ? [
  path.join(process.env.ProgramFiles || 'C:\\Program Files', 'qemu', 'share', 'edk2-x86_64-code.fd'),
  path.join(process.env.ProgramFiles || 'C:\\Program Files', 'qemu', 'share', 'OVMF_CODE.fd'),
  path.join(process.env.ProgramFiles || 'C:\\Program Files', 'qemu', 'share', 'OVMF.fd'),
] : ['/usr/share/ovmf/OVMF.fd', '/usr/share/OVMF/OVMF_CODE.fd', '/usr/share/OVMF/OVMF_CODE_4M.fd', '/usr/share/edk2/ovmf/OVMF_CODE.fd', '/usr/share/edk2/x64/OVMF.4m.fd'];
const UEFI = UEFI_CANDIDATES.find((file) => existsSync(file)) || UEFI_CANDIDATES[0];
mkdirSync(DATA, { recursive: true, mode: 0o700 });

const SCRIPT = fileURLToPath(new URL('./run.sh', import.meta.url));

let vm = null;
const state = { step: 'idle', message: '', stage: 0 }; // idle | working | running | error
const set = (step, message = '') => Object.assign(state, { step, message });

// Run a command and wait for it. Arguments are never passed through a shell.
async function run(cmd, args) {
  const child = spawn(cmd, args, { stdio: ['ignore', 'ignore', 'inherit'] });
  const [code] = await once(child, 'exit');
  if (code !== 0) throw new Error(`${cmd} failed (exit ${code}). See the terminal.`);
}

const canUse = (file) => {
  try { accessSync(file, constants.R_OK | constants.W_OK); return true; } catch { return false; }
};
const hasKvm = () => os.arch() === 'x64' && canUse('/dev/kvm');
const hasGpu = () => process.env.GPU !== 'off' && existsSync('/dev/dri')
  && readdirSync('/dev/dri').some((f) => f.startsWith('renderD') && canUse(`/dev/dri/${f}`));

// Install missing system packages. Works from the page only if sudo needs no password.
async function ensureSoftware() {
  if (WINDOWS) {
    if (existsSync(QEMU) && existsSync(QEMU_IMG) && existsSync(UEFI)) return;
    throw new Error('Windows setup is incomplete. Close this window and run the Windows start command again so it can finish installing QEMU.');
  }
  const found = (name) => process.env.PATH.split(':').some((dir) => existsSync(path.join(dir, name)));
  if (['qemu-system-x86_64', 'qemu-img', 'curl', 'unzip'].every(found) && existsSync(UEFI)) return;
  state.stage = 1;
  set('working', 'Installing software. This can take a few minutes…');
  try { await run('bash', [SCRIPT, '--deps', 'quiet']); }
  catch { throw new Error(`Installing software needs your password. In a terminal, run: bash "${SCRIPT}" --deps   then try again.`); }
}

async function download() {
  if (existsSync(INSTALLER)) return;
  set('working', 'Finding the latest stable ChromeOS Flex…');
  const res = await fetch(FEED);
  if (!res.ok) throw new Error(`Google's download list returned HTTP ${res.status}.`);
  const build = (await res.json())
    .filter((b) => b.url?.startsWith('https://dl.google.com/') && b.url.includes('stable-channel'))
    .sort((a, b) => b.version.localeCompare(a.version, undefined, { numeric: true }))[0];
  if (!build) throw new Error('No stable build found.');

  if (!existsSync(ZIP)) {
    set('working', 'Downloading ChromeOS Flex (over 1 GB)…');
    const part = `${ZIP}.${build.version}.part`; // resumes only the same version
    const image = await fetch(build.url);
    if (!image.ok || !image.body) throw new Error(`Google image download failed (HTTP ${image.status}).`);
    await pipeline(Readable.fromWeb(image.body), createWriteStream(part));
    renameSync(part, ZIP);
  }
  set('working', 'Unpacking…');
  if (WINDOWS) {
    const unpackDir = path.join(DATA, 'unpacked');
    mkdirSync(unpackDir, { recursive: true });
    const quote = (value) => "'" + value.replace(/'/g, "''") + "'";
    await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `Expand-Archive -LiteralPath ${quote(ZIP)} -DestinationPath ${quote(unpackDir)} -Force`]);
    const image = readdirSync(unpackDir, { withFileTypes: true }).find((entry) => entry.isFile());
    if (!image) throw new Error('The downloaded ChromeOS archive did not contain an image.');
    renameSync(path.join(unpackDir, image.name), `${INSTALLER}.part`);
    rmSync(unpackDir, { recursive: true, force: true });
  } else {
    await run('sh', ['-c', 'unzip -p "$1" > "$2"', 'sh', ZIP, `${INSTALLER}.part`]);
  }
  renameSync(`${INSTALLER}.part`, INSTALLER);
  rmSync(ZIP);
}

// Start QEMU once. Resolves to null if it stays up, or to the error text.
async function launch(kvm, gpu, audio) {
  rmSync(SOCKET, { force: true });
  const gb = os.totalmem() / 2 ** 30;
  // Emulating Intel on another processor (ARM): keep memory modest.
  const emulated = os.arch() !== 'x64';
  const ram = emulated ? 4 : Math.min(8, Math.max(2, Math.round(gb / 2)));
  const cores = Math.max(2, os.cpus().length - 2);
  const child = spawn(QEMU, [
    ...(kvm ? ['-enable-kvm', '-cpu', 'host'] : ['-accel', emulated ? 'tcg,thread=single,tb-size=1024' : 'tcg,thread=multi', '-cpu', 'max']),
    '-machine', 'q35', '-bios', UEFI, '-smp', String(cores), '-m', `${ram}G`,
    // The empty disk is skipped, so the first boot lands in the installer.
    '-drive', `file=${DISK},if=none,id=disk,format=qcow2`,
    '-device', 'ide-hd,drive=disk,bootindex=1',
    '-device', 'qemu-xhci', '-device', 'usb-tablet',
    '-drive', `file=${INSTALLER},if=none,id=usb,format=raw`,
    '-device', 'usb-storage,drive=usb,removable=on,bootindex=2',
    ...(gpu ? ['-device', 'virtio-vga-gl', '-display', 'egl-headless']
      : ['-device', 'virtio-vga', '-display', 'none']),
    '-vnc', WINDOWS ? '127.0.0.1:1' : `unix:${SOCKET}`,
    '-nic', 'user,model=virtio-net-pci',
    ...(audio === 'none' ? [] : ['-audiodev', `${audio},id=snd`, '-device', 'intel-hda', '-device', 'hda-duplex,audiodev=snd']),
  ], { stdio: ['ignore', 'inherit', 'pipe'] });

  let errors = '';
  let failed = null;
  let up = false;
  child.stderr.on('data', (d) => { process.stderr.write(d); errors = (errors + d).slice(-400); });
  child.on('error', () => { failed = 'QEMU is not installed (see README).'; });
  child.on('exit', (code) => {
    if (vm === child) vm = null;
    failed ??= code === 0 || code === null ? 'stopped' : errors.trim() || `QEMU exited with code ${code}.`;
    if (up) set(code === 0 || code === null ? 'idle' : 'error', code ? failed : '');
  });
  vm = child;

  // Up means the screen socket exists and QEMU survived 3 more seconds.
  const wait = () => new Promise((r) => setTimeout(r, 100));
  const screenReady = async () => {
    if (!WINDOWS) return existsSync(SOCKET);
    return new Promise((resolve) => {
      const probe = net.connect(VNC_PORT, '127.0.0.1');
      probe.once('connect', () => { probe.destroy(); resolve(true); });
      probe.once('error', () => resolve(false));
    });
  };
  for (let i = 0; i < 150 && !failed && !(await screenReady()); i++) await wait();
  for (let i = 0; i < 30 && !failed; i++) await wait();
  if (!failed && !(await screenReady())) { child.kill(); failed = 'QEMU did not start in time.'; }
  up = !failed;
  return failed;
}

async function startVm() {
  state.stage = 1;
  await ensureSoftware();
  state.stage = 2;
  await download();
  if (!existsSync(DISK)) {
    set('working', 'Creating the virtual disk…');
    await run(QEMU_IMG, ['create', '-f', 'qcow2', DISK, '32G']);
  }
  state.stage = 3;
  set('working', 'Starting the VM…');
  const kvm = hasKvm();
  const audio = process.env.AUDIO || (WINDOWS ? 'none' : 'pa');
  // Best setup first; drop sound, then 3D graphics, if QEMU refuses to start.
  let error;
  for (const gpu of hasGpu() ? [true, false] : [false]) {
    for (const sound of [...new Set([audio, 'none'])]) {
      error = await launch(kvm, gpu, sound);
      if (!error) {
        const notes = [
          !kvm && 'No KVM, so it will be very slow.',
          !gpu && 'No 3D graphics, so it may be slow or show a black screen.',
        ].filter(Boolean);
        return set('running', notes.join(' '));
      }
      if (error === 'stopped') return set('idle');
    }
  }
  throw new Error(error);
}

const app = express();
// Only this computer's own page may talk to the server, not other websites.
const local = (req) => HOSTS.includes(req.headers.host)
  && (!req.headers.origin || req.headers.origin === `http://${req.headers.host}`);
app.use((req, res, next) => (local(req) ? next() : res.sendStatus(403)));
app.use(express.static(fileURLToPath(new URL('./public', import.meta.url))));
app.use('/novnc', express.static(fileURLToPath(new URL('./node_modules/@novnc/novnc', import.meta.url))));
app.get('/api/status', (_req, res) => res.json(state));
app.post('/api/start', (_req, res) => {
  if (state.step === 'idle' || state.step === 'error') {
    state.stage = 1;
    set('working', 'Checking your computer…');
    startVm().catch((e) => set('error', e.message));
  }
  res.json(state);
});
app.post('/api/stop', (_req, res) => { vm?.kill(); res.json(state); });

const server = app.listen(PORT, '127.0.0.1', () => console.log(`Open http://localhost:${PORT}`));

// Pass the VM's screen, keyboard and mouse to the page.
const wss = new WebSocketServer({ noServer: true });
server.on('upgrade', (req, socket, head) => {
  if (req.url !== '/screen' || !req.headers.origin || !local(req)) return socket.destroy();
  wss.handleUpgrade(req, socket, head, (ws) => {
    const screen = WINDOWS ? net.connect(VNC_PORT, '127.0.0.1') : net.connect(SOCKET);
    const stream = createWebSocketStream(ws);
    screen.on('error', () => ws.close());
    stream.on('error', () => screen.destroy());
    screen.pipe(stream).pipe(screen);
  });
});

for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { vm?.kill(); process.exit(); });
