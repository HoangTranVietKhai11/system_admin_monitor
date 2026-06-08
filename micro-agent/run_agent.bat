@echo off
TITLE IT Monitor - Micro Agent
echo ==========================================
echo    IT INFRASTRUCTURE MONITOR - AGENT
echo ==========================================
echo.

:: 1. Kiểm tra Node.js
node -v >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Khong tim thay Node.js! Hay cai dat Node.js truoc.
    pause
    exit
)

:: 2. Kiểm tra thư viện
if not exist "node_modules\" (
    echo [INFO] Dang cai dat thu vien (npm install)... Vui long cho...
    call npm install
)

:: 3. Chạy Agent
echo [INFO] Dang khoi dong Micro-Agent tren cong 5001...
echo.
node server.js

:: Nếu bị crash, giữ cửa sổ lại để xem lỗi
echo.
echo [CRASH] Micro-Agent da dung lai dot ngot.
pause
