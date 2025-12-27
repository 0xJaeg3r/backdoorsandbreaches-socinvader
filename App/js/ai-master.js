/**
 * AI Incident Master for Backdoors & Breaches Solo Mode
 *
 * This module adds an AI-powered Incident Master that:
 * - Hides the scenario from the player
 * - Generates clues based on dice rolls and procedure selection
 * - Provides narrative for IR training
 *
 * Phase 2: LLM Integration with Claude and OpenAI support
 */

const AIMaster = {
  config: {
    maxTurns: 10,
    soloMode: false,
    debug: false,
    useLLM: true // Set to false to force hardcoded clues
  },

  state: {
    scenario: {
      initial: null,
      pivot: null,
      c2: null,
      persist: null
    },
    turn: 0,
    maxTurns: 10,
    clueHistory: [],
    selectedProcedure: null,
    gameStarted: false,
    gameOver: false
  },

  metadata: null, // Loaded from card-metadata.json

  /**
   * Initialize the AI Master
   */
  async init() {
    console.log('[AIMaster] Initializing...');

    // Load metadata for current deck
    await this.loadMetadataForDeck();

    // Add solo mode toggle to UI
    this.addSoloModeToggle();

    // Add click handlers for procedure selection
    this.setupProcedureSelection();
  },

  /**
   * Load AI metadata for the current deck
   * Tries deck-specific metadata first, then falls back to default
   */
  async loadMetadataForDeck() {
    const selectedDeck = localStorage.getItem('deckKey') || 'CoreV21';

    // Map deck keys to folder names
    const deckFolderMap = {
      'CoreV1': 'CoreV1',
      'CoreV21': 'CoreV2.1',
      'CoreV3': 'CoreV3',
      'ICSOT': 'ICS-OT'
    };

    const deckFolder = deckFolderMap[selectedDeck] || 'CoreV2.1';

    // Try deck-specific metadata first
    try {
      const response = await fetch(`decks/${deckFolder}/card-metadata.json`);
      if (response.ok) {
        this.metadata = await response.json();
        console.log(`[AIMaster] Loaded deck-specific metadata for ${deckFolder}`);
        return;
      }
    } catch (err) {
      console.log(`[AIMaster] No deck-specific metadata for ${deckFolder}, trying default`);
    }

    // Fall back to default metadata
    try {
      const response = await fetch('js/card-metadata.json');
      this.metadata = await response.json();
      console.log('[AIMaster] Loaded default metadata');
    } catch (err) {
      console.error('[AIMaster] Failed to load metadata:', err);
      this.metadata = { scenarios: {}, procedures: {} };
    }
  },

  /**
   * Reload metadata when deck changes
   */
  async onDeckChanged() {
    console.log('[AIMaster] Deck changed, reloading metadata...');
    await this.loadMetadataForDeck();
  },

  /**
   * Add solo mode toggle button to the header
   */
  addSoloModeToggle() {
    const header = document.getElementById('viewrec');
    if (!header) return;

    const toggleBtn = document.createElement('button');
    toggleBtn.id = 'solo-mode-toggle';
    toggleBtn.className = 'solo-toggle-btn';
    toggleBtn.innerHTML = 'Solo Mode: OFF';
    toggleBtn.onclick = () => this.toggleSoloMode();

    header.appendChild(toggleBtn);
  },

  /**
   * Toggle solo mode on/off
   */
  toggleSoloMode() {
    this.config.soloMode = !this.config.soloMode;
    const btn = document.getElementById('solo-mode-toggle');

    if (this.config.soloMode) {
      btn.innerHTML = 'Solo Mode: ON';
      btn.classList.add('active');
      this.enableSoloMode();
    } else {
      btn.innerHTML = 'Solo Mode: OFF';
      btn.classList.remove('active');
      this.disableSoloMode();
    }
  },

  /**
   * Enable solo mode - hide DM solution, show AI panel
   */
  enableSoloMode() {
    console.log('[AIMaster] Enabling solo mode');

    // Add solo-mode class to body for CSS targeting
    document.body.classList.add('solo-mode');

    // Hide DM solution panel
    const dmSolution = document.getElementById('dm_solution');
    if (dmSolution) {
      dmSolution.style.display = 'none';
    }

    // Hide DM scenario tools
    const dmScenario = document.getElementById('dm_scenario');
    if (dmScenario) {
      dmScenario.style.display = 'none';
    }

    // Render AI chat panel
    this.renderChatPanel();

    // Capture current scenario
    this.captureScenario();

    // Start the game
    this.startGame();
  },

  /**
   * Disable solo mode - restore normal DM view
   */
  disableSoloMode() {
    console.log('[AIMaster] Disabling solo mode');

    // Remove solo-mode class from body
    document.body.classList.remove('solo-mode');

    // Show DM solution panel
    const dmSolution = document.getElementById('dm_solution');
    if (dmSolution) {
      dmSolution.style.display = '';
    }

    // Remove AI chat panel
    const chatPanel = document.getElementById('ai-chat');
    if (chatPanel) {
      chatPanel.remove();
    }

    // Reset body margin
    document.body.style.marginRight = '';

    // Reset state
    this.resetState();
  },

  /**
   * Capture the current scenario from the game state
   */
  captureScenario() {
    // Get scenario from the existing game arrays
    // These are populated by card-script.js rando() function
    if (window.init && window.init.length > 0) {
      this.state.scenario.initial = this.parseCardHtml(window.init[0], 'initial');
    }
    if (window.pivot && window.pivot.length > 0) {
      this.state.scenario.pivot = this.parseCardHtml(window.pivot[0], 'pivot');
    }
    if (window.c2 && window.c2.length > 0) {
      this.state.scenario.c2 = this.parseCardHtml(window.c2[0], 'c2');
    }
    if (window.persist && window.persist.length > 0) {
      this.state.scenario.persist = this.parseCardHtml(window.persist[0], 'persist');
    }

    // Always log scenario for debugging
    console.log('[AIMaster] Captured scenario:', this.state.scenario);
    console.log('[AIMaster] Raw arrays - init:', window.init?.length, 'pivot:', window.pivot?.length, 'c2:', window.c2?.length, 'persist:', window.persist?.length);
  },

  /**
   * Parse card HTML to extract card info
   */
  parseCardHtml(html, type) {
    // Extract card name and ID from HTML
    // Cards are formatted as: <a href="..." data-lightbox="initial001"><img src="..." ...></a>
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;

    const img = tempDiv.querySelector('img');
    const link = tempDiv.querySelector('a');

    if (!img) return { name: 'Unknown', id: '000', type: type };

    const src = img.getAttribute('src') || '';

    // Extract ID from data-lightbox attribute
    // Format varies: "initial001", "pivot012", "c2029" (note: c2 has number in type name)
    const lightbox = link?.getAttribute('data-lightbox') || '';

    // Remove the type prefix to get just the ID
    // Handle special case of "c2" which contains a digit
    let id = '000';
    if (type === 'c2') {
      // For c2, remove "c2" prefix then get the number
      const idMatch = lightbox.replace(/^c2/, '').match(/^(\d+)/);
      id = idMatch ? idMatch[1].padStart(3, '0') : '000';
    } else {
      // For other types, just get trailing digits
      const idMatch = lightbox.match(/(\d+)$/);
      id = idMatch ? idMatch[1].padStart(3, '0') : '000';
    }

    // Look up card name from metadata
    let name = 'Unknown Card';
    if (this.metadata?.scenarios?.[type]?.[id]) {
      name = this.metadata.scenarios[type][id].name;
    }

    console.log(`[AIMaster] Parsed ${type} card: ID=${id}, Name=${name}, Lightbox=${lightbox}`);

    return {
      name: name,
      id: id,
      type: type,
      image: src
    };
  },

  /**
   * Start a new game
   */
  async startGame() {
    this.state.gameStarted = true;
    this.state.gameOver = false;
    this.state.turn = 0;
    this.state.maxTurns = window.turn || 10;
    this.state.clueHistory = [];

    // Generate opening narrative (try LLM first, fall back to hardcoded)
    let opening;
    if (this.shouldUseLLM()) {
      this.showLoading('Generating scenario...');
      try {
        opening = await AILLMService.generateOpening(this.state.scenario);
      } catch (error) {
        console.error('[AIMaster] LLM opening failed, using fallback:', error);
        this.addMessage('(Using offline mode)', 'system');
        opening = this.generateHardcodedOpening();
      }
      this.hideLoading();
    } else {
      opening = this.generateHardcodedOpening();
    }

    this.addMessage(opening, 'narrator');
    this.addMessage('Select a procedure card and roll the dice to investigate.', 'system');

    this.updateTurnDisplay();
  },

  /**
   * Check if we should use LLM for generation
   */
  shouldUseLLM() {
    return this.config.useLLM &&
           window.AISettings?.isConfigured() &&
           window.AILLMService?.isConfigured();
  },

  /**
   * Show loading message in chat
   */
  showLoading(text) {
    const container = document.getElementById('chat-messages');
    if (!container) return;

    // Remove any existing loading message
    this.hideLoading();

    const msg = document.createElement('div');
    msg.className = 'message loading';
    msg.id = 'loading-message';
    msg.textContent = text || 'Generating...';
    container.appendChild(msg);
    container.scrollTop = container.scrollHeight;
  },

  /**
   * Hide loading message
   */
  hideLoading() {
    const loading = document.getElementById('loading-message');
    if (loading) {
      loading.remove();
    }
  },

  /**
   * Handle settings changed event
   */
  onSettingsChanged() {
    console.log('[AIMaster] Settings changed, LLM configured:', window.AISettings?.isConfigured());
    // Update the settings button indicator
    if (window.AISettings) {
      AISettings.updateSettingsIndicator();
    }
  },

  /**
   * Reset game state
   */
  resetState() {
    this.state = {
      scenario: { initial: null, pivot: null, c2: null, persist: null },
      turn: 0,
      maxTurns: 10,
      clueHistory: [],
      selectedProcedure: null,
      gameStarted: false,
      gameOver: false
    };
  },

  /**
   * Setup click handlers for procedure card selection
   */
  setupProcedureSelection() {
    // Prevent adding duplicate event listeners
    if (this._procedureSelectionSetup) return;
    this._procedureSelectionSetup = true;

    // Use event delegation on the procedure containers (capture phase to run before lightbox)
    document.addEventListener('click', (e) => {
      if (!this.config.soloMode || !this.state.gameStarted) return;

      // Check if clicked element is within a procedure card
      const procCard = e.target.closest('#output .proc, #remainder .proc');
      if (procCard) {
        // Select the procedure - don't prevent default so lightbox still works
        this.selectProcedure(procCard);
      }
    }, true);
  },

  /**
   * Select a procedure card
   */
  selectProcedure(cardElement) {
    // Extract procedure info from the card
    // Structure: <div class="proc" id="033"><a ...><img src="..."></a></div>
    const cardId = cardElement.getAttribute('id');

    // Check if same procedure is already selected - do nothing
    if (this.state.selectedProcedure?.cardId === cardId) {
      return;
    }

    // Remove previous selection
    document.querySelectorAll('.proc.selected').forEach(el => {
      el.classList.remove('selected');
    });

    // Add selection to clicked card
    cardElement.classList.add('selected');

    const img = cardElement.querySelector('img');
    const src = img?.getAttribute('src') || '';

    // Get procedure name from metadata using card ID
    let name = 'Unknown Procedure';
    let procId = null;

    if (cardId && this.metadata?.procedures?.[cardId]) {
      const procMeta = this.metadata.procedures[cardId];
      name = procMeta.name;
      procId = procMeta.id;
    } else {
      // Fallback: try to extract name from image filename
      const filenameMatch = src.match(/PRO-(\d+)/i);
      if (filenameMatch) {
        name = `Procedure ${filenameMatch[1]}`;
      }
    }

    this.state.selectedProcedure = {
      name: name,
      id: procId,
      cardId: cardId,
      element: cardElement
    };

    console.log('[AIMaster] Selected procedure:', this.state.selectedProcedure);

    // Remove any existing selection message and add new one
    const existingSelection = document.querySelector('.message.procedure-selection');
    if (existingSelection) {
      existingSelection.remove();
    }

    // Add selection message with special class for easy replacement
    const container = document.getElementById('chat-messages');
    if (container) {
      const msg = document.createElement('div');
      msg.className = 'message system procedure-selection';
      msg.innerHTML = `Selected: ${name}`;
      container.appendChild(msg);
      container.scrollTop = container.scrollHeight;
    }
  },

  /**
   * Find procedure ID from name
   */
  findProcedureId(name) {
    if (!this.metadata?.procedures) return null;

    for (const [id, proc] of Object.entries(this.metadata.procedures)) {
      if (proc.name.toLowerCase().includes(name.toLowerCase()) ||
          name.toLowerCase().includes(proc.name.toLowerCase())) {
        return proc.id;
      }
    }
    return null;
  },

  /**
   * Hook into the dice roll - call this after a dice roll
   */
  async onDiceRoll(roll, modifier, total) {
    if (!this.config.soloMode || !this.state.gameStarted || this.state.gameOver) return;

    this.state.turn++;

    const result = this.interpretRoll(roll, total);

    // Show dice result
    this.addMessage(`Rolled ${roll}${modifier > 0 ? ` + ${modifier}` : ''} = ${total} - ${result.label}`, 'dice');

    // Generate clue based on roll and selected procedure
    const clue = await this.generateClue(result);

    // Record history
    this.state.clueHistory.push({
      turn: this.state.turn,
      procedure: this.state.selectedProcedure?.name || 'Unknown',
      roll: roll,
      total: total,
      result: result.type,
      clue: clue
    });

    this.addMessage(clue, 'narrator');
    this.updateTurnDisplay();

    // Check for inject trigger
    if (result.type === 'critical_fail' || result.type === 'critical_success') {
      this.triggerInject(result.type);
    }

    // Check game over
    if (this.state.turn >= this.state.maxTurns) {
      this.endGame(false);
    }
  },

  /**
   * Interpret dice roll result
   */
  interpretRoll(roll, total) {
    if (roll === 1) {
      return { type: 'critical_fail', label: 'CRITICAL FAILURE' };
    }
    if (roll === 20) {
      return { type: 'critical_success', label: 'CRITICAL SUCCESS' };
    }
    if (total <= 10) {
      return { type: 'failure', label: 'FAILURE' };
    }
    if (total <= 14) {
      return { type: 'partial', label: 'PARTIAL SUCCESS' };
    }
    return { type: 'success', label: 'SUCCESS' };
  },

  /**
   * Generate a clue based on roll result and procedure
   */
  async generateClue(result) {
    const procedure = this.state.selectedProcedure;
    const scenario = this.state.scenario;

    // Determine which scenario cards this procedure can detect
    let detectableCards = [];
    let procCategory = 'general';

    // Look up procedure by cardId (e.g., "034"), not semantic id
    if (procedure?.cardId && this.metadata?.procedures?.[procedure.cardId]) {
      const procMeta = this.metadata.procedures[procedure.cardId];
      detectableCards = procMeta.detects || [];
      procCategory = procMeta.category || 'general';
      console.log('[AIMaster] Procedure can detect:', detectableCards, 'Category:', procCategory);
    } else {
      console.log('[AIMaster] No metadata found for procedure:', procedure);
    }

    // Try LLM generation first
    if (this.shouldUseLLM()) {
      this.showLoading('Analyzing evidence...');
      try {
        const context = {
          scenario: scenario,
          procedure: {
            name: procedure?.name || 'Unknown Procedure',
            category: procCategory,
            cardId: procedure?.cardId
          },
          roll: result.roll || 0,
          result: result.type,
          turn: this.state.turn,
          maxTurns: this.state.maxTurns,
          history: this.state.clueHistory,
          canDetect: detectableCards.length > 0,
          detectableTypes: detectableCards
        };

        // Use response action prompt for non-detection procedures
        let clue;
        if (detectableCards.length === 0) {
          clue = await AILLMService.generateResponseAction(context);
        } else {
          clue = await AILLMService.generateClue(context);
        }

        this.hideLoading();
        return clue;
      } catch (error) {
        console.error('[AIMaster] LLM clue generation failed:', error);
        this.hideLoading();
        this.addMessage('(Falling back to offline mode)', 'system');
        // Fall through to hardcoded
      }
    }

    // Fallback to hardcoded clue generation
    return this.generateHardcodedClue(result, procedure, detectableCards, procCategory);
  },

  /**
   * Generate hardcoded clue (fallback)
   */
  generateHardcodedClue(result, procedure, detectableCards, procCategory) {
    const scenario = this.state.scenario;

    // Handle procedures that don't detect anything (response actions like Isolation, Crisis Management)
    if (detectableCards.length === 0) {
      return this.getResponseActionClue(procedure, result, procCategory);
    }

    // Pick a random detectable card type to give clues about
    let targetType = detectableCards[Math.floor(Math.random() * detectableCards.length)];

    let targetCard = null;
    if (targetType && scenario[targetType]) {
      targetCard = scenario[targetType];
    }

    // Get clue hints from metadata
    let clueHints = null;
    if (targetCard?.id && this.metadata?.scenarios?.[targetType]?.[targetCard.id]) {
      clueHints = this.metadata.scenarios[targetType][targetCard.id].clueHints;
    }

    // Generate clue based on result quality
    switch (result.type) {
      case 'critical_fail':
        return this.getCriticalFailClue(procedure);
      case 'failure':
        return this.getFailureClue(procedure);
      case 'partial':
        return this.getPartialClue(procedure, clueHints, targetType);
      case 'success':
        return this.getSuccessClue(procedure, clueHints, targetType);
      case 'critical_success':
        return this.getCriticalSuccessClue(procedure, clueHints, targetCard);
      default:
        return 'Investigation continues...';
    }
  },

  /**
   * Generate clue for response actions (Isolation, Crisis Management, etc.)
   */
  getResponseActionClue(procedure, result, category) {
    const name = procedure?.name || 'Response action';

    if (result.type === 'critical_fail') {
      const fails = [
        `${name} backfires spectacularly. A miscommunication causes the wrong systems to be affected.`,
        `The response action fails. Key stakeholders weren't notified and are now demanding answers.`,
        `Execution error: ${name} was attempted but created more problems than it solved.`
      ];
      return fails[Math.floor(Math.random() * fails.length)];
    }

    if (result.type === 'failure') {
      const fails = [
        `${name} had no significant impact. The attack continues unimpeded.`,
        `Response incomplete. ${name} couldn't be fully executed due to missing prerequisites.`,
        `The action was blocked by organizational red tape. Approval still pending.`
      ];
      return fails[Math.floor(Math.random() * fails.length)];
    }

    if (result.type === 'partial') {
      const partials = [
        `${name} partially successful. You've bought some time, but the threat isn't contained.`,
        `The response slowed the attacker but didn't stop them. They're adapting.`,
        `Partial containment achieved. Some systems are protected, but gaps remain.`
      ];
      return partials[Math.floor(Math.random() * partials.length)];
    }

    if (result.type === 'success' || result.type === 'critical_success') {
      const successes = [
        `${name} executed successfully! You've limited the attacker's options significantly.`,
        `Strong response. The attacker's lateral movement has been restricted.`,
        `Excellent execution of ${name}. Stakeholders are informed and resources are being mobilized.`,
        `The containment action worked. While you haven't identified the attack yet, you've limited the blast radius.`
      ];
      return successes[Math.floor(Math.random() * successes.length)];
    }

    return `${name} completed. Continue your investigation.`;
  },

  getCriticalFailClue(procedure) {
    const critFails = [
      "Your analysis tool crashes mid-scan. When you restart, you realize you were looking at cached data from last week's baseline.",
      "A misconfigured query floods the SIEM with false positives. You spend precious time filtering out noise.",
      "The evidence you were examining gets accidentally overwritten. Chain of custody is compromised.",
      "Your investigation alerts the attacker. You notice some log entries being deleted in real-time.",
      "You follow a promising lead that turns out to be a red herring - legitimate admin activity."
    ];
    return critFails[Math.floor(Math.random() * critFails.length)];
  },

  getFailureClue(procedure) {
    const failures = [
      `${procedure?.name || 'Investigation'} yields nothing actionable. The data is either too noisy or the attacker covered their tracks well.`,
      "The logs for this timeframe are suspiciously sparse. Either nothing happened, or evidence was destroyed.",
      "Your search parameters are too broad. You'll need a more targeted approach.",
      "The relevant systems weren't being monitored during the incident window.",
      "You find normal business activity but nothing that stands out as malicious."
    ];
    return failures[Math.floor(Math.random() * failures.length)];
  },

  getPartialClue(procedure, clueHints, targetType) {
    if (clueHints?.partial) {
      return clueHints.partial[Math.floor(Math.random() * clueHints.partial.length)];
    }

    const partials = [
      "Something looks off, but you can't quite put your finger on it. There's an anomaly in the data that warrants further investigation.",
      "You find indirect evidence of suspicious activity. The timing correlates with the incident but the connection isn't conclusive.",
      "Partial results - some data points toward compromise, but you need more evidence to confirm.",
      "The pattern is there but faint. Someone was here, but the full picture remains unclear."
    ];
    return partials[Math.floor(Math.random() * partials.length)];
  },

  getSuccessClue(procedure, clueHints, targetType) {
    if (clueHints?.strong) {
      return clueHints.strong[Math.floor(Math.random() * clueHints.strong.length)];
    }

    const typeHints = {
      initial: "You've found solid evidence of how the attacker initially gained access. The entry point is becoming clearer.",
      pivot: "Clear indicators of lateral movement. The attacker didn't stay in one place - they expanded their foothold.",
      c2: "You've identified suspicious outbound communications. The attacker is definitely phoning home somehow.",
      persist: "Evidence of persistence mechanisms. The attacker planned to stay - they set up ways to maintain access."
    };

    return typeHints[targetType] || "Solid evidence uncovered. You're making real progress on understanding this attack.";
  },

  getCriticalSuccessClue(procedure, clueHints, targetCard) {
    if (clueHints?.strong) {
      // Give the best clue plus extra detail
      const strongClue = clueHints.strong[Math.floor(Math.random() * clueHints.strong.length)];
      return `${strongClue} This is exactly the evidence you needed - it paints a clear picture of this attack vector.`;
    }

    return "Excellent work! You've uncovered critical evidence that significantly narrows down the attack methodology. The pieces are coming together.";
  },

  /**
   * Generate hardcoded opening narrative (fallback)
   */
  generateHardcodedOpening() {
    const openings = [
      "ALERT: Your SOC team escalates at 3:47 AM. Multiple endpoints are exhibiting unusual behavior. The overnight analyst's notes mention 'anomalous network traffic' and 'potential lateral movement.' The CISO wants a situation report by 8 AM. Clock is ticking.",

      "INCIDENT DECLARED: A vigilant user reported a suspicious email, but it was already too late. Other indicators suggest the compromise may be deeper than a single phishing click. You have 10 investigation cycles before executive leadership demands answers.",

      "CRITICAL: Automated threat detection flagged high-priority alerts across multiple systems. Initial triage suggests coordinated activity. The attack is ongoing - every decision matters. Begin your investigation.",

      "RED TEAM DETECTED... Wait, we don't have a red team exercise scheduled. Someone is in the network, and they're not supposed to be. Isolate the noise from the signal. Find the attack chain.",

      "The help desk received reports of 'weird computer behavior' from several users. What initially seemed like IT issues has escalated. Your EDR is lighting up. This is no ordinary Monday."
    ];

    return openings[Math.floor(Math.random() * openings.length)];
  },

  /**
   * Show accusation modal
   */
  showAccusation() {
    if (this.state.gameOver) return;

    const modal = document.createElement('div');
    modal.id = 'accusation-modal';
    modal.innerHTML = `
      <div class="modal-content">
        <h3>Identify the Attack Chain</h3>
        <p>Based on your investigation, identify the techniques used:</p>

        <label>Initial Compromise:</label>
        <select id="guess-initial">
          <option value="">-- Select --</option>
          ${this.buildCardOptions('initial')}
        </select>

        <label>Pivot & Escalate:</label>
        <select id="guess-pivot">
          <option value="">-- Select --</option>
          ${this.buildCardOptions('pivot')}
        </select>

        <label>C2 & Exfil:</label>
        <select id="guess-c2">
          <option value="">-- Select --</option>
          ${this.buildCardOptions('c2')}
        </select>

        <label>Persistence:</label>
        <select id="guess-persist">
          <option value="">-- Select --</option>
          ${this.buildCardOptions('persist')}
        </select>

        <div class="modal-buttons">
          <button onclick="AIMaster.submitAccusation()">Submit Accusation</button>
          <button onclick="document.getElementById('accusation-modal').remove()">Cancel</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  },

  /**
   * Build dropdown options for card type
   */
  buildCardOptions(type) {
    const scenarios = this.metadata?.scenarios?.[type];
    if (!scenarios) return '<option value="">No cards available</option>';

    return Object.entries(scenarios)
      .map(([id, card]) => `<option value="${id}">${card.name}</option>`)
      .join('');
  },

  /**
   * Submit accusation and check results
   */
  async submitAccusation() {
    const guesses = {
      initial: document.getElementById('guess-initial').value,
      pivot: document.getElementById('guess-pivot').value,
      c2: document.getElementById('guess-c2').value,
      persist: document.getElementById('guess-persist').value
    };

    const results = {
      initial: guesses.initial === this.state.scenario.initial?.id,
      pivot: guesses.pivot === this.state.scenario.pivot?.id,
      c2: guesses.c2 === this.state.scenario.c2?.id,
      persist: guesses.persist === this.state.scenario.persist?.id
    };

    const correct = Object.values(results).filter(Boolean).length;

    document.getElementById('accusation-modal').remove();

    const resultMsg =
      `${results.initial ? '✓' : '✗'} Initial Compromise | ` +
      `${results.pivot ? '✓' : '✗'} Pivot & Escalate | ` +
      `${results.c2 ? '✓' : '✗'} C2 & Exfil | ` +
      `${results.persist ? '✓' : '✗'} Persistence`;

    if (correct === 4) {
      this.addMessage(`ACCUSATION: ${correct}/4 correct!`, 'success');
      this.addMessage(resultMsg, 'system');
      await this.endGame(true);
    } else {
      this.addMessage(`ACCUSATION: ${correct}/4 correct. Investigation continues...`, 'system');
      this.addMessage(resultMsg, 'system');

      // Generate LLM feedback for wrong accusation
      if (this.shouldUseLLM()) {
        this.showLoading('Analyzing your accusation...');
        try {
          const feedback = await AILLMService.generateAccusationFeedback({
            scenario: this.state.scenario,
            guesses: guesses,
            results: results,
            correct: correct,
            history: this.state.clueHistory,
            turnsRemaining: this.state.maxTurns - this.state.turn
          });
          this.hideLoading();
          this.addMessage(feedback, 'narrator');
        } catch (error) {
          console.error('[AIMaster] LLM accusation feedback failed:', error);
          this.hideLoading();
          // Fallback message
          this.addMessage('Keep investigating. Review your clues and try again.', 'narrator');
        }
      } else {
        this.addMessage('Keep investigating. Review your clues and try again.', 'narrator');
      }
    }
  },

  /**
   * End the game
   */
  async endGame(won) {
    this.state.gameOver = true;

    const scenario = this.state.scenario;

    const revealMsg =
      `The attack chain was:\n` +
      `• Initial: ${scenario.initial?.name || 'Unknown'}\n` +
      `• Pivot: ${scenario.pivot?.name || 'Unknown'}\n` +
      `• C2: ${scenario.c2?.name || 'Unknown'}\n` +
      `• Persist: ${scenario.persist?.name || 'Unknown'}`;

    if (won) {
      this.addMessage('CASE CLOSED! You successfully identified the complete attack chain!', 'success');
    } else {
      this.addMessage('GAME OVER - Time ran out before completing the investigation.', 'failure');
    }

    this.addMessage(revealMsg, 'narrator');

    // Generate debrief with LLM if available
    if (this.shouldUseLLM()) {
      this.showLoading('Generating debrief...');
      try {
        const debrief = await AILLMService.generateDebrief({
          scenario: scenario,
          history: this.state.clueHistory,
          won: won
        });
        this.hideLoading();
        this.addMessage('DEBRIEF:', 'system');
        this.addMessage(debrief, 'narrator');
      } catch (error) {
        console.error('[AIMaster] LLM debrief failed:', error);
        this.hideLoading();
      }
    }

    this.addMessage('Click "New Game" to play again, or disable Solo Mode to review.', 'system');
  },

  /**
   * Trigger an inject card
   * Uses deck-specific inject effects from metadata
   */
  triggerInject(triggerType) {
    // Get inject from the game's inject pool
    if (!window.randins || window.randins.length === 0) {
      this.addMessage('INJECT triggered but no inject cards available!', 'inject');
      return;
    }

    // Draw the next inject (same logic as update_ins)
    const injectHtml = window.randins[0];

    // Rotate the array so next inject is different
    window.randins.push(window.randins.shift());

    // Parse the inject HTML to get the card ID
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = injectHtml;
    const link = tempDiv.querySelector('a');
    const lightbox = link?.getAttribute('data-lightbox') || '';

    // Extract inject ID from lightbox (e.g., "inject046" -> "046")
    const idMatch = lightbox.match(/inject(\d+)/);
    const injectId = idMatch ? idMatch[1] : null;

    // Look up inject in deck-specific metadata
    let injectName = 'Unknown Inject';
    let injectEffect = null;

    if (injectId && this.metadata?.injects?.[injectId]) {
      const injectData = this.metadata.injects[injectId];
      injectName = injectData.name;
      injectEffect = injectData;
    }

    // Also display in the game's inject panel
    const injectDisplay = document.getElementById('e');
    if (injectDisplay) {
      injectDisplay.innerHTML = injectHtml;
    }

    // Show in AI chat
    const triggerReason = triggerType === 'critical_fail'
      ? 'Your investigation went sideways...'
      : 'Your success stirred something up...';

    this.addMessage(`INJECT TRIGGERED!\n${triggerReason}`, 'inject');

    if (injectEffect) {
      this.addMessage(`${injectName}\n\n${injectEffect.effect}`, 'narrator');

      // Handle special actions
      if (injectEffect.action === 'gameover') {
        this.addMessage('The incident was a false alarm. Case closed!', 'success');
        this.state.gameOver = true;
      } else if (injectEffect.action === 'lose_turn') {
        this.state.turn++;
        this.updateTurnDisplay();
        this.addMessage('You lose 1 turn.', 'system');
      } else if (injectEffect.action === 'bonus') {
        this.addMessage('Your next roll gets +3 bonus!', 'system');
      } else if (injectEffect.action === 'bonus_large') {
        this.addMessage('Your next roll gets +5 bonus!', 'system');
      } else if (injectEffect.action === 'lose_procedure') {
        this.addMessage('You lose access to one procedure card.', 'system');
      } else if (injectEffect.action === 'gain_procedure') {
        this.addMessage('You gain access to an additional procedure!', 'system');
      } else if (injectEffect.action === 'skip_turn') {
        this.state.turn++;
        this.updateTurnDisplay();
        this.addMessage('You must skip your next action.', 'system');
      } else if (injectEffect.action === 'lose_evidence') {
        this.addMessage('Evidence has been compromised.', 'system');
      }
    } else {
      // Generic inject message if we couldn't identify it
      this.addMessage(`Inject Card Drawn!\n\nCheck the inject panel on the left to see the card and apply its effect.`, 'narrator');
    }

    console.log('[AIMaster] Inject triggered:', injectId, injectName, injectEffect);
  },

  /**
   * Render the AI chat panel
   */
  renderChatPanel() {
    // Remove existing panel if present
    const existing = document.getElementById('ai-chat');
    if (existing) existing.remove();

    const panel = document.createElement('div');
    panel.id = 'ai-chat';

    // Check if LLM is configured
    const isConfigured = window.AISettings?.isConfigured() || false;
    const settingsClass = isConfigured ? 'configured' : '';

    panel.innerHTML = `
      <div class="chat-header">
        <div class="header-title">
          <img src="img/avatar.png" alt="AI" class="header-avatar">
          <h3>Incident Master</h3>
        </div>
        <div class="header-controls">
          <button id="ai-settings-btn" class="${settingsClass}" onclick="AISettings.showSettingsModal()" title="${isConfigured ? 'AI Settings (Configured)' : 'AI Settings (Not Configured)'}">&#9881;</button>
          <span id="ai-turn-display">Turn 0/${this.state.maxTurns}</span>
        </div>
      </div>
      <div id="chat-messages"></div>
      <div class="chat-actions">
        <button onclick="AIMaster.showAccusation()">Make Accusation</button>
        <button onclick="AIMaster.newGame()">New Game</button>
      </div>
    `;
    document.body.appendChild(panel);

    // Adjust body margin
    document.body.style.marginRight = '380px';
  },

  /**
   * Add a message to the chat
   */
  addMessage(text, type) {
    const container = document.getElementById('chat-messages');
    if (!container) return;

    const msg = document.createElement('div');
    msg.className = `message ${type}`;

    // Add avatar for narrator messages (AI responses)
    if (type === 'narrator') {
      msg.innerHTML = `
        <div class="message-avatar">
          <img src="img/avatar.png" alt="AI">
        </div>
        <div class="message-content">${text.replace(/\n/g, '<br>')}</div>
      `;
    } else {
      msg.innerHTML = text.replace(/\n/g, '<br>');
    }

    container.appendChild(msg);
    container.scrollTop = container.scrollHeight;
  },

  /**
   * Update turn display
   */
  updateTurnDisplay() {
    const display = document.getElementById('ai-turn-display');
    if (display) {
      display.textContent = `Turn ${this.state.turn}/${this.state.maxTurns}`;
    }
  },

  /**
   * Start a new game
   */
  newGame() {
    // Trigger page reload to get new scenario
    if (confirm('Start a new game? This will shuffle new cards.')) {
      location.reload();
    }
  }
};

// Hook into existing dice roll function
(function() {
  const originalRollDice = window.roll_dice;
  if (originalRollDice) {
    window.roll_dice = function(m) {
      // Call original function
      originalRollDice.call(this, m);

      // Get the roll result (re-calculate since original doesn't expose it)
      // This is a bit hacky but necessary without modifying original code
      const diceDisplay = document.getElementById('dice');
      if (diceDisplay && AIMaster.config.soloMode) {
        const displayText = diceDisplay.innerText;
        const match = displayText.match(/(\d+)\s*\+\s*(\d+)\s*=\s*(\d+)/);
        if (match) {
          const roll = parseInt(match[1]);
          const modifier = parseInt(match[2]);
          const total = parseInt(match[3]);
          AIMaster.onDiceRoll(roll, modifier, total);
        } else {
          // Try simple format
          const simpleMatch = displayText.match(/(\d+)/);
          if (simpleMatch) {
            const roll = parseInt(simpleMatch[1]);
            AIMaster.onDiceRoll(roll, m, roll + m);
          }
        }
      }
    };
  }
})();

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  // Wait for cards to load before initializing
  const checkReady = setInterval(() => {
    if (window.finishedBuild) {
      clearInterval(checkReady);
      AIMaster.init();
    }
  }, 100);
});

// Export for debugging
window.AIMaster = AIMaster;
