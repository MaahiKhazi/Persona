"""
Unit tests for ContentService
Following Gherkin format (Given/When/Then) for traceability
"""
import pytest
from unittest.mock import Mock, patch, AsyncMock
from app.services.content_service import ContentService
from app.schemas.content import ContentGenerationRequest
from test.fixtures.persona_fixtures import create_test_persona_data


class TestContentService:
    """Test suite for ContentService"""
    
    @pytest.mark.asyncio
    async def test_generate_content_success(self, db_session):
        """
        Scenario: Generate personalized content successfully
        Given: A valid content generation request with existing persona
        When: ContentService.generate_content is called
        Then: Generated content is created with text and optional image
        """
        # Given
        from app.services.persona_service import PersonaService
        from app.schemas.persona import PersonaCreate
        
        persona_data = PersonaCreate(**create_test_persona_data())
        user_id = 1
        
        with patch('app.services.persona_service.ensure_collection_exists'):
            persona = await PersonaService.create_persona(db_session, persona_data, user_id)
        
        request = ContentGenerationRequest(
            persona_id=persona.id,
            content_type="email",
            topic="Product Launch",
            channel="email",
            include_image=True
        )
        
        with patch('app.services.content_service.PersonaService.get_persona_insights') as mock_insights:
            from app.schemas.persona import PersonaInsight
            mock_insights.return_value = PersonaInsight(
                likes=["product_updates"],
                dislikes=["promotions"],
                preferred_tone="professional",
                preferred_format="detailed",
                preferred_channels=["email"],
                recommendations=["Focus on product features"]
            )
            
            with patch('app.services.content_service.generate_text_content') as mock_text:
                mock_text.return_value = "Generated email content"
                
                with patch('app.services.content_service.get_image_with_fallback') as mock_image:
                    import base64
                    test_image_bytes = b"fake_image_data"
                    mock_image.return_value = (test_image_bytes, "generated")
                    
                    # When
                    content = await ContentService.generate_content(db_session, request, user_id)
                    
                    # Then
                    assert content is not None
                    assert content.text_content == "Generated email content"
                    assert content.persona_id == persona.id
                    assert content.content_type == "email"
                    assert content.image_source == "generated"
                    mock_text.assert_called_once()
                    mock_image.assert_called_once()
    
    @pytest.mark.asyncio
    async def test_generate_content_persona_not_found(self, db_session):
        """
        Scenario: Generate content for non-existent persona
        Given: A content generation request with invalid persona ID
        When: ContentService.generate_content is called
        Then: ValueError is raised
        """
        # Given
        request = ContentGenerationRequest(
            persona_id=99999,
            content_type="email",
            include_image=False
        )
        user_id = 1
        
        # When/Then
        with pytest.raises(ValueError, match="Persona.*not found"):
            await ContentService.generate_content(db_session, request, user_id)
    
    @pytest.mark.asyncio
    async def test_get_content_history_success(self, db_session):
        """
        Scenario: Retrieve content generation history
        Given: Generated content exists in the database
        When: ContentService.get_content_history is called
        Then: List of generated content is returned
        """
        # Given
        from app.models.content import GeneratedContent
        from datetime import datetime
        
        user_id = 1
        content = GeneratedContent(
            user_id=user_id,
            persona_id=1,
            content_type="email",
            text_content="Test content",
            channel="email",
            metadata={}
        )
        db_session.add(content)
        db_session.commit()
        
        # When
        history = await ContentService.get_content_history(db_session, user_id)
        
        # Then
        assert len(history) > 0
        assert history[0].text_content == "Test content"
        assert history[0].user_id == user_id
    
    @pytest.mark.asyncio
    async def test_get_content_history_filtered_by_persona(self, db_session):
        """
        Scenario: Retrieve content history filtered by persona
        Given: Multiple content items exist for different personas
        When: ContentService.get_content_history is called with persona_id
        Then: Only content for that persona is returned
        """
        # Given
        from app.models.content import GeneratedContent
        
        user_id = 1
        persona_id = 1
        
        # Create content for persona 1
        content1 = GeneratedContent(
            user_id=user_id,
            persona_id=persona_id,
            content_type="email",
            text_content="Content for persona 1",
            metadata={}
        )
        
        # Create content for persona 2
        content2 = GeneratedContent(
            user_id=user_id,
            persona_id=2,
            content_type="email",
            text_content="Content for persona 2",
            metadata={}
        )
        
        db_session.add_all([content1, content2])
        db_session.commit()
        
        # When
        history = await ContentService.get_content_history(db_session, user_id, persona_id)
        
        # Then
        assert len(history) == 1
        assert history[0].persona_id == persona_id
        assert history[0].text_content == "Content for persona 1"

