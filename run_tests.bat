@echo off
echo ===================================================
echo 🧪 Smart Fisheries - Running All Automated Tests
echo ===================================================

echo.
echo ⚙️ Running Backend (Python/FastAPI) Tests...
pytest tests/backend
if %errorlevel% neq 0 (
    echo ❌ Backend tests failed!
    exit /b %errorlevel%
)

echo.
echo 🖥️ Running Frontend (React/Vitest) Tests...
call npm run test
if %errorlevel% neq 0 (
    echo ❌ Frontend tests failed!
    exit /b %errorlevel%
)

echo.
echo ✅ All tests passed successfully!
