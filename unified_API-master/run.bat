@echo off
REM Start the Unified API backend (FastAPI) using the project's Python 3.12 venv.
REM Redis settings are loaded automatically from the .env file.

cd /d "%~dp0"

if not exist ".venv312\Scripts\uvicorn.exe" (
    echo [ERROR] .venv312 not found. Create it and install requirements first:
    echo     py -3.12 -m venv .venv312
    echo     .\.venv312\Scripts\pip install -r requirements.txt
    exit /b 1
)

echo Starting Unified API on http://127.0.0.1:8080 ...
".venv312\Scripts\uvicorn.exe" app.main:app --reload --port 8080
