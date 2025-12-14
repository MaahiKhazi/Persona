"""
Marketing AI Assistant - Main FastAPI Application
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager

from app.config import settings
from app.api.v1 import router as api_router
from app.core.database import init_db
from app.core.qdrant_client import init_qdrant


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan events"""
    # Startup
    await init_db()
    await init_qdrant()
    yield
    # Shutdown
    pass


app = FastAPI(
    title="Marketing AI Assistant API",
    description="AI-powered marketing platform with individual-level personalization",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(api_router, prefix="/api/v1")


@app.get("/")
async def root():
    """Root endpoint"""
    return JSONResponse({
        "message": "Marketing AI Assistant API",
        "version": "1.0.0",
        "status": "running"
    })


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    from app.core.qdrant_client import qdrant_client
    from app.core.database import SessionLocal
    from sqlalchemy import text
    
    # Check database connection
    db_status = "healthy"
    try:
        db = SessionLocal()
        db.execute(text("SELECT 1"))
        db.close()
    except Exception as e:
        db_status = "unhealthy"
    
    # Check Qdrant connection
    qdrant_status = "healthy"
    try:
        if qdrant_client:
            collections = qdrant_client.get_collections()
        else:
            qdrant_status = "unavailable"
    except Exception as e:
        qdrant_status = "unhealthy"
    
    overall_status = "healthy" if db_status == "healthy" and qdrant_status == "healthy" else "degraded"
    
    return JSONResponse({
        "status": overall_status,
        "service": "marketing-ai-assistant",
        "database": db_status,
        "qdrant": qdrant_status
    })


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=True
    )

