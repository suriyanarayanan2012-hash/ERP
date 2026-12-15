@echo off
title Sahara Motors ERP - Local Network / Wi-Fi Server
color 0A

echo ==============================================================================
echo                 SAHARA MOTORS ERP - LOCAL WI-FI LAUNCHER                      
echo ==============================================================================
echo.

REM Detect Local IPv4 on Wi-Fi/Ethernet
for /f "tokens=4" %%a in ('route print ^| findstr 0.0.0.0.*0.0.0.0 ^| findstr /v "127.0.0.1"') do (
    set LOCAL_IP=%%a
    goto :found_ip
)

:found_ip
if "%LOCAL_IP%"=="" set LOCAL_IP=192.168.1.9

echo [1/2] Local Wi-Fi IP Address: %LOCAL_IP%
echo.
echo [2/2] Access Links for Any Device on Same Wi-Fi:
echo       -------------------------------------------------------------
echo       * ERP Frontend:  http://%LOCAL_IP%:5503/login.html
echo       * Backend API:   http://%LOCAL_IP%:8000/api/health
echo       -------------------------------------------------------------
echo.
echo Starting Laravel Backend API on 0.0.0.0:8000...
echo Keep this window OPEN while staff are using the ERP.
echo.

cd /d "%~dp0..\backend"
php artisan serve --host=0.0.0.0 --port=8000
pause
