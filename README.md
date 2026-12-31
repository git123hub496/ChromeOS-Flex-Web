# ChromeOS Flex Web

One button downloads ChromeOS Flex, creates a VM and shows it full screen in your browser.

Runs on your own Linux computer and opens in your browser at localhost.
This command installs, updates and starts it:

    bash <(wget -qO- https://raw.githubusercontent.com/git123hub496/ChromeOS-Flex-Web/main/run.sh)

Without KVM or a usable GPU it falls back to software, which is very slow and may
not get ChromeOS Flex to a picture at all.

- First run: click Create, then Open ChromeOS, then install ChromeOS Flex to the virtual disk.
- Ctrl + Alt + Esc goes home. The VM keeps running.
- If the VM shuts down after installing, click Create again.
- The Home button at the top of the screen also goes back.
- Files live in ~/.chromeos-flex-web (delete the folder to start over).

Google does not officially support ChromeOS Flex in virtual machines.
