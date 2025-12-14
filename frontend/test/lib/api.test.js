/**
 * Unit tests for API client
 * Following Gherkin format (Given/When/Then) for traceability
 */
const { expect } = require('chai');
const sinon = require('sinon');
const axios = require('axios');
const { api } = require('../../lib/api');
const {
  createTestPersona,
  createTestPersonaInsight,
  createTestGeneratedContent,
  createTestInsight
} = require('../fixtures/personaFixtures');

describe('API Client', () => {
  let sandbox;

  beforeEach(() => {
    sandbox = sinon.createSandbox();
  });

  afterEach(() => {
    sandbox.restore();
  });

  describe('getPersonas', () => {
    it('should fetch personas successfully', async () => {
      /**
       * Scenario: Fetch list of personas
       * Given: API endpoint is available
       * When: api.getPersonas() is called
       * Then: Array of personas is returned
       */
      // Given
      const testPersonas = [createTestPersona()];
      const axiosGetStub = sandbox.stub(axios, 'get').resolves({
        data: testPersonas
      });

      // When
      const result = await api.getPersonas();

      // Then
      expect(result).to.be.an('array');
      expect(result).to.have.length(1);
      expect(result[0].external_user_id).to.equal('test_user_123');
      expect(axiosGetStub).to.have.been.calledWith('/api/v1/personas');
    });

    it('should handle API errors', async () => {
      /**
       * Scenario: Handle API error when fetching personas
       * Given: API endpoint returns an error
       * When: api.getPersonas() is called
       * Then: Error is thrown
       */
      // Given
      const error = new Error('Network error');
      sandbox.stub(axios, 'get').rejects(error);

      // When/Then
      try {
        await api.getPersonas();
        expect.fail('Should have thrown an error');
      } catch (err) {
        expect(err).to.equal(error);
      }
    });
  });

  describe('createPersona', () => {
    it('should create a persona successfully', async () => {
      /**
       * Scenario: Create a new persona
       * Given: Valid persona data
       * When: api.createPersona() is called
       * Then: Created persona is returned
       */
      // Given
      const personaData = { external_user_id: 'new_user_456' };
      const createdPersona = { ...createTestPersona(), ...personaData };
      const axiosPostStub = sandbox.stub(axios, 'post').resolves({
        data: createdPersona
      });

      // When
      const result = await api.createPersona(personaData);

      // Then
      expect(result).to.be.an('object');
      expect(result.external_user_id).to.equal('new_user_456');
      expect(axiosPostStub).to.have.been.calledWith('/api/v1/personas', personaData);
    });
  });

  describe('getPersonaInsights', () => {
    it('should fetch persona insights successfully', async () => {
      /**
       * Scenario: Fetch insights for a persona
       * Given: Valid persona ID
       * When: api.getPersonaInsights() is called
       * Then: PersonaInsight object is returned
       */
      // Given
      const personaId = 1;
      const testInsight = createTestPersonaInsight();
      const axiosGetStub = sandbox.stub(axios, 'get').resolves({
        data: testInsight
      });

      // When
      const result = await api.getPersonaInsights(personaId);

      // Then
      expect(result).to.be.an('object');
      expect(result.likes).to.be.an('array');
      expect(result.dislikes).to.be.an('array');
      expect(result.recommendations).to.be.an('array');
      expect(axiosGetStub).to.have.been.calledWith(`/api/v1/personas/${personaId}/insights`);
    });
  });

  describe('generateContent', () => {
    it('should generate content successfully', async () => {
      /**
       * Scenario: Generate personalized content
       * Given: Valid content generation request
       * When: api.generateContent() is called
       * Then: Generated content is returned
       */
      // Given
      const contentRequest = {
        persona_id: 1,
        content_type: 'email',
        topic: 'Product Launch',
        channel: 'email',
        include_image: true
      };
      const generatedContent = createTestGeneratedContent();
      const axiosPostStub = sandbox.stub(axios, 'post').resolves({
        data: generatedContent
      });

      // When
      const result = await api.generateContent(contentRequest);

      // Then
      expect(result).to.be.an('object');
      expect(result.text_content).to.be.a('string');
      expect(result.content_type).to.equal('email');
      expect(axiosPostStub).to.have.been.calledWith('/api/v1/content/generate', contentRequest);
    });

    it('should handle content generation errors', async () => {
      /**
       * Scenario: Handle error during content generation
       * Given: Invalid content generation request
       * When: api.generateContent() is called
       * Then: Error is thrown
       */
      // Given
      const invalidRequest = { persona_id: 99999 };
      const error = new Error('Persona not found');
      error.response = { status: 404, data: { detail: 'Persona not found' } };
      sandbox.stub(axios, 'post').rejects(error);

      // When/Then
      try {
        await api.generateContent(invalidRequest);
        expect.fail('Should have thrown an error');
      } catch (err) {
        expect(err.response.status).to.equal(404);
      }
    });
  });

  describe('generateInsight', () => {
    it('should generate insight successfully', async () => {
      /**
       * Scenario: Generate market insight
       * Given: Valid insight generation request
       * When: api.generateInsight() is called
       * Then: Generated insight is returned
       */
      // Given
      const insightRequest = {
        insight_type: 'market',
        scope: 'aggregate'
      };
      const generatedInsight = createTestInsight();
      const axiosPostStub = sandbox.stub(axios, 'post').resolves({
        data: generatedInsight
      });

      // When
      const result = await api.generateInsight(insightRequest);

      // Then
      expect(result).to.be.an('object');
      expect(result.title).to.be.a('string');
      expect(result.recommendations).to.be.an('array');
      expect(axiosPostStub).to.have.been.calledWith('/api/v1/insights/generate', insightRequest);
    });
  });
});

