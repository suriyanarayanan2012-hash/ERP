@echo off
setlocal
cd /d "%~dp0"
set "CSC=C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC%" set "CSC=C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe"

if not exist "dist" mkdir "dist"

echo [1/2] Compiling SaharaMotorsERP.exe ...
"%CSC%" /nologo /optimize+ /target:winexe /win32icon:sahara-erp.ico /out:dist\SaharaMotorsERP.exe SaharaMotorsERP.cs
if errorlevel 1 exit /b 1

echo [2/2] Compiling SaharaMotorsERP-Setup.exe ...
"%CSC%" /nologo /optimize+ /target:winexe /win32icon:sahara-erp.ico /resource:dist\SaharaMotorsERP.exe,SaharaMotorsERP.exe /resource:sahara-erp.ico,sahara-erp.ico /resource:..\assets\img\brand\sahara-motors-logo.png,sahara-logo.png /resource:..\assets\img\brand\dhanam-technologies-logo.png,dhanam-logo.png /resource:hero-showroom.jpg,hero-showroom.jpg /out:dist\SaharaMotorsERP-Setup.exe SaharaMotorsERPSetup.cs
if errorlevel 1 exit /b 1

echo.
echo Build succeeded:
dir /b dist\*.exe
copy /y dist\SaharaMotorsERP-Setup.exe dist\SaharaMotorsERP-Setup-20261224.exe >nul
copy /y dist\SaharaMotorsERP-Setup.exe dist\SaharaMotorsERP-Setup-CompactIcon.exe >nul
echo Compact-logo installer: dist\SaharaMotorsERP-Setup-CompactIcon.exe
endlocal
