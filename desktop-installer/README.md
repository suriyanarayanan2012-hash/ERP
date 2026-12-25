# Sahara Motors ERP — Windows Desktop Installer

Send **`desktop-installer/dist/SaharaMotorsERP-Setup-CompactIcon.exe`** to your client. This release uses a new icon layout and filename so Windows creates a fresh shortcut icon instead of reusing the previous cached icon.

## What the Installer Does
1. Installs the desktop launcher to `%LocalAppData%\SaharaMotorsERP\` (no Administrator password required).
2. Creates a **Desktop shortcut (`Sahara Motors ERP`)** and **Start Menu shortcut** using the official Sahara Motors icon.
3. Registers **Sahara Motors ERP** in Windows **Settings → Apps → Installed Apps** for one-click uninstall.
4. Clicking the Desktop icon opens `https://erp.saharamotorsbh.com/` in a dedicated **App Window** (Microsoft Edge `--app=` mode with automatic Chrome/default browser fallback), keeping all invoices, printing, Excel exports, uploads, Arabic RTL, and WhatsApp links working natively.

## Note on First Run (Windows SmartScreen)
Because the `.exe` does not have an EV Code Signing Certificate, Windows Defender SmartScreen may show *"Windows protected your PC"* on first download — click **More info → Run anyway** once.

## Rebuilding
Run `build-installer.bat` in this folder to rebuild the launcher and setup package using Windows' built-in `.NET 4.x` C# compiler (`csc.exe`). The script also creates a date-stamped setup package for this logo update.
