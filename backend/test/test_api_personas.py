"""
Integration tests for Persona API endpoints
Following Gherkin format (Given/When/Then) for traceability
"""
import pytest
from unittest.mock import patch
from test.fixtures.persona_fixtures import create_test_persona_data, create_test_interaction_data


class TestPersonaAPI:
    """Test suite for Persona API endpoints"""
    
    def test_create_persona_endpoint(self, client):
        """
        Scenario: Create persona via API
        Given: A valid persona creation request
        When: POST /api/v1/personas is called
        Then: Persona is created and returned with 200 status
        """
        # Given
        persona_data = create_test_persona_data()
        
        with patch('app.api.v1.personas.PersonaService.create_persona') as mock_create:
            from app.models.persona import Persona
            mock_persona = Persona(
                id=1,
                user_id=1,
                external_user_id=persona_data["external_user_id"],
                preferences=persona_data["preferences"]
            )
            mock_create.return_value = mock_persona
            
            # When
            response = client.post("/api/v1/personas", json=persona_data)
            
            # Then
            assert response.status_code == 200
            assert response.json()["external_user_id"] == persona_data["external_user_id"]
            mock_create.assert_called_once()
    
    def test_get_persona_endpoint_success(self, client):
        """
        Scenario: Retrieve persona via API
        Given: A persona exists with valid ID
        When: GET /api/v1/personas/{id} is called
        Then: Persona is returned with 200 status
        """
        # Given
        persona_id = 1
        
        with patch('app.api.v1.personas.PersonaService.get_persona') as mock_get:
            from app.models.persona import Persona
            mock_persona = Persona(
                id=persona_id,
                user_id=1,
                external_user_id="test_user_123",
                preferences={}
            )
            mock_get.return_value = mock_persona
            
            # When
            response = client.get(f"/api/v1/personas/{persona_id}")
            
            # Then
            assert response.status_code == 200
            assert response.json()["id"] == persona_id
            mock_get.assert_called_once_with(None, persona_id)
    
    def test_get_persona_endpoint_not_found(self, client):
        """
        Scenario: Retrieve non-existent persona via API
        Given: No persona exists with the given ID
        When: GET /api/v1/personas/{id} is called
        Then: 404 status is returned
        """
        # Given
        persona_id = 99999
        
        with patch('app.api.v1.personas.PersonaService.get_persona') as mock_get:
            mock_get.return_value = None
            
            # When
            response = client.get(f"/api/v1/personas/{persona_id}")
            
            # Then
            assert response.status_code == 404
            assert "not found" in response.json()["detail"].lower()
    
    def test_add_interaction_endpoint(self, client):
        """
        Scenario: Add interaction to persona via API
        Given: A valid interaction creation request
        When: POST /api/v1/personas/{id}/interactions is called
        Then: Interaction is created and returned with 200 status
        """
        # Given
        persona_id = 1
        interaction_data = create_test_interaction_data(persona_id)
        
        with patch('app.api.v1.personas.PersonaService.add_interaction') as mock_add:
            from app.models.persona import Interaction
            from datetime import datetime
            mock_interaction = Interaction(
                id=1,
                persona_id=persona_id,
                **{k: v for k, v in interaction_data.items() if k != "persona_id"}
            )
            mock_add.return_value = mock_interaction
            
            # When
            response = client.post(
                f"/api/v1/personas/{persona_id}/interactions",
                json={k: v for k, v in interaction_data.items() if k != "persona_id"}
            )
            
            # Then
            assert response.status_code == 200
            assert response.json()["persona_id"] == persona_id
            mock_add.assert_called_once()
    
    def test_get_persona_insights_endpoint(self, client):
        """
        Scenario: Get persona insights via API
        Given: A persona exists with valid ID
        When: GET /api/v1/personas/{id}/insights is called
        Then: PersonaInsight is returned with 200 status
        """
        # Given
        persona_id = 1
        
        with patch('app.api.v1.personas.PersonaService.get_persona_insights') as mock_insights:
            from app.schemas.persona import PersonaInsight
            mock_insights.return_value = PersonaInsight(
                likes=["product_updates"],
                dislikes=["promotions"],
                preferred_tone="professional",
                preferred_format="detailed",
                preferred_channels=["email"],
                recommendations=["Focus on product features"]
            )
            
            # When
            response = client.get(f"/api/v1/personas/{persona_id}/insights")
            
            # Then
            assert response.status_code == 200
            assert "likes" in response.json()
            assert "dislikes" in response.json()
            assert "recommendations" in response.json()
            mock_insights.assert_called_once()

