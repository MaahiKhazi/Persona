@echo off
REM Marketing AI Assistant - Startup Script for Windows

echo Starting Marketing AI Assistant...

REM Check if Docker is running
docker info >nul 2>&1
if errorlevel 1 (
    echo Docker is not running. Please start Docker Desktop and try again.
    exit /b 1
)

REM Check if .env file exists
if not exist .env (
    echo No .env file found. Please create one with your API keys.
    echo Required variables:
    echo   GEMINI_API_KEY=your-gemini-api-key
    echo   FREEPIK_API_KEY=your-freepik-api-key (optional)
    echo   SECRET_KEY=your-secret-key
)

REM Build and start services
echo Building Docker images...
docker-compose build

echo Starting services...
docker-compose up -d

echo Waiting for services to start...
timeout /t 10 /nobreak >nul

echo.
echo Services are starting!
echo.
echo Access points:
echo   Frontend:    http://localhost:3000
echo   Backend API: http://localhost:8000
echo   API Docs:    http://localhost:8000/docs
echo   Qdrant:      http://localhost:6333/dashboard
echo.
echo Useful commands:
echo   View logs:    docker-compose logs -f
echo   Stop:         docker-compose down
echo   Restart:      docker-compose restart
echo.

pause

