# Docker Build Optimization Guide

## Why Builds Are Slow

The initial build takes a long time because:
1. **npm install** downloads all Node.js packages (~16 minutes)
2. **pip install** downloads all Python packages
3. No caching on first build
4. Large dependency trees

## Optimizations Applied

### 1. BuildKit Cache Mounts

Both Dockerfiles now use BuildKit cache mounts:
- **Frontend**: Caches npm packages in `/root/.npm`
- **Backend**: Caches pip packages in `/root/.cache/pip`

This means subsequent builds will be **much faster** (seconds instead of minutes).

### 2. Layer Caching

Dockerfiles are structured to maximize layer caching:
- Dependencies are installed before copying application code
- Only dependency files are copied first
- Application code is copied last

### 3. .dockerignore Files

Both frontend and backend have `.dockerignore` files to exclude:
- `node_modules/` (frontend)
- `__pycache__/` (backend)
- `.git/`
- Test files
- Documentation

## Build Times

### First Build (No Cache)
- Frontend: ~15-20 minutes (npm install)
- Backend: ~5-10 minutes (pip install)
- **Total: ~20-30 minutes**

### Subsequent Builds (With Cache)
- Frontend: ~30 seconds - 2 minutes
- Backend: ~10-30 seconds
- **Total: ~1-3 minutes**

### Rebuild After Code Changes Only
- Frontend: ~10-30 seconds
- Backend: ~5-15 seconds
- **Total: ~15-45 seconds**

## Enabling BuildKit (Recommended)

BuildKit provides better caching and parallel builds. Enable it:

**Windows (PowerShell):**
```powershell
$env:DOCKER_BUILDKIT=1
$env:COMPOSE_DOCKER_CLI_BUILD=1
docker-compose up --build
```

**Linux/Mac:**
```bash
export DOCKER_BUILDKIT=1
export COMPOSE_DOCKER_CLI_BUILD=1
docker-compose up --build
```

Or add to your shell profile:
```bash
# ~/.bashrc or ~/.zshrc
export DOCKER_BUILDKIT=1
export COMPOSE_DOCKER_CLI_BUILD=1
```

## Faster Development Workflow

### Option 1: Build Once, Use Volumes
```bash
# Build once
docker-compose build

# Start with volumes (code changes reflected immediately)
docker-compose up
```

### Option 2: Build Only Changed Services
```bash
# Build only backend
docker-compose build backend
docker-compose up

# Build only frontend
docker-compose build frontend
docker-compose up
```

### Option 3: Use Pre-built Images
For production, use pre-built images or CI/CD cache.

## Troubleshooting Slow Builds

### Check BuildKit is Enabled
```bash
docker buildx version
```

### Clear Build Cache (if needed)
```bash
docker builder prune
```

### Check Network Speed
Slow internet = slow package downloads. Consider:
- Using a faster network
- Setting up a local package mirror
- Using Docker build cache

### Monitor Build Progress
```bash
docker-compose build --progress=plain
```

## Additional Optimizations

### 1. Use .npmrc for npm
Create `frontend/.npmrc`:
```
cache=/root/.npm
```

### 2. Use pip.conf for pip
Create `backend/pip.conf`:
```ini
[global]
cache-dir = /root/.cache/pip
```

### 3. Multi-stage Builds
Production Dockerfiles already use multi-stage builds for smaller images.

### 4. Parallel Builds
BuildKit automatically builds services in parallel when possible.

## Expected Performance

After the first build, you should see:
- **Code changes**: 15-45 seconds
- **Dependency changes**: 1-3 minutes
- **Full rebuild**: 20-30 minutes (only when needed)

## Tips

1. **Don't rebuild unless necessary**: Use `docker-compose up` after initial build
2. **Use volumes for development**: Code changes are reflected immediately
3. **Keep dependencies stable**: Frequent dependency changes trigger rebuilds
4. **Use BuildKit**: Significantly faster builds
5. **Monitor Docker resources**: Ensure Docker has enough CPU/RAM

---

**Note**: The first build will always be slow. Subsequent builds will be much faster thanks to caching!

