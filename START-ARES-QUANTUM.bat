@echo off
setlocal EnableExtensions EnableDelayedExpansion
cd /d "%~dp0"
set PORT=4173
:check_port
netstat -ano | findstr /R /C:":!PORT! .*LISTENING" >nul
if not errorlevel 1 (
  set /a PORT+=1
  if !PORT! GTR 4185 (
    echo Tidak menemukan port kosong dari 4173 hingga 4185.
    echo Tutup server Ares Quantum lain, lalu coba lagi.
    pause
    goto :eof
  )
  goto check_port
)
where node >nul 2>nul
if %errorlevel%==0 (
  start "Ares Quantum Server" cmd /k "set PORT=!PORT!&& node ares-server.mjs"
  timeout /t 2 /nobreak >nul
  start "" http://127.0.0.1:!PORT!
  echo.
  echo Ares Quantum is opening at http://127.0.0.1:!PORT!
  echo Keep the Ares Quantum Server window open while using the dashboard.
  goto :eof
)
echo Node.js 20+ tidak ditemukan. Install Node.js, lalu jalankan file ini lagi.
pause
