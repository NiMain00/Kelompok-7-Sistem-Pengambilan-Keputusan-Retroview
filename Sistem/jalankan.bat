@echo off
cd /d "%~dp0"
echo Membuka sistem di http://127.0.0.1:8000
echo Tekan Ctrl+C untuk menghentikan server.
python -m uvicorn app:app --port 8000
pause
