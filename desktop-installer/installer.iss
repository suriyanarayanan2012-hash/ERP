; Optional Inno Setup Script for Sahara Motors ERP Desktop App
; Requires Inno Setup 6 (https://jrsoftware.org/isdl.php)

[Setup]
AppId={{8F6E2B3A-4F79-4E81-A82C-SAHARA001ERP}}
AppName=Sahara Motors ERP
AppVersion=1.0.0
AppPublisher=Dhanam Technologies (for Sahara Motors W.L.L.)
AppPublisherURL=https://dhanam-technologies.com/
DefaultDirName={localappdata}\SaharaMotorsERP
DefaultGroupName=Sahara Motors ERP
PrivilegesRequired=lowest
OutputDir=dist
OutputBaseFilename=SaharaMotorsERP-InnoSetup
SetupIconFile=sahara-erp.ico
UninstallDisplayIcon={app}\sahara-motors-erp-20261224-compact.ico
Compression=lzma
SolidCompression=yes
WizardStyle=modern

[Tasks]
Name: "desktopicon"; Description: "Create a &Desktop icon"; GroupDescription: "Additional icons:"; Flags: checkedonce

[Files]
Source: "dist\SaharaMotorsERP.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "sahara-erp.ico"; DestDir: "{app}"; DestName: "sahara-motors-erp-20261224-compact.ico"; Flags: ignoreversion

[Icons]
Name: "{group}\Sahara Motors ERP"; Filename: "{app}\SaharaMotorsERP.exe"; IconFilename: "{app}\sahara-motors-erp-20261224-compact.ico"
Name: "{autodesktop}\Sahara Motors ERP"; Filename: "{app}\SaharaMotorsERP.exe"; IconFilename: "{app}\sahara-motors-erp-20261224-compact.ico"; Tasks: desktopicon

[Run]
Filename: "{app}\SaharaMotorsERP.exe"; Description: "Launch Sahara Motors ERP"; Flags: nowait postinstall skipifsilent
