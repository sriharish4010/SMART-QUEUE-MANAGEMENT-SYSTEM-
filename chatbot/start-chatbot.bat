@echo off
echo ========================================
echo Starting Lightweight Chatbot Server
echo ========================================
echo.

cd /d "%~dp0"

REM Check if .env file exists
if not exist ".env" (
    echo ERROR: .env file not found!
    echo Please create .env file with your OPENAI_API_KEY
    echo See .env.example for template
    pause
    exit /b 1
)

echo [OK] .env file found
echo [OK] Starting chatbot on http://localhost:5005
echo.
echo Press Ctrl+C to stop the server
echo ========================================
echo.

python lightweight-chatbot.py --no-debug

pause
