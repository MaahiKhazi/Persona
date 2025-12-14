# Docker Setup Complete ✅

The Marketing AI Assistant application is now fully dockerized and ready to run!

## What's Included

### Docker Configuration Files

1. **`docker-compose.yml`** - Development environment
   - PostgreSQL database
   - Qdrant vector database
   - Backend (FastAPI) with hot reload
   - Frontend (Next.js) with hot reload

2. **`docker-compose.prod.yml`** - Production environment
   - Optimized builds
   - Production settings
   - Restart policies
   - Health checks

3. **Dockerfiles**
   - `backend/Dockerfile` - Production backend
   - `backend/Dockerfile.dev` - Development backend
   - `frontend/Dockerfile` - Production frontend
   - `frontend/Dockerfile.dev` - Development frontend

4. **`.dockerignore`** - Excludes unnecessary files from builds

### Startup Scripts

- **`start.sh`** - Linux/Mac startup script
- **`start.bat`** - Windows startup script
- **`Makefile`** - Convenient make commands

## Quick Start

### 1. Set Environment Variables

Create a `.env` file in the root directory (optional):

```bash
GEMINI_API_KEY=your-gemini-api-key
FREEPIK_API_KEY=your-freepik-api-key  # optional
SECRET_KEY=your-secret-key
```

Or export them:

```bash
export GEMINI_API_KEY=your-gemini-api-key
export FREEPIK_API_KEY=your-freepik-api-key
export SECRET_KEY=your-secret-key
```

### 2. Start the Application

**Option A: Using startup script**
```bash
# Linux/Mac
./start.sh

# Windows
start.bat
```

**Option B: Using docker-compose**
```bash
docker-compose up --build
```

**Option C: Using Makefile**
```bash
make build
make up
```

### 3. Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs
- **Qdrant Dashboard**: http://localhost:6333/dashboard

## Services

| Service | Port | Description |
|---------|------|-------------|
| Frontend | 3000 | Next.js React application |
| Backend | 8000 | FastAPI Python application |
| PostgreSQL | 5432 | Relational database |
| Qdrant | 6333, 6334 | Vector database (HTTP, gRPC) |

## Useful Commands

### View Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend

# Or using Makefile
make logs
make logs-backend
make logs-frontend
```

### Stop Services
```bash
docker-compose down

# Remove volumes too
docker-compose down -v
```

### Restart Services
```bash
docker-compose restart

# Or specific service
docker-compose restart backend
```

### Run Tests
```bash
# All tests
make test

# Backend only
make test-backend

# Frontend only
make test-frontend
```

### Access Container Shell
```bash
# Backend
docker-compose exec backend /bin/bash

# Frontend
docker-compose exec frontend /bin/sh
```

## Production Deployment

For production, use the production compose file:

```bash
# Set production environment variables
export GEMINI_API_KEY=your-key
export SECRET_KEY=your-secret-key
export POSTGRES_PASSWORD=secure-password
export NEXT_PUBLIC_API_URL=https://your-api-domain.com

# Build and start
docker-compose -f docker-compose.prod.yml build
docker-compose -f docker-compose.prod.yml up -d
```

## Troubleshooting

### Port Already in Use
If a port is already in use, you can change it in `docker-compose.yml`:
```yaml
ports:
  - "3001:3000"  # Change external port
```

### Services Not Starting
1. Check Docker is running: `docker info`
2. Check logs: `docker-compose logs`
3. Verify environment variables are set
4. Check disk space: `docker system df`

### Database Connection Issues
1. Wait for PostgreSQL to be healthy (check logs)
2. Verify DATABASE_URL in backend environment
3. Check network connectivity between containers

### Frontend Can't Connect to Backend
1. Verify `NEXT_PUBLIC_API_URL` is set correctly
2. In Docker, use service name: `http://backend:8000`
3. Check CORS settings in backend

## Architecture

```
┌─────────────┐
│  Frontend   │ (Next.js)
│  Port 3000  │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Backend    │ (FastAPI)
│   Port 8000  │
└──┬───────┬───┘
   │       │
   ▼       ▼
┌──────┐ ┌────────┐
│Postgres│ │ Qdrant │
│Port5432│ │Port6333│
└──────┘ └────────┘
```

## Data Persistence

Data is persisted in Docker volumes:
- `postgres_data` - Database files
- `qdrant_data` - Vector embeddings
- `backend_data` - Application data

To remove all data:
```bash
docker-compose down -v
```

## Health Checks

All services include health checks:
- PostgreSQL: Database readiness
- Qdrant: HTTP endpoint
- Backend: `/health` endpoint

Services wait for dependencies to be healthy before starting.

## Next Steps

1. ✅ Docker setup complete
2. ✅ All services configured
3. ✅ Health checks enabled
4. ✅ Development and production configs ready
5. 🚀 Start building your marketing AI assistant!

For more details, see `DOCKER.md` and `README.md`.

