/**
 * AI Settings Management for Backdoors & Breaches Solo Mode
 *
 * Handles API key storage, provider selection, and settings UI.
 * All settings stored in localStorage for client-side only operation.
 */

const AISettings = {
  // Storage keys
  STORAGE_KEYS: {
    API_KEY: 'bb_ai_api_key',
    PROVIDER: 'bb_ai_provider',
    MODEL: 'bb_ai_model',
    ACKNOWLEDGED_WARNING: 'bb_ai_security_acknowledged'
  },

  // Available providers and models
  PROVIDERS: {
    claude: {
      name: 'Claude (Anthropic)',
      models: [
        { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4 (Recommended)' },
        { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet' },
        { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku (Fastest)' }
      ],
      defaultModel: 'claude-sonnet-4-20250514'
    },
    openai: {
      name: 'OpenAI',
      models: [
        { id: 'gpt-4o', name: 'GPT-4o (Recommended)' },
        { id: 'gpt-4o-mini', name: 'GPT-4o Mini (Fastest)' },
        { id: 'gpt-4-turbo', name: 'GPT-4 Turbo' }
      ],
      defaultModel: 'gpt-4o'
    }
  },

  /**
   * Get stored API key
   */
  getApiKey() {
    return localStorage.getItem(this.STORAGE_KEYS.API_KEY);
  },

  /**
   * Set API key
   */
  setApiKey(key) {
    if (key && key.trim()) {
      localStorage.setItem(this.STORAGE_KEYS.API_KEY, key.trim());
    } else {
      this.clearApiKey();
    }
  },

  /**
   * Clear API key
   */
  clearApiKey() {
    localStorage.removeItem(this.STORAGE_KEYS.API_KEY);
  },

  /**
   * Get selected provider
   */
  getProvider() {
    return localStorage.getItem(this.STORAGE_KEYS.PROVIDER) || 'claude';
  },

  /**
   * Set provider
   */
  setProvider(provider) {
    if (this.PROVIDERS[provider]) {
      localStorage.setItem(this.STORAGE_KEYS.PROVIDER, provider);
      // Reset model to default for new provider
      this.setModel(this.PROVIDERS[provider].defaultModel);
    }
  },

  /**
   * Get selected model
   */
  getModel() {
    const provider = this.getProvider();
    const storedModel = localStorage.getItem(this.STORAGE_KEYS.MODEL);

    // Validate stored model belongs to current provider
    const validModels = this.PROVIDERS[provider]?.models.map(m => m.id) || [];
    if (storedModel && validModels.includes(storedModel)) {
      return storedModel;
    }

    // Return default for provider
    return this.PROVIDERS[provider]?.defaultModel || 'claude-sonnet-4-20250514';
  },

  /**
   * Set model
   */
  setModel(model) {
    localStorage.setItem(this.STORAGE_KEYS.MODEL, model);
  },

  /**
   * Check if API is configured
   */
  isConfigured() {
    return !!this.getApiKey();
  },

  /**
   * Check if user has acknowledged security warning
   */
  hasAcknowledgedWarning() {
    return localStorage.getItem(this.STORAGE_KEYS.ACKNOWLEDGED_WARNING) === 'true';
  },

  /**
   * Set security warning acknowledged
   */
  acknowledgeWarning() {
    localStorage.setItem(this.STORAGE_KEYS.ACKNOWLEDGED_WARNING, 'true');
  },

  /**
   * Validate API key format (basic check)
   */
  validateKeyFormat(key, provider) {
    if (!key || !key.trim()) return false;

    if (provider === 'claude') {
      // Claude keys start with 'sk-ant-'
      return key.startsWith('sk-ant-') && key.length > 20;
    } else if (provider === 'openai') {
      // OpenAI keys start with 'sk-'
      return key.startsWith('sk-') && key.length > 20;
    }
    return false;
  },

  /**
   * Test API connection
   */
  async testConnection() {
    const apiKey = this.getApiKey();
    const provider = this.getProvider();
    const model = this.getModel();

    if (!apiKey) {
      return { success: false, error: 'No API key configured' };
    }

    try {
      if (provider === 'claude') {
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true'
          },
          body: JSON.stringify({
            model: model,
            max_tokens: 10,
            messages: [{ role: 'user', content: 'Hi' }]
          })
        });

        if (response.ok) {
          return { success: true, message: 'Connection successful!' };
        } else {
          const error = await response.json();
          return { success: false, error: error.error?.message || 'Connection failed' };
        }
      } else if (provider === 'openai') {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model: model,
            max_tokens: 10,
            messages: [{ role: 'user', content: 'Hi' }]
          })
        });

        if (response.ok) {
          return { success: true, message: 'Connection successful!' };
        } else {
          const error = await response.json();
          return { success: false, error: error.error?.message || 'Connection failed' };
        }
      }
    } catch (err) {
      return { success: false, error: err.message || 'Network error' };
    }

    return { success: false, error: 'Unknown provider' };
  },

  /**
   * Show settings modal
   */
  showSettingsModal() {
    // Check if we need to show security warning first
    if (!this.hasAcknowledgedWarning()) {
      this.showSecurityWarning();
      return;
    }

    this.renderSettingsModal();
  },

  /**
   * Show security warning modal
   */
  showSecurityWarning() {
    const modal = document.createElement('div');
    modal.id = 'ai-security-modal';
    modal.className = 'ai-modal-overlay';
    modal.innerHTML = `
      <div class="ai-modal-content security-warning">
        <h3>API Key Security Notice</h3>
        <div class="warning-icon">!</div>
        <p>Your API key will be stored in your browser's localStorage.</p>
        <ul>
          <li>Only use on trusted personal devices</li>
          <li>Never share your browser profile</li>
          <li>Clear key when using shared computers</li>
          <li>Your key is sent directly to Claude/OpenAI only</li>
        </ul>
        <div class="modal-buttons">
          <button onclick="AISettings.acknowledgeAndContinue()">I Understand</button>
          <button onclick="AISettings.closeModal('ai-security-modal')" class="secondary">Cancel</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  },

  /**
   * Acknowledge warning and continue to settings
   */
  acknowledgeAndContinue() {
    this.acknowledgeWarning();
    this.closeModal('ai-security-modal');
    this.renderSettingsModal();
  },

  /**
   * Render settings modal
   */
  renderSettingsModal() {
    const currentProvider = this.getProvider();
    const currentModel = this.getModel();
    const currentKey = this.getApiKey() || '';
    const isConfigured = this.isConfigured();

    const modal = document.createElement('div');
    modal.id = 'ai-settings-modal';
    modal.className = 'ai-modal-overlay';
    modal.innerHTML = `
      <div class="ai-modal-content settings-modal">
        <h3>AI Settings</h3>

        <div class="settings-group">
          <label for="ai-provider">Provider:</label>
          <select id="ai-provider" onchange="AISettings.onProviderChange(this.value)">
            ${Object.entries(this.PROVIDERS).map(([key, prov]) =>
              `<option value="${key}" ${key === currentProvider ? 'selected' : ''}>${prov.name}</option>`
            ).join('')}
          </select>
        </div>

        <div class="settings-group">
          <label for="ai-model">Model:</label>
          <select id="ai-model">
            ${this.PROVIDERS[currentProvider].models.map(m =>
              `<option value="${m.id}" ${m.id === currentModel ? 'selected' : ''}>${m.name}</option>`
            ).join('')}
          </select>
        </div>

        <div class="settings-group">
          <label for="ai-api-key">API Key:</label>
          <div class="api-key-input-group">
            <input type="password" id="ai-api-key" value="${currentKey}" placeholder="Enter your API key...">
            <button type="button" onclick="AISettings.toggleKeyVisibility()" class="toggle-visibility" title="Toggle visibility">
              <span id="visibility-icon">Show</span>
            </button>
          </div>
          <div class="api-key-hint">
            <span id="provider-hint">${currentProvider === 'claude' ? 'Get key from console.anthropic.com' : 'Get key from platform.openai.com'}</span>
          </div>
        </div>

        <div class="settings-group">
          <button onclick="AISettings.testConnectionUI()" id="test-connection-btn">Test Connection</button>
          <div id="connection-status"></div>
        </div>

        <div class="modal-buttons">
          <button onclick="AISettings.saveSettings()">Save</button>
          <button onclick="AISettings.clearSettings()" class="danger">Clear Key</button>
          <button onclick="AISettings.closeModal('ai-settings-modal')" class="secondary">Cancel</button>
        </div>

        <div class="settings-footer">
          ${isConfigured ? '<span class="configured-badge">API Configured</span>' : '<span class="not-configured-badge">Not Configured</span>'}
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  },

  /**
   * Handle provider change in modal
   */
  onProviderChange(provider) {
    const modelSelect = document.getElementById('ai-model');
    const providerHint = document.getElementById('provider-hint');

    if (modelSelect && this.PROVIDERS[provider]) {
      modelSelect.innerHTML = this.PROVIDERS[provider].models.map(m =>
        `<option value="${m.id}">${m.name}</option>`
      ).join('');
    }

    if (providerHint) {
      providerHint.textContent = provider === 'claude'
        ? 'Get key from console.anthropic.com'
        : 'Get key from platform.openai.com';
    }
  },

  /**
   * Toggle API key visibility
   */
  toggleKeyVisibility() {
    const input = document.getElementById('ai-api-key');
    const icon = document.getElementById('visibility-icon');

    if (input.type === 'password') {
      input.type = 'text';
      icon.textContent = 'Hide';
    } else {
      input.type = 'password';
      icon.textContent = 'Show';
    }
  },

  /**
   * Test connection from UI
   */
  async testConnectionUI() {
    const btn = document.getElementById('test-connection-btn');
    const status = document.getElementById('connection-status');

    // Temporarily save settings for test
    const provider = document.getElementById('ai-provider').value;
    const model = document.getElementById('ai-model').value;
    const apiKey = document.getElementById('ai-api-key').value;

    if (!apiKey) {
      status.innerHTML = '<span class="error">Please enter an API key</span>';
      return;
    }

    // Store temporarily for test
    const oldKey = this.getApiKey();
    const oldProvider = this.getProvider();
    const oldModel = this.getModel();

    this.setApiKey(apiKey);
    this.setProvider(provider);
    this.setModel(model);

    btn.disabled = true;
    btn.textContent = 'Testing...';
    status.innerHTML = '<span class="testing">Connecting...</span>';

    const result = await this.testConnection();

    btn.disabled = false;
    btn.textContent = 'Test Connection';

    if (result.success) {
      status.innerHTML = `<span class="success">${result.message}</span>`;
    } else {
      status.innerHTML = `<span class="error">${result.error}</span>`;
      // Restore old settings on failure
      if (oldKey) {
        this.setApiKey(oldKey);
      } else {
        this.clearApiKey();
      }
      localStorage.setItem(this.STORAGE_KEYS.PROVIDER, oldProvider);
      localStorage.setItem(this.STORAGE_KEYS.MODEL, oldModel);
    }
  },

  /**
   * Save settings from modal
   */
  saveSettings() {
    const provider = document.getElementById('ai-provider').value;
    const model = document.getElementById('ai-model').value;
    const apiKey = document.getElementById('ai-api-key').value;

    this.setProvider(provider);
    this.setModel(model);
    this.setApiKey(apiKey);

    this.closeModal('ai-settings-modal');
    this.updateSettingsIndicator();

    // Notify AIMaster of settings change
    if (window.AIMaster) {
      window.AIMaster.onSettingsChanged();
    }
  },

  /**
   * Clear all settings
   */
  clearSettings() {
    if (confirm('Clear API key and settings?')) {
      this.clearApiKey();
      this.closeModal('ai-settings-modal');
      this.updateSettingsIndicator();
    }
  },

  /**
   * Close modal by ID
   */
  closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.remove();
    }
  },

  /**
   * Update settings indicator in chat header
   */
  updateSettingsIndicator() {
    const btn = document.getElementById('ai-settings-btn');
    if (btn) {
      if (this.isConfigured()) {
        btn.classList.add('configured');
        btn.title = 'AI Settings (Configured)';
      } else {
        btn.classList.remove('configured');
        btn.title = 'AI Settings (Not Configured)';
      }
    }
  },

  /**
   * Initialize settings (called on load)
   */
  init() {
    console.log('[AISettings] Initialized');
    console.log('[AISettings] Configured:', this.isConfigured());
  }
};

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
  AISettings.init();
});

// Export for use by other modules
window.AISettings = AISettings;
