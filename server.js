import express from 'express';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { accessSync, constants, existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWebSocketStream, WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT) || 3000;
const PASSWORD = process.env.PASSWORD || '';
if (PASSWORD && PASSWORD.length < 8) { console.error('PASSWORD needs at least 8 characters.'); process.exit(1); }
// Without a password the server is only reachable from this computer.
const BIND = PASSWORD ? '0.0.0.0' : '127.0.0.1';
const TOKEN = crypto.randomBytes(32).toString('hex'); // login cookie, new on each start
const HOSTS = [`localhost:${PORT}`, `127.0.0.1:${PORT}`];
const FEED = 'https://dl.google.com/dl/edgedl/chromeos/recovery/cloudready_recovery2.json';
const DATA = path.join(os.homedir(), '.chromeos-flex-web');
const ZIP = path.join(DATA, 'flex.zip');
const INSTALLER = path.join(DATA, 'installer.bin');
const DISK = path.join(DATA, 'disk.qcow2');
const SOCKET = path.join(DATA, 'vnc.sock');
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
  const found = (name) => process.env.PATH.split(':').some((dir) => existsSync(path.join(dir, name)));
  if (['qemu-system-x86_64', 'qemu-img', 'curl', 'unzip'].every(found)) return;
  state.stage = 1;
  set('working', 'Installing software on the server. This can take a few minutes…');
  try { await run('bash', [SCRIPT, '--deps', 'quiet']); }
  catch { throw new Error(`The server needs your password to install software. On the server, run: bash "${SCRIPT}" --deps   then try again.`); }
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
    await run('curl', ['-fL', '--retry', '3', '-C', '-', '-o', part, build.url]);
    renameSync(part, ZIP);
  }
  set('working', 'Unpacking…');
  await run('sh', ['-c', 'unzip -p "$1" > "$2"', 'sh', ZIP, `${INSTALLER}.part`]);
  renameSync(`${INSTALLER}.part`, INSTALLER);
  rmSync(ZIP);
}

// Start QEMU once. Resolves to null if it stays up, or to the error text.
async function launch(kvm, gpu, audio) {
  rmSync(SOCKET, { force: true });
  const gb = os.totalmem() / 2 ** 30;
  const ram = Math.min(8, Math.max(2, Math.round(gb / 2)));
  const cores = Math.max(2, os.cpus().length - 2);
  const child = spawn('qemu-system-x86_64', [
    ...(kvm ? ['-enable-kvm', '-cpu', 'host'] : ['-accel', 'tcg,thread=multi', '-cpu', 'max']),
    '-machine', 'q35', '-smp', String(cores), '-m', `${ram}G`,
    // The empty disk is skipped, so the first boot lands in the installer.
    '-drive', `file=${DISK},if=none,id=disk,format=qcow2`,
    '-device', 'ide-hd,drive=disk,bootindex=1',
    '-device', 'qemu-xhci', '-device', 'usb-tablet',
    '-drive', `file=${INSTALLER},if=none,id=usb,format=raw`,
    '-device', 'usb-storage,drive=usb,removable=on,bootindex=2',
    ...(gpu ? ['-device', 'virtio-vga-gl', '-display', 'egl-headless']
      : ['-device', 'virtio-vga', '-display', 'none']),
    '-vnc', `unix:${SOCKET}`,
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
  for (let i = 0; i < 150 && !failed && !existsSync(SOCKET); i++) await wait();
  for (let i = 0; i < 30 && !failed; i++) await wait();
  if (!failed && !existsSync(SOCKET)) { child.kill(); failed = 'QEMU did not start in time.'; }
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
    await run('qemu-img', ['create', '-f', 'qcow2', DISK, '32G']);
  }
  state.stage = 3;
  set('working', 'Starting the VM…');
  const kvm = hasKvm();
  const audio = process.env.AUDIO || 'pa';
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
const digest = (text) => crypto.createHash('sha256').update(text).digest();
const same = (a, b) => crypto.timingSafeEqual(digest(a), digest(b));
// Block other websites. Without a password, also require a localhost address.
const sameSite = (req) => (PASSWORD || HOSTS.includes(req.headers.host))
  && (!req.headers.origin || req.headers.origin === `http://${req.headers.host}`);
const loggedIn = (req) => !PASSWORD
  || same(/(?:^|; )flex=([0-9a-f]+)/.exec(req.headers.cookie || '')?.[1] || '', TOKEN);

app.use((req, res, next) => {
  if (!sameSite(req)) return res.sendStatus(403);
  if (loggedIn(req)) return next();
  const [type, data = ''] = (req.headers.authorization || '').split(' ');
  const given = Buffer.from(data, 'base64').toString().split(':').slice(1).join(':');
  if (type === 'Basic' && same(given, PASSWORD)) {
    res.setHeader('Set-Cookie', `flex=${TOKEN}; HttpOnly; SameSite=Strict; Path=/`);
    return next();
  }
  // Slow down wrong guesses.
  setTimeout(() => res.set('WWW-Authenticate', 'Basic realm="ChromeOS Flex"').sendStatus(401), data ? 1000 : 0);
});
app.use(express.static(new URL('./public', import.meta.url).pathname));
app.use('/novnc', express.static(new URL('./node_modules/@novnc/novnc', import.meta.url).pathname));
app.get('/api/status', (_req, res) => res.json(state));
app.post('/api/start', (_req, res) => {
  if (state.step === 'idle' || state.step === 'error') {
    state.stage = 1;
    set('working', 'Checking the server…');
    startVm().catch((e) => set('error', e.message));
  }
  res.json(state);
});
app.post('/api/stop', (_req, res) => { vm?.kill(); res.json(state); });

const server = app.listen(PORT, BIND, () => {
  console.log(`Open http://localhost:${PORT}`);
  if (!PASSWORD) return;
  for (const net of Object.values(os.networkInterfaces()).flat())
    if (net.family === 'IPv4' && !net.internal) console.log(`Other devices: http://${net.address}:${PORT}`);
});

// Pass the VM's screen, keyboard and mouse to the page.
const wss = new WebSocketServer({ noServer: true });
server.on('upgrade', (req, socket, head) => {
  if (req.url !== '/screen' || !req.headers.origin || !sameSite(req) || !loggedIn(req)) return socket.destroy();
  wss.handleUpgrade(req, socket, head, (ws) => {
    const screen = net.connect(SOCKET);
    const stream = createWebSocketStream(ws);
    screen.on('error', () => ws.close());
    stream.on('error', () => screen.destroy());
    screen.pipe(stream).pipe(screen);
  });
});

for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { vm?.kill(); process.exit(); });
