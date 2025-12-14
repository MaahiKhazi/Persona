# Quick Start Guide

## ✅ API Keys Configured

Your API keys have been set up:

- **Gemini API Key**: ✅ Configured
- **Freepik API Key**: ✅ Configured

## 🚀 Start the Application

### Option 1: Using Docker Compose (Recommended)

```bash
# Build and start all services
docker-compose up --build

# Or in detached mode (runs in background)
docker-compose up -d --build
```

### Option 2: Using Makefile

```bash
# Build images
make build

# Start services
make up

# View logs
make logs
```

### Option 3: Using Startup Scripts

**Windows:**
```bash
setup-env.bat
docker-compose up --build
```

**Linux/Mac:**
```bash
chmod +x setup-env.sh
./setup-env.sh
docker-compose up --build
```

## 📍 Access Points

Once the services are running, access:

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs
- **Qdrant Dashboard**: http://localhost:6333/dashboard

## 🔍 Verify API Keys

The application will automatically use the API keys from the `.env` file:

- Gemini API key is used for:
  - Text content generation
  - Embedding generation
  - Image generation (Imagen)

- Freepik API key is used for:
  - Stock image search
  - Image downloads
  - Icon search and download

## 🧪 Test the APIs

### Test Gemini Integration

```bash
# Check backend health
curl http://localhost:8000/health

# Generate content (example)
curl -X POST http://localhost:8000/api/v1/content/generate \
  -H "Content-Type: application/json" \
  -d '{
    "persona_id": 1,
    "content_type": "email",
    "topic": "Product Launch",
    "include_image": true
  }'
```

### Test Freepik Integration

```bash
# Search Freepik resources
curl "http://localhost:8000/api/v1/freepik/resources/search?query=marketing&resource_type=vector&limit=5"

# Search icons
curl "http://localhost:8000/api/v1/freepik/icons/search?query=business&limit=5"
```

## 📝 Environment Variables

Your `.env` file contains:

```env
GEMINI_API_KEY=AIzaSyBjh5haG6B7r_9DLBLOIqX4SktG1LhtNDY
FREEPIK_API_KEY=FPSX6ce181a09ad3426994589ef46a7ec80f
SECRET_KEY=marketing-ai-assistant-secret-key-change-in-production-2024
```

**⚠️ Security Note**: The `.env` file is in `.gitignore` and should not be committed to version control.

## 🐛 Troubleshooting

### Services won't start

1. Check Docker is running:
   ```bash
   docker info
   ```

2. Check logs:
   ```bash
   docker-compose logs
   ```

3. Verify API keys are set:
   ```bash
   # Windows PowerShell
   Get-Content .env
   
   # Linux/Mac
   cat .env
   ```

### API key errors

If you see authentication errors:

1. Verify keys are correct in `.env`
2. Check the keys are being passed to containers:
   ```bash
   docker-compose exec backend env | grep API_KEY
   ```

3. Restart services:
   ```bash
   docker-compose restart backend
   ```

## 🎯 Next Steps

1. **Create a Persona**: Use the frontend or API to create your first persona
2. **Add Interactions**: Track user interactions to build the persona
3. **Generate Content**: Create personalized content using the persona
4. **View Insights**: Get AI-generated insights about your personas

## 📚 Documentation

- Full documentation: See `README.md`
- Docker setup: See `DOCKER.md`
- API documentation: http://localhost:8000/docs (when running)

---

**Ready to go!** 🚀 Start the application and begin creating personalized marketing content!

