"""
Brand persona and content API endpoints
"""
from fastapi import APIRouter, HTTPException
from typing import List
from app.schemas.content import (
    CreateBrandPersonaRequest,
    BrandPersonaResponse,
    BrandPersonaListResponse,
    BrandContentRequest,
    BrandContentResponse,
    PersonaContentHistoryResponse,
    FinalizeContentRequest,
    FinalizeContentResponse
)
from app.services.brand_content_service import BrandContentService
from app.core.qdrant_client import get_qdrant_stats

router = APIRouter()


# ============ Persona Endpoints ============

@router.post("/personas", response_model=BrandPersonaResponse)
async def create_persona(request: CreateBrandPersonaRequest):
    """
    Create a new brand persona.

    The persona will be used to generate consistent, on-brand content.
    Optionally provide example_content to establish the initial style.
    """
    try:
        return await BrandContentService.create_persona(request)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create persona: {str(e)}")


@router.get("/personas", response_model=BrandPersonaListResponse)
async def list_personas():
    """Get all brand personas"""
    try:
        personas = await BrandContentService.get_all_personas()
        return BrandPersonaListResponse(
            personas=personas,
            total=len(personas)
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get personas: {str(e)}")


@router.get("/personas/{persona_id}", response_model=BrandPersonaResponse)
async def get_persona(persona_id: str):
    """Get a specific brand persona"""
    try:
        persona = await BrandContentService.get_persona(persona_id)
        if not persona:
            raise HTTPException(status_code=404, detail="Persona not found")
        return persona
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get persona: {str(e)}")


@router.get("/personas/{persona_id}/history", response_model=PersonaContentHistoryResponse)
async def get_persona_history(persona_id: str):
    """Get content history for a persona"""
    try:
        history = await BrandContentService.get_persona_history(persona_id)
        return PersonaContentHistoryResponse(**history)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get history: {str(e)}")


# ============ Content Generation Endpoints ============

@router.post("/generate", response_model=BrandContentResponse)
async def generate_content(request: BrandContentRequest):
    """
    Generate content for a brand persona with style consistency.

    The system will:
    1. Retrieve the persona's brand guidelines
    2. Find previous content examples for style reference
    3. Generate new content matching the established style
    4. Optionally generate a matching image with Nano Banana

    NOTE: Content is NOT automatically saved. Call /finalize to save to style memory.
    """
    try:
        return await BrandContentService.generate_content(request)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Content generation failed: {str(e)}")


@router.post("/finalize", response_model=FinalizeContentResponse)
async def finalize_content(request: FinalizeContentRequest):
    """
    Finalize and save content to style memory.

    Call this endpoint when user approves the generated content.
    The content will be stored and used as a style reference for future content generation.
    """
    try:
        return await BrandContentService.finalize_content(request)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to finalize content: {str(e)}")


# ============ Status Endpoint ============

@router.get("/status")
async def get_status():
    """Get brand content system status"""
    try:
        stats = await get_qdrant_stats()
        return {
            "status": "healthy",
            "brand_personas": stats.get("brand_personas", 0),
            "stored_content": stats.get("persona_content", 0)
        }
    except Exception as e:
        return {
            "status": "error",
            "error": str(e)
        }
