# ChromeOS Flex Web

One button downloads ChromeOS Flex, creates a VM and shows it full screen in your browser.

The server runs on Linux. Any device with a modern browser can use it.
Needs Node.js 20+.

    # Debian / Ubuntu
    sudo apt install qemu-system-x86 qemu-system-gui qemu-utils curl unzip
    sudo usermod -aG kvm,render $USER    # then log out and back in
    npm install
    npm start                            # this computer only: http://localhost:3000

Other devices on your home network:

    PASSWORD='pick-a-long-one' npm start  # any username; open the address it prints

This is plain HTTP, so use it only on a network you trust. Do not forward the port
to the internet. For encrypted access use SSH, then open http://localhost:3000:

    ssh -L 3000:localhost:3000 you@server

Without KVM or a usable GPU it falls back to software, which is very slow and may
not get ChromeOS Flex to a picture at all.

- First run: click Create, then Open ChromeOS, then install ChromeOS Flex to the virtual disk.
- Ctrl + Alt + Esc goes home. The VM keeps running.
- If the VM shuts down after installing, click Create again.
- Sound plays on the server, not on the device viewing it.
- On phones and tablets, use the Home button at the top of the screen.
- Files live in ~/.chromeos-flex-web (delete the folder to start over).

Google does not officially support ChromeOS Flex in virtual machines.
