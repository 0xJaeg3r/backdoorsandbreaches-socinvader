/**
 * AI LLM Service for Backdoors & Breaches Solo Mode
 *
 * Abstracts LLM API calls for multiple providers (Claude, OpenAI).
 * Handles request building, response parsing, and error handling.
 */

const AILLMService = {
  // API Endpoints
  ENDPOINTS: {
    claude: 'https://api.anthropic.com/v1/messages',
    openai: 'https://api.openai.com/v1/chat/completions'
  },

  // Response types
  RESPONSE_TYPES: {
    OPENING: 'opening',
    CLUE: 'clue',
    INJECT: 'inject',
    DEBRIEF: 'debrief',
    RESPONSE_ACTION: 'response_action',
    ACCUSATION_FEEDBACK: 'accusation_feedback'
  },

  // Rate limiting
  lastCallTime: 0,
  minCallInterval: 1000, // 1 second between calls

  // Request state
  pendingRequest: null,

  /**
   * Check if service is configured and ready
   */
  isConfigured() {
    return AISettings && AISettings.isConfigured();
  },

  /**
   * Main entry point for generating responses
   */
  async generateResponse(type, context) {
    if (!this.isConfigured()) {
      throw new Error('LLM not configured');
    }

    // Rate limiting
    const now = Date.now();
    const timeSinceLastCall = now - this.lastCallTime;
    if (timeSinceLastCall < this.minCallInterval) {
      await this.sleep(this.minCallInterval - timeSinceLastCall);
    }
    this.lastCallTime = Date.now();

    // Build prompts
    const systemPrompt = this.buildSystemPrompt(context.scenario);
    const userPrompt = this.buildUserPrompt(type, context);

    // Call appropriate provider
    const provider = AISettings.getProvider();
    let response;

    try {
      if (provider === 'claude') {
        response = await this.callClaude(systemPrompt, userPrompt);
      } else if (provider === 'openai') {
        response = await this.callOpenAI(systemPrompt, userPrompt);
      } else {
        throw new Error(`Unknown provider: ${provider}`);
      }

      return response;
    } catch (error) {
      console.error('[AILLMService] API error:', error);
      throw error;
    }
  },

  /**
   * Build system prompt based on scenario
   */
  buildSystemPrompt(scenario) {
    return AIPrompts.system(scenario);
  },

  /**
   * Build user prompt based on type and context
   */
  buildUserPrompt(type, context) {
    switch (type) {
      case this.RESPONSE_TYPES.OPENING:
        return AIPrompts.opening(context.scenario);

      case this.RESPONSE_TYPES.CLUE:
        return AIPrompts.clue(context);

      case this.RESPONSE_TYPES.INJECT:
        return AIPrompts.inject(context);

      case this.RESPONSE_TYPES.DEBRIEF:
        return AIPrompts.debrief(context);

      case this.RESPONSE_TYPES.RESPONSE_ACTION:
        return AIPrompts.responseAction(context);

      case this.RESPONSE_TYPES.ACCUSATION_FEEDBACK:
        return AIPrompts.accusationFeedback(context);

      default:
        throw new Error(`Unknown response type: ${type}`);
    }
  },

  /**
   * Call Claude API
   */
  async callClaude(systemPrompt, userPrompt) {
    const apiKey = AISettings.getApiKey();
    const model = AISettings.getModel();

    const response = await fetch(this.ENDPOINTS.claude, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: model,
        max_tokens: 500,
        system: systemPrompt,
        messages: [
          { role: 'user', content: userPrompt }
        ]
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error?.message || `Claude API error: ${response.status}`);
    }

    const data = await response.json();

    // Extract text from Claude response
    if (data.content && data.content.length > 0) {
      return data.content[0].text;
    }

    throw new Error('Empty response from Claude');
  },

  /**
   * Call OpenAI API
   */
  async callOpenAI(systemPrompt, userPrompt) {
    const apiKey = AISettings.getApiKey();
    const model = AISettings.getModel();

    const response = await fetch(this.ENDPOINTS.openai, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model,
        max_tokens: 500,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error?.message || `OpenAI API error: ${response.status}`);
    }

    const data = await response.json();

    // Extract text from OpenAI response
    if (data.choices && data.choices.length > 0) {
      return data.choices[0].message.content;
    }

    throw new Error('Empty response from OpenAI');
  },

  /**
   * Generate opening narrative
   */
  async generateOpening(scenario) {
    return this.generateResponse(this.RESPONSE_TYPES.OPENING, { scenario });
  },

  /**
   * Generate investigation clue
   */
  async generateClue(context) {
    return this.generateResponse(this.RESPONSE_TYPES.CLUE, context);
  },

  /**
   * Generate inject narrative
   */
  async generateInjectNarrative(context) {
    return this.generateResponse(this.RESPONSE_TYPES.INJECT, context);
  },

  /**
   * Generate debrief
   */
  async generateDebrief(context) {
    return this.generateResponse(this.RESPONSE_TYPES.DEBRIEF, context);
  },

  /**
   * Generate response action outcome
   */
  async generateResponseAction(context) {
    return this.generateResponse(this.RESPONSE_TYPES.RESPONSE_ACTION, context);
  },

  /**
   * Generate accusation feedback
   */
  async generateAccusationFeedback(context) {
    return this.generateResponse(this.RESPONSE_TYPES.ACCUSATION_FEEDBACK, context);
  },

  /**
   * Estimate tokens for text (rough estimate)
   */
  estimateTokens(text) {
    // Rough estimate: ~4 characters per token for English
    return Math.ceil(text.length / 4);
  },

  /**
   * Sleep helper
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  },

  /**
   * Handle API errors with user-friendly messages
   */
  handleApiError(error) {
    const message = error.message || 'Unknown error';

    if (message.includes('401') || message.includes('invalid_api_key')) {
      return 'Invalid API key. Please check your settings.';
    }
    if (message.includes('429') || message.includes('rate_limit')) {
      return 'Rate limited. Please wait a moment and try again.';
    }
    if (message.includes('500') || message.includes('503')) {
      return 'API service temporarily unavailable. Trying again...';
    }
    if (message.includes('network') || message.includes('fetch')) {
      return 'Network error. Please check your connection.';
    }

    return `API Error: ${message}`;
  }
};

// Export for use by other modules
window.AILLMService = AILLMService;
