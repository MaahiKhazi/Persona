"""
Deterministic mock data fixtures for persona tests
"""
from app.models.persona import Persona, Interaction


def create_test_persona_data():
    """Create deterministic test persona data"""
    return {
        "external_user_id": "test_user_123",
        "preferences": {
            "likes": ["product_updates", "tutorials", "case_studies"],
            "dislikes": ["promotional_emails", "newsletters"],
            "tone": "professional",
            "format": "detailed"
        }
    }


def create_test_interaction_data(persona_id: int):
    """Create deterministic test interaction data"""
    return {
        "persona_id": persona_id,
        "interaction_type": "click",
        "content_id": "content_001",
        "content_topic": "product_updates",
        "channel": "email",
        "sentiment": "positive",
        "metadata": {
            "timestamp": "2024-01-15T10:30:00Z",
            "duration": 120
        }
    }


def create_test_embedding():
    """Create deterministic test embedding vector"""
    return [0.1] * 768  # 768-dimensional vector with all 0.1 values

