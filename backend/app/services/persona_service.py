"""
Persona service - handles persona creation, updates, and insights
"""
from typing import List, Dict, Optional
from sqlalchemy.orm import Session
from app.models.persona import Persona, Interaction
from app.schemas.persona import PersonaCreate, PersonaUpdate, PersonaInsight, InteractionCreate
from app.core.qdrant_client import get_qdrant_client, ensure_collection_exists
from app.core.gemini_client import generate_embeddings, generate_text_content
from qdrant_client.models import PointStruct
from app.config import settings


class PersonaService:
    """Service for managing personas"""
    
    @staticmethod
    async def create_persona(db: Session, persona_data: PersonaCreate, user_id: int) -> Persona:
        """Create a new persona with brand details"""
        # Store brand details in preferences
        preferences = persona_data.preferences or {}
        preferences.update({
            "description": persona_data.description or "",
            "brand_voice": persona_data.brand_voice or "professional",
            "target_audience": persona_data.target_audience or "",
            "visual_style": persona_data.visual_style or "modern",
            "color_palette": persona_data.color_palette or [],
            "keywords": persona_data.keywords or [],
            "logo_base64": persona_data.logo_base64,
            "banner_base64": persona_data.banner_base64,
            "taglines": persona_data.taglines or []
        })

        persona = Persona(
            user_id=user_id,
            external_user_id=persona_data.external_user_id,
            preferences=preferences
        )
        db.add(persona)
        db.commit()
        db.refresh(persona)

        # Create Qdrant collection for this persona
        collection_name = f"persona_{persona.id}"
        await ensure_collection_exists(collection_name)

        return persona
    
    @staticmethod
    async def get_persona(db: Session, persona_id: int) -> Optional[Persona]:
        """Get persona by ID"""
        return db.query(Persona).filter(Persona.id == persona_id).first()

    @staticmethod
    async def get_personas(db: Session, skip: int = 0, limit: int = 100) -> List[Persona]:
        """Get all personas"""
        return db.query(Persona).offset(skip).limit(limit).all()

    @staticmethod
    async def delete_persona(db: Session, persona_id: int) -> bool:
        """Delete a persona and its associated Qdrant collections"""
        persona = db.query(Persona).filter(Persona.id == persona_id).first()
        if not persona:
            return False

        # Delete Qdrant collections for this persona
        try:
            qdrant_client = get_qdrant_client()
            collections_to_delete = [
                f"persona_{persona_id}",
                f"persona_{persona_id}_images"
            ]
            for collection_name in collections_to_delete:
                try:
                    qdrant_client.delete_collection(collection_name)
                    print(f"[DELETE] Deleted Qdrant collection: {collection_name}")
                except Exception:
                    pass  # Collection might not exist
        except Exception as e:
            print(f"[DELETE] Error deleting Qdrant collections: {e}")

        # Delete associated generated content
        from app.models.content import GeneratedContent
        db.query(GeneratedContent).filter(GeneratedContent.persona_id == persona_id).delete()
        print(f"[DELETE] Deleted generated content for persona {persona_id}")

        # Delete associated interactions
        from app.models.persona import Interaction
        db.query(Interaction).filter(Interaction.persona_id == persona_id).delete()
        print(f"[DELETE] Deleted interactions for persona {persona_id}")

        # Delete the persona
        db.delete(persona)
        db.commit()
        print(f"[DELETE] Deleted persona {persona_id}")
        return True

    @staticmethod
    async def add_interaction(
        db: Session,
        interaction_data: InteractionCreate
    ) -> Interaction:
        """Add an interaction and update persona in Qdrant"""
        interaction = Interaction(**interaction_data.dict())
        db.add(interaction)
        db.commit()
        db.refresh(interaction)
        
        # Generate embedding for interaction
        interaction_text = f"""
        User {interaction_data.interaction_type} on {interaction_data.content_topic or 'content'}
        via {interaction_data.channel or 'channel'}
        with {interaction_data.sentiment} sentiment
        """
        
        embeddings = await generate_embeddings([interaction_text])
        
        # Store in Qdrant
        collection_name = f"persona_{interaction_data.persona_id}"
        qdrant_client = get_qdrant_client()
        
        point = PointStruct(
            id=f"interaction_{interaction.id}",
            vector=embeddings[0],
            payload={
                "user_id": interaction_data.persona_id,
                "interaction_type": interaction_data.interaction_type,
                "content_topic": interaction_data.content_topic,
                "timestamp": interaction.timestamp.isoformat(),
                "channel": interaction_data.channel,
                "sentiment": interaction_data.sentiment,
                "content_id": interaction_data.content_id,
                # Demographic fields
                "region": interaction_data.region or "Unknown",
                "state": interaction_data.state or "Unknown",
                "city": interaction_data.city or "Unknown",
                "age_group": interaction_data.age_group or "Unknown",
                "gender": interaction_data.gender or "Unknown",
                "device_type": interaction_data.device_type or "Unknown",
                "purchase_tier": interaction_data.purchase_tier or "New",
                "time_of_day": interaction_data.time_of_day or "Unknown",
                "day_of_week": interaction_data.day_of_week or "Unknown",
            }
        )
        
        qdrant_client.upsert(
            collection_name=collection_name,
            points=[point]
        )
        
        return interaction
    
    @staticmethod
    async def get_persona_insights(
        db: Session,
        persona_id: int
    ) -> PersonaInsight:
        """Generate insights for a persona using Gemini"""
        # Get persona
        persona = await PersonaService.get_persona(db, persona_id)
        if not persona:
            raise ValueError(f"Persona {persona_id} not found")
        
        # Get interactions from Qdrant
        collection_name = f"persona_{persona_id}"
        qdrant_client = get_qdrant_client()
        
        try:
            # Scroll all interactions
            results = qdrant_client.scroll(
                collection_name=collection_name,
                limit=100
            )
            
            # Separate positive and negative
            positive_interactions = [
                r for r in results[0] if r.payload.get("sentiment") == "positive"
            ]
            negative_interactions = [
                r for r in results[0] if r.payload.get("sentiment") == "negative"
            ]
            
            # Build prompt for Gemini
            prompt = f"""
            Analyze this user's interaction history and generate insights:
            
            Positive Interactions:
            {[r.payload.get('content_topic', 'N/A') for r in positive_interactions[:10]]}
            
            Negative Interactions:
            {[r.payload.get('content_topic', 'N/A') for r in negative_interactions[:10]]}
            
            Generate a JSON response with:
            1. Top 5 content topics this user likes
            2. Top 3 content topics to avoid
            3. Preferred communication channels
            4. Optimal engagement times
            5. Recommended next content
            """
            
            # Generate insights using Gemini
            insights_text = await generate_text_content(prompt)
            
            # Parse insights (simplified - in production, use structured output)
            # For now, return structured response
            return PersonaInsight(
                likes=[r.payload.get('content_topic', '') for r in positive_interactions[:5] if r.payload.get('content_topic')],
                dislikes=[r.payload.get('content_topic', '') for r in negative_interactions[:3] if r.payload.get('content_topic')],
                preferred_tone="professional",
                preferred_format="standard",
                preferred_channels=list(set([r.payload.get('channel', '') for r in results[0] if r.payload.get('channel')])),
                recommendations=["Continue engaging with preferred topics", "Avoid negative topics"]
            )
        except Exception as e:
            # If collection doesn't exist or has no data, return default
            return PersonaInsight(
                likes=[],
                dislikes=[],
                preferred_tone="professional",
                preferred_format="standard",
                preferred_channels=[],
                recommendations=["Start collecting interaction data"]
            )
    
    @staticmethod
    async def get_similar_personas(
        db: Session,
        persona_id: int,
        limit: int = 10
    ) -> List[Dict]:
        """Find similar personas using Qdrant"""
        collection_name = f"persona_{persona_id}"
        qdrant_client = get_qdrant_client()
        
        try:
            # Get a reference vector from persona
            results = qdrant_client.scroll(
                collection_name=collection_name,
                limit=1
            )
            
            if not results[0]:
                return []
            
            reference_vector = results[0][0].vector
            
            # Search across all personas (simplified - in production, use proper collection structure)
            # For now, return empty list
            return []
        except Exception:
            return []

