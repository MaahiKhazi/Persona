# Docker Setup Guide

This document provides detailed information about the Docker setup for the Marketing AI Assistant.

## Architecture

The application consists of 4 main services:

1. **PostgreSQL** - Relational database for application data
2. **Qdrant** - Vector database for persona embeddings
3. **Backend** - FastAPI application (Python)
4. **Frontend** - Next.js application (Node.js)

## Development Setup

### Prerequisites

- Docker Desktop (or Docker Engine + Docker Compose)
- At least 4GB RAM available
- Ports 3000, 8000, 5432, 6333, 6334 available

### Starting the Application

```bash
# Build and start all services
docker-compose up --build

# Or in detached mode
docker-compose up -d --build

# View logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f backend
docker-compose logs -f frontend
```

### Stopping the Application

```bash
# Stop services (keeps volumes)
docker-compose down

# Stop and remove volumes
docker-compose down -v
```

## Service Details

### PostgreSQL

- **Image**: `postgres:15-alpine`
- **Port**: `5432`
- **Database**: `marketing_ai`
- **User**: `postgres`
- **Password**: `postgres` (change in production)
- **Volume**: `postgres_data` (persists data)

### Qdrant

- **Image**: `qdrant/qdrant:latest`
- **Ports**: `6333` (HTTP), `6334` (gRPC)
- **Volume**: `qdrant_data` (persists vectors)
- **Dashboard**: http://localhost:6333/dashboard

### Backend

- **Base Image**: `python:3.11-slim`
- **Port**: `8000`
- **Development**: Uses `Dockerfile.dev` with hot reload
- **Production**: Uses `Dockerfile` optimized build
- **Health Check**: http://localhost:8000/health

### Frontend

- **Base Image**: `node:18-alpine`
- **Port**: `3000`
- **Development**: Uses `Dockerfile.dev` with hot reload
- **Production**: Uses `Dockerfile` with standalone build
- **API URL**: Configured via `NEXT_PUBLIC_API_URL`

## Environment Variables

### Backend Environment Variables

Set these in `docker-compose.yml` or via `.env` file:

```bash
QDRANT_URL=http://qdrant:6333
DATABASE_URL=postgresql://postgres:postgres@postgres:5432/marketing_ai
GEMINI_API_KEY=your-gemini-api-key
FREEPIK_API_KEY=your-freepik-api-key  # optional
SECRET_KEY=your-secret-key
```

### Frontend Environment Variables

```bash
NEXT_PUBLIC_API_URL=http://localhost:8000
NODE_ENV=development  # or production
```

## Volumes

The following volumes are created:

- `postgres_data` - PostgreSQL database files
- `qdrant_data` - Qdrant vector storage
- `backend_data` - Backend application data (if needed)

## Health Checks

All services include health checks:

- **PostgreSQL**: Checks if database is ready
- **Qdrant**: Checks HTTP endpoint
- **Backend**: Checks `/health` endpoint

Services wait for dependencies to be healthy before starting.

## Development vs Production

### Development (`docker-compose.yml`)

- Hot reload enabled for both frontend and backend
- Source code mounted as volumes
- Development dependencies included
- Debug logging enabled

### Production (`docker-compose.prod.yml`)

- Optimized builds
- No source code volumes
- Production dependencies only
- Restart policies set
- Health checks enabled

## Troubleshooting

### Services won't start

1. Check if ports are available:
   ```bash
   netstat -an | grep -E '3000|8000|5432|6333'
   ```

2. Check Docker logs:
   ```bash
   docker-compose logs
   ```

3. Verify environment variables are set

### Database connection errors

1. Wait for PostgreSQL to be healthy:
   ```bash
   docker-compose ps
   ```

2. Check database logs:
   ```bash
   docker-compose logs postgres
   ```

### Qdrant connection errors

1. Verify Qdrant is running:
   ```bash
   curl http://localhost:6333/health
   ```

2. Check Qdrant logs:
   ```bash
   docker-compose logs qdrant
   ```

### Frontend can't connect to backend

1. Verify `NEXT_PUBLIC_API_URL` is correct
2. Check backend is running:
   ```bash
   curl http://localhost:8000/health
   ```

3. Check CORS settings in backend

### Rebuilding after code changes

```bash
# Rebuild specific service
docker-compose build backend
docker-compose up -d backend

# Rebuild all services
docker-compose build
docker-compose up -d
```

### Clearing all data

```bash
# Stop and remove everything
docker-compose down -v

# Remove all images
docker-compose down --rmi all

# Clean Docker system
docker system prune -a
```

## Performance Tips

1. **Allocate enough resources**: Give Docker at least 4GB RAM
2. **Use volumes for node_modules**: Prevents slow file system on macOS/Windows
3. **Use .dockerignore**: Excludes unnecessary files from build context
4. **Multi-stage builds**: Production images are optimized

## Security Considerations

1. **Change default passwords** in production
2. **Use secrets management** for API keys
3. **Limit exposed ports** in production
4. **Use HTTPS** in production
5. **Set proper CORS** origins
6. **Enable firewall** rules

## Monitoring

### View resource usage

```bash
docker stats
```

### View service status

```bash
docker-compose ps
```

### Check service health

```bash
# Backend
curl http://localhost:8000/health

# Qdrant
curl http://localhost:6333/health

# PostgreSQL
docker-compose exec postgres pg_isready -U postgres
```

