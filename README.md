# ChromeOS Flex Web

Run ChromeOS Flex in a virtual machine and view it in your browser.

**Unofficial project, not affiliated with or endorsed by Google.** ChromeOS and ChromeOS Flex
are trademarks of Google. Flex is downloaded directly from Google on your computer; this
repository does not include it. Google's terms apply, and Google does not support Flex in VMs.

## Start

**Windows (Command Prompt):**

    powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://raw.githubusercontent.com/git123hub496/ChromeOS-Flex-Web/main/run-windows.ps1 | iex"

    powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://raw.githubusercontent.com/git123hub496/ChromeOS-Flex-Web/main/run-windows.ps1 | iex" 2>&1

The Windows command installs Node.js and QEMU with winget if they are missing, downloads the project, and starts it. Keep the terminal open. The first run needs an internet connection and may ask Windows to approve software installation.

**Linux:**

    bash <(curl -fsSL https://raw.githubusercontent.com/git123hub496/ChromeOS-Flex-Web/main/run.sh)

Keep the terminal open. If no browser opens, go to http://localhost:3000.

Windows currently runs the x86-64 ChromeOS Flex image through QEMU software emulation. Performance depends heavily on the PC.

## First-time setup

1. Click **Create ChromeOS Flex**, then **Open ChromeOS**.
2. At the welcome screen, click **Get started** and choose **Install ChromeOS Flex**.
   This erases only the 32 GB virtual disk.
3. When the VM turns off, click **Create ChromeOS Flex** again.
4. Finish setup and sign in.

## Everyday use

- Run the same command to start or update it.
- **Ctrl + Alt + Esc** or the **Home** button goes back. The VM keeps running.
- Shut down from inside ChromeOS. **Power off the VM** is like pulling the plug.
- Press **Ctrl + C** in the terminal to stop the app.

## Speed

Intel or AMD with KVM is the fast option. On ARM, every instruction is emulated, so it is
very slow: screens and buttons can take many minutes to appear.

## Problems

- **Black screen or no buttons:** wait. Emulation can take a long time.
- **Address already in use:** the app is already running. Open http://localhost:3000.
- **Start over** (deletes your ChromeOS setup and data), with the app stopped:

      rm ~/.chromeos-flex-web/disk.qcow2

Your virtual disk can contain your signed-in account. Do not share or upload it.


Guest Notice: Guest is the safer choice because your Google account never goes into the VM. There are still some limits:

The app has no password. It only listens on localhost and blocks other websites, but another program or app on your Laptop that can reach localhost:3000 could potentially view or control the VM.

Fewer protections than a Chromebook. Flex lacks Google's security chip and hardware-checked boot, and running it unsupported in a VM adds more unknowns.

Updates matter. Flex needs to update itself to stay patched, which may be very slow here.

For playing around, use Guest and avoid typing passwords or anything sensitive. For banking or your main accounts, use the Googlebook's own Chrome instead.


This is a Solo Dev Project.
