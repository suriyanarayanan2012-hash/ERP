@echo off
title Sahara Motors ERP - Wi-Fi & LAN Master Launcher
color 0B

echo ==============================================================================
echo                 SAHARA MOTORS ERP - WI-FI NETWORK LAUNCHER                   
echo ==============================================================================
echo.
echo Detecting Local Network Configuration...

REM Find primary active Wi-Fi IPv4 address using Node helper
for /f "tokens=*" %%i in ('node -e "const os=require('os');const ifaces=os.networkInterfaces();for(const d in ifaces){ifaces[d].forEach(x=>{if(x.family==='IPv4'&&!x.internal&&!d.includes('vEthernet')&&!d.includes('Loopback')){console.log(x.address);}})}" 2^>nul') do (
    set WIFI_IP=%%i
)

if "%WIFI_IP%"=="" set WIFI_IP=192.168.1.6

echo.
echo ==============================================================================
echo   HOST LAPTOP IP ADDRESS:  %WIFI_IP%
echo ==============================================================================
echo.
echo   [1] Access from THIS computer:
echo       Frontend: http://localhost:5503/login.html
echo       API:      http://localhost:8000/api/health
echo.
echo   [2] Access from ANY OTHER LAPTOP / TABLET on the SAME WI-FI:
echo       ------------------------------------------------------------------
echo       >>> http://%WIFI_IP%:5503/login.html <<<
echo       ------------------------------------------------------------------
echo.
echo Starting Laravel 12 Backend API Server on 0.0.0.0:8000...
start "Sahara ERP - Backend API (Port 8000)" /min cmd /c "cd /d "%~dp0backend" && php artisan serve --host=0.0.0.0 --port=8000"

timeout /t 2 /nobreak >nul

echo Starting Sahara ERP Frontend Web Server on 0.0.0.0:5503...
echo.
echo (Keep this terminal open while team members are using the ERP over Wi-Fi)
echo ==============================================================================
echo.

node "%~dp0tools\lan-server.js"
