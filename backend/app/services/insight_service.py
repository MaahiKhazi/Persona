"""
Insight generation service
"""
from typing import List
from sqlalchemy.orm import Session
from app.models.content import Insight
from app.schemas.content import InsightRequest, InsightResponse
from app.core.gemini_client import generate_text_content
from app.services.persona_service import PersonaService


class InsightService:
    """Service for generating insights"""
    
    @staticmethod
    async def generate_insight(
        db: Session,
        request: InsightRequest,
        user_id: int
    ) -> Insight:
        """Generate insights based on request"""
        
        if request.insight_type == "persona" and request.persona_id:
            # Generate persona-specific insights
            insights = await PersonaService.get_persona_insights(db, request.persona_id)
            
            insight = Insight(
                user_id=user_id,
                insight_type="persona",
                title=f"Persona Insights for Persona {request.persona_id}",
                description=f"""
                This persona prefers: {', '.join(insights.likes[:3])}
                Avoid: {', '.join(insights.dislikes[:3])}
                Preferred channels: {', '.join(insights.preferred_channels)}
                """,
                recommendations=insights.recommendations,
                insight_metadata={"persona_id": request.persona_id}
            )
        else:
            # Generate market/aggregate insights
            prompt = """
            Analyze current marketing trends and generate actionable insights:
            1. Emerging market trends
            2. Content opportunities
            3. Optimal engagement strategies
            4. Competitive positioning
            """
            
            insights_text = await generate_text_content(prompt)
            
            insight = Insight(
                user_id=user_id,
                insight_type=request.insight_type,
                title="Market Insights",
                description=insights_text,
                recommendations=[
                    "Focus on trending topics",
                    "Optimize content for engagement",
                    "Leverage multi-channel strategies"
                ],
                insight_metadata={"scope": request.scope}
            )
        
        db.add(insight)
        db.commit()
        db.refresh(insight)
        
        return insight
    
    @staticmethod
    async def get_insights(
        db: Session,
        user_id: int,
        insight_type: str = None,
        limit: int = 50
    ) -> List[Insight]:
        """Get insights for a user"""
        query = db.query(Insight).filter(Insight.user_id == user_id)
        
        if insight_type:
            query = query.filter(Insight.insight_type == insight_type)
        
        return query.order_by(Insight.created_at.desc()).limit(limit).all()

