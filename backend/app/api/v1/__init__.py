"""
API v1 router
"""
from fastapi import APIRouter
from app.api.v1 import personas, content, insights, freepik, qdrant, brand

router = APIRouter()

router.include_router(personas.router, prefix="/personas", tags=["personas"])
router.include_router(content.router, prefix="/content", tags=["content"])
router.include_router(insights.router, prefix="/insights", tags=["insights"])
router.include_router(freepik.router, prefix="/freepik", tags=["freepik"])
router.include_router(qdrant.router, prefix="/qdrant", tags=["qdrant"])
router.include_router(brand.router, prefix="/brand", tags=["brand"])

