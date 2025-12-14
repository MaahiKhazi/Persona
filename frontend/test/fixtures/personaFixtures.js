/**
 * Deterministic mock data fixtures for persona tests
 */

/**
 * Creates a test persona object
 * @returns {Object} Test persona data
 */
function createTestPersona() {
  return {
    id: 1,
    external_user_id: 'test_user_123',
    preferences: {
      likes: ['product_updates', 'tutorials', 'case_studies'],
      dislikes: ['promotional_emails', 'newsletters'],
      tone: 'professional',
      format: 'detailed'
    },
    created_at: '2024-01-15T10:30:00Z',
    updated_at: null
  };
}

/**
 * Creates test persona insight data
 * @returns {Object} Test persona insight data
 */
function createTestPersonaInsight() {
  return {
    likes: ['product_updates', 'tutorials'],
    dislikes: ['promotional_emails'],
    preferred_tone: 'professional',
    preferred_format: 'detailed',
    preferred_channels: ['email', 'social'],
    optimal_timing: 'morning',
    recommendations: [
      'Focus on product features',
      'Avoid promotional content',
      'Use professional tone'
    ]
  };
}

/**
 * Creates test generated content data
 * @returns {Object} Test generated content data
 */
function createTestGeneratedContent() {
  return {
    id: 1,
    persona_id: 1,
    content_type: 'email',
    text_content: 'This is a test email content generated for the persona.',
    image_url: 'data:image/png;base64,test_image_data',
    image_source: 'generated',
    channel: 'email',
    metadata: {
      topic: 'Product Launch',
      brand_guidelines: {}
    },
    created_at: '2024-01-15T10:30:00Z'
  };
}

/**
 * Creates test insight data
 * @returns {Object} Test insight data
 */
function createTestInsight() {
  return {
    id: 1,
    insight_type: 'market',
    title: 'Market Trends Analysis',
    description: 'Current market trends show increased interest in AI-powered solutions.',
    recommendations: [
      'Focus on AI features in marketing',
      'Highlight automation capabilities',
      'Emphasize personalization benefits'
    ],
    metadata: {
      scope: 'aggregate'
    },
    created_at: '2024-01-15T10:30:00Z'
  };
}

module.exports = {
  createTestPersona,
  createTestPersonaInsight,
  createTestGeneratedContent,
  createTestInsight
};

