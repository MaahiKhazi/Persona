"""
Unit tests for PersonaService
Following Gherkin format (Given/When/Then) for traceability
"""
import pytest
from unittest.mock import Mock, patch, AsyncMock
from app.services.persona_service import PersonaService
from app.schemas.persona import PersonaCreate, InteractionCreate, PersonaInsight
from app.models.persona import Persona
from test.fixtures.persona_fixtures import (
    create_test_persona_data,
    create_test_interaction_data,
    create_test_embedding
)


class TestPersonaService:
    """Test suite for PersonaService"""
    
    @pytest.mark.asyncio
    async def test_create_persona_success(self, db_session):
        """
        Scenario: Create a new persona successfully
        Given: A valid persona creation request
        When: PersonaService.create_persona is called
        Then: A new persona is created and returned with Qdrant collection
        """
        # Given
        persona_data = PersonaCreate(**create_test_persona_data())
        user_id = 1
        
        with patch('app.services.persona_service.ensure_collection_exists') as mock_collection:
            mock_collection.return_value = None
            
            # When
            persona = await PersonaService.create_persona(db_session, persona_data, user_id)
            
            # Then
            assert persona is not None
            assert persona.external_user_id == "test_user_123"
            assert persona.user_id == user_id
            assert persona.preferences == create_test_persona_data()["preferences"]
            mock_collection.assert_called_once()
    
    @pytest.mark.asyncio
    async def test_get_persona_success(self, db_session):
        """
        Scenario: Retrieve an existing persona
        Given: A persona exists in the database
        When: PersonaService.get_persona is called with valid ID
        Then: The persona is returned
        """
        # Given
        persona_data = PersonaCreate(**create_test_persona_data())
        user_id = 1
        
        with patch('app.services.persona_service.ensure_collection_exists'):
            created_persona = await PersonaService.create_persona(db_session, persona_data, user_id)
            persona_id = created_persona.id
        
        # When
        persona = await PersonaService.get_persona(db_session, persona_id)
        
        # Then
        assert persona is not None
        assert persona.id == persona_id
        assert persona.external_user_id == "test_user_123"
    
    @pytest.mark.asyncio
    async def test_get_persona_not_found(self, db_session):
        """
        Scenario: Retrieve a non-existent persona
        Given: No persona exists with the given ID
        When: PersonaService.get_persona is called
        Then: None is returned
        """
        # Given
        non_existent_id = 99999
        
        # When
        persona = await PersonaService.get_persona(db_session, non_existent_id)
        
        # Then
        assert persona is None
    
    @pytest.mark.asyncio
    async def test_add_interaction_success(self, db_session):
        """
        Scenario: Add an interaction to a persona
        Given: A persona exists and valid interaction data
        When: PersonaService.add_interaction is called
        Then: Interaction is saved and embedding is stored in Qdrant
        """
        # Given
        persona_data = PersonaCreate(**create_test_persona_data())
        user_id = 1
        
        with patch('app.services.persona_service.ensure_collection_exists'):
            persona = await PersonaService.create_persona(db_session, persona_data, user_id)
        
        interaction_data = InteractionCreate(**create_test_interaction_data(persona.id))
        test_embedding = create_test_embedding()
        
        with patch('app.services.persona_service.generate_embeddings') as mock_embed:
            mock_embed.return_value = [test_embedding]
            
            with patch('app.services.persona_service.get_qdrant_client') as mock_qdrant:
                mock_client = Mock()
                mock_qdrant.return_value = mock_client
                mock_client.upsert = Mock()
                
                # When
                interaction = await PersonaService.add_interaction(db_session, interaction_data)
                
                # Then
                assert interaction is not None
                assert interaction.persona_id == persona.id
                assert interaction.interaction_type == "click"
                assert interaction.sentiment == "positive"
                mock_embed.assert_called_once()
                mock_client.upsert.assert_called_once()
    
    @pytest.mark.asyncio
    async def test_get_persona_insights_with_data(self, db_session):
        """
        Scenario: Get insights for a persona with interaction data
        Given: A persona with interactions in Qdrant
        When: PersonaService.get_persona_insights is called
        Then: PersonaInsight is returned with recommendations
        """
        # Given
        persona_data = PersonaCreate(**create_test_persona_data())
        user_id = 1
        
        with patch('app.services.persona_service.ensure_collection_exists'):
            persona = await PersonaService.create_persona(db_session, persona_data, user_id)
        
        with patch('app.services.persona_service.get_qdrant_client') as mock_qdrant:
            mock_client = Mock()
            mock_qdrant.return_value = mock_client
            
            # Mock Qdrant scroll results
            mock_point = Mock()
            mock_point.payload = {
                "sentiment": "positive",
                "content_topic": "product_updates",
                "channel": "email"
            }
            mock_client.scroll.return_value = ([mock_point], None)
            
            with patch('app.services.persona_service.generate_text_content') as mock_gemini:
                mock_gemini.return_value = "Test insights"
                
                # When
                insights = await PersonaService.get_persona_insights(db_session, persona.id)
                
                # Then
                assert isinstance(insights, PersonaInsight)
                assert insights.likes is not None
                assert insights.dislikes is not None
                assert isinstance(insights.recommendations, list)
    
    @pytest.mark.asyncio
    async def test_get_persona_insights_no_data(self, db_session):
        """
        Scenario: Get insights for a persona with no interaction data
        Given: A persona exists but has no interactions
        When: PersonaService.get_persona_insights is called
        Then: Default PersonaInsight is returned with empty data
        """
        # Given
        persona_data = PersonaCreate(**create_test_persona_data())
        user_id = 1
        
        with patch('app.services.persona_service.ensure_collection_exists'):
            persona = await PersonaService.create_persona(db_session, persona_data, user_id)
        
        with patch('app.services.persona_service.get_qdrant_client') as mock_qdrant:
            mock_client = Mock()
            mock_qdrant.return_value = mock_client
            mock_client.scroll.side_effect = Exception("Collection not found")
            
            # When
            insights = await PersonaService.get_persona_insights(db_session, persona.id)
            
            # Then
            assert isinstance(insights, PersonaInsight)
            assert insights.likes == []
            assert insights.dislikes == []
            assert "Start collecting interaction data" in insights.recommendations

