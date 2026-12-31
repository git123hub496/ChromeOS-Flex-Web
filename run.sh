#!/usr/bin/env bash
# Installs, updates and starts ChromeOS Flex Web.  run.sh --deps only installs system packages.
set -euo pipefail
REPO=https://github.com/git123hub496/ChromeOS-Flex-Web.git
DIR="$HOME/chromeos-flex-web"
PORT="${PORT:-3000}"

deps() {
  local s=(sudo) me d
  [ "${1:-}" = quiet ] && s=(sudo -n)
  [ "$(id -u)" = 0 ] && s=(env)
  if command -v apt-get >/dev/null; then
    "${s[@]}" apt-get update </dev/null
    "${s[@]}" apt-get install -y qemu-system-x86 qemu-system-gui qemu-utils ovmf curl unzip git nodejs npm acl </dev/null
  elif command -v dnf >/dev/null; then
    "${s[@]}" dnf install -y qemu-system-x86 qemu-img qemu-ui-egl-headless qemu-device-display-virtio-vga-gl qemu-audio-pa edk2-ovmf curl unzip git nodejs npm acl </dev/null
  elif command -v pacman >/dev/null; then
    "${s[@]}" pacman -S --needed --noconfirm qemu-desktop qemu-img edk2-ovmf curl unzip git nodejs npm acl </dev/null
  else
    echo "Unsupported distro: install QEMU, curl, unzip, git, Node.js and npm yourself."; exit 1
  fi
  # Allow hardware access now (setfacl) and after reboots (groups).
  me="$(id -un)"
  for d in kvm render; do "${s[@]}" usermod -aG "$d" "$me" || true; done
  for d in /dev/kvm /dev/dri/renderD*; do
    [ ! -e "$d" ] || "${s[@]}" setfacl -m "u:$me:rw" "$d" || true
  done
}

main() {
  if [ "${1:-}" = --deps ]; then deps "${2:-}"; return; fi
  local url="http://localhost:$PORT" tool
  if command -v curl >/dev/null && curl -s -o /dev/null "$url"; then
    echo "Already running: $url"; xdg-open "$url" >/dev/null 2>&1 || true; return
  fi
  for tool in git node npm curl unzip qemu-img qemu-system-x86_64; do
    command -v "$tool" >/dev/null || { deps; break; }
  done
  ls /usr/share/ovmf/OVMF.fd /usr/share/OVMF/OVMF_CODE.fd /usr/share/OVMF/OVMF_CODE_4M.fd /usr/share/edk2/*/OVMF*.fd >/dev/null 2>&1 || deps
  if [ -d "$DIR/.git" ]; then git -C "$DIR" pull --ff-only || echo "Update skipped."
  else git clone "$REPO" "$DIR"; fi
  cd "$DIR"
  npm install --omit=dev
  ( for _ in $(seq 30); do
      sleep 1
      curl -s -o /dev/null "$url" && { xdg-open "$url" >/dev/null 2>&1 || echo "Open $url"; break; }
    done ) &
  exec node server.js
}
main "$@"; exit
