"""
Qdrant management API endpoints

Note: For brand persona management, use /brand endpoints instead.
"""
from fastapi import APIRouter
from app.core.qdrant_client import (
    get_collection_count,
    BRAND_PERSONAS_COLLECTION,
    PERSONA_CONTENT_COLLECTION
)

router = APIRouter()


@router.get("/status")
async def get_qdrant_status():
    """Get Qdrant collections status"""
    try:
        brand_personas_count = await get_collection_count(BRAND_PERSONAS_COLLECTION)
        persona_content_count = await get_collection_count(PERSONA_CONTENT_COLLECTION)

        return {
            "status": "connected",
            "collections": {
                "brand_personas": {
                    "name": BRAND_PERSONAS_COLLECTION,
                    "count": brand_personas_count
                },
                "persona_content": {
                    "name": PERSONA_CONTENT_COLLECTION,
                    "count": persona_content_count
                }
            },
            "note": "Use /brand endpoints for persona and content management"
        }
    except Exception as e:
        return {
            "status": "error",
            "error": str(e)
        }
