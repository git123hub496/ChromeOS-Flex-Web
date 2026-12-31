# ChromeOS Flex Web

One button downloads ChromeOS Flex, creates a VM and shows it full screen in your browser.

The server runs on Linux. Any device with a modern browser can use it.
Needs Node.js 20+.

One command installs, updates and starts it on a Linux computer:

    bash <(wget -qO- https://raw.githubusercontent.com/git123hub496/ChromeOS-Flex-Web/main/run.sh)

For other devices, run the same command with `PASSWORD='pick-a-long-one'` in front.

Other devices on your home network:

    PASSWORD='pick-a-long-one' ~/chromeos-flex-web/run.sh  # any username; open the address it prints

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
