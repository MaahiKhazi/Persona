"""
Content generation API endpoints (Legacy)

Note: For brand persona-based content generation, use /brand/generate endpoint
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.schemas.content import (
    ContentGenerationRequest,
    GeneratedContentResponse,
)
from app.services.content_service import ContentService

router = APIRouter()


@router.post("/generate", response_model=GeneratedContentResponse)
async def generate_content(
    request: ContentGenerationRequest,
    db: Session = Depends(get_db),
    user_id: int = 1  # TODO: Get from auth
):
    """Generate personalized content (legacy endpoint using persona ID)"""
    try:
        content = await ContentService.generate_content(db, request, user_id)
        return content
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Content generation failed: {str(e)}")


@router.get("/history", response_model=List[GeneratedContentResponse])
async def get_content_history(
    persona_id: int = None,
    limit: int = 50,
    db: Session = Depends(get_db),
    user_id: int = 1  # TODO: Get from auth
):
    """Get content generation history"""
    content_list = await ContentService.get_content_history(
        db, user_id, persona_id, limit
    )
    return content_list

