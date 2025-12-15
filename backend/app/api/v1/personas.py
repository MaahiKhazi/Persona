"""
Persona API endpoints
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.schemas.persona import (
    PersonaCreate, PersonaUpdate, PersonaResponse,
    InteractionCreate, InteractionResponse, PersonaInsight,
    PersonaDemographicInsight
)
from app.services.persona_service import PersonaService

router = APIRouter()


def persona_to_response(persona) -> dict:
    """Convert persona model to response with brand fields from preferences"""
    prefs = persona.preferences or {}
    logo_url = None
    banner_url = None
    if prefs.get("logo_base64"):
        logo_url = f"data:image/png;base64,{prefs.get('logo_base64')}"
    if prefs.get("banner_base64"):
        banner_url = f"data:image/png;base64,{prefs.get('banner_base64')}"

    return {
        "id": persona.id,
        "external_user_id": persona.external_user_id,
        "user_id": persona.user_id,
        "preferences": persona.preferences,
        "created_at": persona.created_at,
        "updated_at": persona.updated_at,
        "description": prefs.get("description", ""),
        "brand_voice": prefs.get("brand_voice", "professional"),
        "target_audience": prefs.get("target_audience", ""),
        "visual_style": prefs.get("visual_style", "modern"),
        "color_palette": prefs.get("color_palette", []),
        "keywords": prefs.get("keywords", []),
        "logo_url": logo_url,
        "banner_url": banner_url,
        "taglines": prefs.get("taglines", [])
    }


@router.get("/", response_model=List[PersonaResponse])
async def list_personas(
    db: Session = Depends(get_db),
    skip: int = 0,
    limit: int = 100
):
    """List all personas"""
    personas = await PersonaService.get_personas(db, skip=skip, limit=limit)
    return [persona_to_response(p) for p in personas]


@router.post("/", response_model=PersonaResponse)
async def create_persona(
    persona_data: PersonaCreate,
    db: Session = Depends(get_db),
    user_id: int = 1  # TODO: Get from auth
):
    """Create a new persona with brand details"""
    persona = await PersonaService.create_persona(db, persona_data, user_id)
    return persona_to_response(persona)


@router.get("/{persona_id}", response_model=PersonaResponse)
async def get_persona(
    persona_id: int,
    db: Session = Depends(get_db)
):
    """Get persona by ID"""
    persona = await PersonaService.get_persona(db, persona_id)
    if not persona:
        raise HTTPException(status_code=404, detail="Persona not found")
    return persona_to_response(persona)


@router.post("/{persona_id}/interactions", response_model=InteractionResponse)
async def add_interaction(
    persona_id: int,
    interaction_data: InteractionCreate,
    db: Session = Depends(get_db)
):
    """Add an interaction to a persona"""
    interaction_data.persona_id = persona_id
    interaction = await PersonaService.add_interaction(db, interaction_data)
    return interaction


@router.get("/{persona_id}/insights", response_model=PersonaInsight)
async def get_persona_insights(
    persona_id: int,
    db: Session = Depends(get_db)
):
    """Get insights for a persona"""
    insights = await PersonaService.get_persona_insights(db, persona_id)
    return insights


@router.get("/{persona_id}/demographic-insights")
async def get_persona_demographic_insights(
    persona_id: int,
    db: Session = Depends(get_db)
):
    """Get demographic and regional insights for a persona"""
    from app.services.persona_demographic_insights import PersonaDemographicInsights

    try:
        # Verify persona exists
        persona = await PersonaService.get_persona(db, persona_id)
        if not persona:
            raise HTTPException(status_code=404, detail="Persona not found")

        # Get demographic insights
        insights = await PersonaDemographicInsights.get_persona_regional_insights(persona_id)
        return insights
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate insights: {str(e)}")


@router.delete("/{persona_id}")
async def delete_persona(
    persona_id: int,
    db: Session = Depends(get_db)
):
    """Delete a persona and its associated data"""
    success = await PersonaService.delete_persona(db, persona_id)
    if not success:
        raise HTTPException(status_code=404, detail="Persona not found")
    return {"success": True, "message": f"Persona {persona_id} deleted successfully"}

