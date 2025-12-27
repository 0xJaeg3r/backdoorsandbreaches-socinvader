# Backdoors & Breaches AI Solo Mode - Implementation Specification

**Version:** 2.0
**Date:** December 2024
**Status:** Phase 1 & Phase 2 Complete

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Architecture](#2-architecture)
3. [Phase 1: Completed Work](#3-phase-1-completed-work)
4. [Phase 2: LLM Integration](#4-phase-2-llm-integration)
5. [File Structure](#5-file-structure)
6. [Technical Specifications](#6-technical-specifications)
7. [API Integration Details](#7-api-integration-details)
8. [Security Considerations](#8-security-considerations)
9. [Testing Plan](#9-testing-plan)
10. [Open Source Distribution](#10-open-source-distribution)

---

## 1. Project Overview

### 1.1 Purpose

Transform the existing Backdoors & Breaches Shuffle web application into a solo-playable incident response training game powered by AI. The AI acts as an "Incident Master" that:

- Hides the attack scenario from the player
- Generates contextual clues based on dice rolls and investigation procedures
- Provides narrative immersion for IR training
- Supports multiple LLM providers (Claude and OpenAI)

### 1.2 Goals

| Goal | Description |
|------|-------------|
| **Solo Play** | Enable single-player IR training without a human game master |
| **AI-Powered Clues** | Dynamic, contextual clue generation based on game state |
| **Open Source** | Freely distributable, users provide their own API keys |
| **No Backend Required** | Runs entirely in browser, direct API calls |
| **Educational** | Teaches incident response through interactive gameplay |

### 1.3 Target Users

- Security professionals practicing IR skills
- Students learning incident response
- Teams doing tabletop exercises
- Anyone wanting to learn IR in a gamified format

---

## 2. Architecture

### 2.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Browser Environment                       │
│                                                              │
│  ┌──────────────────┐  ┌──────────────────┐  ┌────────────┐ │
│  │   Original Game   │  │   AI Master      │  │  Settings  │ │
│  │   - Card shuffle  │  │   - State mgmt   │  │  - API Key │ │
│  │   - Dice rolling  │  │   - Clue gen     │  │  - Provider│ │
│  │   - UI controls   │  │   - Chat panel   │  │  - Model   │ │
│  └────────┬─────────┘  └────────┬─────────┘  └─────┬──────┘ │
│           │                     │                   │        │
│           └─────────────────────┼───────────────────┘        │
│                                 │                            │
│                    ┌────────────▼────────────┐               │
│                    │     LLM Service Layer    │               │
│                    │  - Provider abstraction  │               │
│                    │  - Prompt management     │               │
│                    │  - Response parsing      │               │
│                    └────────────┬────────────┘               │
│                                 │                            │
└─────────────────────────────────│────────────────────────────┘
                                  │
                    ┌─────────────▼─────────────┐
                    │      External APIs         │
                    │  ┌─────────┐ ┌─────────┐  │
                    │  │ Claude  │ │ OpenAI  │  │
                    │  │   API   │ │   API   │  │
                    │  └─────────┘ └─────────┘  │
                    └───────────────────────────┘
```

### 2.2 Component Diagram

```
App/
├── index.html              # Main entry (modified)
├── css/
│   └── ai-panel.css        # AI panel styles (NEW)
├── js/
│   ├── ai-master.js        # Core AI module (NEW)
│   ├── ai-llm-service.js   # LLM API abstraction (TO BUILD)
│   ├── ai-settings.js      # Settings management (TO BUILD)
│   ├── ai-prompts.js       # Prompt templates (TO BUILD)
│   └── card-metadata.json  # Card detection mappings (NEW)
└── [existing files...]
```

---

## 3. Phase 1: Completed Work

### 3.1 Files Created

#### 3.1.1 `App/js/card-metadata.json`

**Purpose:** Maps card IDs to AI-relevant metadata for clue generation.

**Structure:**
```json
{
  "procedures": {
    "033": {
      "id": "server_analysis",
      "name": "Server Analysis",
      "category": "endpoint",
      "detects": ["pivot", "persist", "c2"]
    }
    // ... all 11 procedure cards
  },
  "scenarios": {
    "initial": {
      "001": {
        "name": "Phish",
        "detectableBy": ["siem_analysis", "endpoint_protection", "ueba"],
        "clueHints": {
          "strong": ["Email logs show malicious attachment..."],
          "partial": ["Suspicious email activity..."],
          "weak": ["Some email traffic observed..."]
        }
      }
      // ... all initial compromise cards
    },
    "pivot": { /* ... */ },
    "c2": { /* ... */ },
    "persist": { /* ... */ }
  }
}
```

**Cards Mapped:**
- 10 Initial Compromise cards
- 7 Pivot & Escalate cards
- 6 C2 & Exfil cards
- 9 Persistence cards
- 11 Procedure cards

#### 3.1.2 `App/js/ai-master.js`

**Purpose:** Core AI Incident Master module.

**Key Features Implemented:**

| Feature | Function | Status |
|---------|----------|--------|
| Solo Mode Toggle | `toggleSoloMode()` | ✅ Complete |
| Scenario Capture | `captureScenario()` | ✅ Complete |
| Card Parsing | `parseCardHtml()` | ✅ Complete |
| Procedure Selection | `selectProcedure()` | ✅ Complete |
| Dice Roll Hook | `onDiceRoll()` | ✅ Complete |
| Clue Generation | `generateClue()` | ✅ Hardcoded |
| Inject Handling | `triggerInject()` | ✅ Complete |
| Accusation System | `showAccusation()`, `submitAccusation()` | ✅ Complete |
| Game End | `endGame()` | ✅ Complete |
| Chat Panel | `renderChatPanel()`, `addMessage()` | ✅ Complete |

**State Management:**
```javascript
state: {
  scenario: {
    initial: null,    // Hidden attack cards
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
}
```

**Clue Generation Logic:**
1. Procedure is checked against metadata for `detects` array
2. Random detectable card type is selected
3. Scenario card for that type is looked up
4. Clue quality determined by dice roll result
5. Appropriate clue returned from `clueHints` or fallback

#### 3.1.3 `App/css/ai-panel.css`

**Purpose:** Styling for AI chat panel and solo mode UI.

**Components Styled:**
- Solo mode toggle button
- Right sidebar chat panel (380px)
- Chat messages (narrator, system, dice, inject, success, failure)
- Accusation modal
- Selected procedure highlight
- Hidden scenario cards
- Responsive breakpoints (1400px, 1200px)
- DM controls repositioning

#### 3.1.4 `App/index.html` (Modified)

**Changes Made:**
- Added `ai-panel.css` stylesheet link
- Added `ai-master.js` script import

### 3.2 Game Flow Implementation

```
┌─────────────────┐
│   Page Load     │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Cards Shuffled  │
│ (Original Game) │
└────────┬────────┘
         │
         ▼
┌─────────────────┐     ┌─────────────────┐
│ Solo Mode OFF   │────▶│  Normal DM Mode │
└────────┬────────┘     └─────────────────┘
         │ Toggle
         ▼
┌─────────────────┐
│ Solo Mode ON    │
│ - Hide scenario │
│ - Show AI panel │
│ - Capture cards │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Opening Narr.   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Select Procedure│◀─────────────────┐
└────────┬────────┘                  │
         │                           │
         ▼                           │
┌─────────────────┐                  │
│   Roll Dice     │                  │
└────────┬────────┘                  │
         │                           │
         ▼                           │
┌─────────────────┐    ┌──────────┐  │
│ Generate Clue   │───▶│ 1 or 20? │──┼──▶ Trigger Inject
└────────┬────────┘    └──────────┘  │
         │                           │
         ▼                           │
┌─────────────────┐                  │
│ Update Turn     │                  │
└────────┬────────┘                  │
         │                           │
         ▼                           │
┌─────────────────┐     ┌──────────┐ │
│ Check Game Over │────▶│ Turns=0? │─┼──▶ End Game (Lose)
└────────┬────────┘     └──────────┘ │
         │                           │
         ▼                           │
┌─────────────────┐                  │
│ Make Accusation?│──────────────────┘
└────────┬────────┘        No
         │ Yes
         ▼
┌─────────────────┐
│ Submit Guesses  │
└────────┬────────┘
         │
         ▼
┌─────────────────┐     ┌──────────┐
│ Check Results   │────▶│  4/4?    │──▶ End Game (Win)
└─────────────────┘     └──────────┘
```

### 3.3 Current Limitations

| Limitation | Description | Resolution |
|------------|-------------|------------|
| Hardcoded Clues | Clues come from metadata, not LLM | Phase 2 |
| No Context Memory | Each clue is independent | Phase 2 |
| Basic Narratives | Opening/closing are random strings | Phase 2 |
| No Learning | No debrief with teaching points | Phase 2 |
| Manual Inject Effects | Some inject effects not enforced | Future |

---

## 4. Phase 2: LLM Integration

### 4.1 Overview

Replace hardcoded clue generation with dynamic LLM-powered responses that:
- Consider full investigation history
- Generate contextually appropriate clues
- Maintain narrative consistency
- Provide educational debriefs

### 4.2 New Files to Create

#### 4.2.1 `App/js/ai-settings.js`

**Purpose:** Manage user settings and API key storage.

**Features:**
```javascript
const AISettings = {
  // Storage keys
  STORAGE_KEYS: {
    API_KEY: 'bb_ai_api_key',
    PROVIDER: 'bb_ai_provider',
    MODEL: 'bb_ai_model'
  },

  // Get/Set API Key (localStorage)
  getApiKey(): string | null,
  setApiKey(key: string): void,
  clearApiKey(): void,

  // Provider management
  getProvider(): 'claude' | 'openai',
  setProvider(provider: string): void,

  // Model selection
  getModel(): string,
  setModel(model: string): void,

  // Available models
  MODELS: {
    claude: ['claude-sonnet-4-20250514', 'claude-3-haiku-20240307'],
    openai: ['gpt-4o', 'gpt-4o-mini']
  },

  // Render settings UI
  renderSettingsPanel(): void,
  showSettingsModal(): void,
  hideSettingsModal(): void,

  // Validation
  validateApiKey(key: string, provider: string): Promise<boolean>
};
```

**UI Components:**
- Settings gear icon in AI panel header
- Modal with:
  - Provider dropdown (Claude / OpenAI)
  - API key input (password field)
  - Model selection dropdown
  - Test connection button
  - Save / Clear buttons
- Visual indicator when API key is configured

#### 4.2.2 `App/js/ai-llm-service.js`

**Purpose:** Abstract LLM API calls for multiple providers.

**Features:**
```javascript
const AILLMService = {
  // Main entry point
  async generateResponse(type: string, context: object): Promise<string>,

  // Provider-specific calls
  async callClaude(prompt: string, systemPrompt: string): Promise<string>,
  async callOpenAI(prompt: string, systemPrompt: string): Promise<string>,

  // Prompt building
  buildSystemPrompt(scenario: object): string,
  buildUserPrompt(type: string, context: object): string,

  // Response types
  RESPONSE_TYPES: {
    OPENING: 'opening',
    CLUE: 'clue',
    INJECT_NARRATIVE: 'inject',
    DEBRIEF: 'debrief'
  },

  // Error handling
  handleApiError(error: Error): string,

  // Rate limiting
  lastCallTime: number,
  minCallInterval: 1000, // 1 second between calls

  // Token estimation
  estimateTokens(text: string): number
};
```

**API Endpoints:**
```javascript
ENDPOINTS: {
  claude: 'https://api.anthropic.com/v1/messages',
  openai: 'https://api.openai.com/v1/chat/completions'
}
```

**Request Formats:**

Claude:
```javascript
{
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': API_KEY,
    'anthropic-version': '2023-06-01',
    'anthropic-dangerous-direct-browser-access': 'true'
  },
  body: JSON.stringify({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 500,
    system: systemPrompt,
    messages: [{ role: 'user', content: userPrompt }]
  })
}
```

OpenAI:
```javascript
{
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${API_KEY}`
  },
  body: JSON.stringify({
    model: 'gpt-4o',
    max_tokens: 500,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]
  })
}
```

#### 4.2.3 `App/js/ai-prompts.js`

**Purpose:** Centralized prompt templates for LLM calls.

**Prompt Templates:**

```javascript
const AIPrompts = {
  // System prompt (sets AI role and scenario context)
  system: (scenario) => `
You are the Incident Master for a Backdoors & Breaches incident response training game.

YOUR ROLE:
- Narrate an evolving cybersecurity incident
- Give clues based on the player's investigation procedures
- NEVER reveal attack technique names directly
- Maintain narrative consistency across the investigation
- Be educational while being engaging

THE SECRET ATTACK CHAIN (DO NOT REVEAL DIRECTLY):
- Initial Compromise: ${scenario.initial.name}
  └ ${getDescription(scenario.initial)}

- Pivot & Escalation: ${scenario.pivot.name}
  └ ${getDescription(scenario.pivot)}

- C2 & Exfiltration: ${scenario.c2.name}
  └ ${getDescription(scenario.c2)}

- Persistence: ${scenario.persist.name}
  └ ${getDescription(scenario.persist)}

CLUE QUALITY GUIDELINES:
- CRITICAL FAIL (roll=1): Give misleading info or describe investigation error
- FAILURE (2-10): Nothing useful found, describe dead end
- PARTIAL (11-14): Vague directional hint, something feels off
- SUCCESS (15-19): Clear clue pointing toward one technique
- CRITICAL SUCCESS (20): Detailed evidence, nearly identifies the technique

STYLE:
- Write in present tense, second person ("You find...", "The logs show...")
- Be concise (2-4 sentences per clue)
- Reference realistic IR artifacts (logs, processes, network traffic)
- Add tension as turns decrease
`,

  // Opening narrative prompt
  opening: (scenario) => `
Generate a 3-4 sentence opening for this incident response scenario.

Requirements:
- Set the scene: what triggered the alert/investigation?
- Create urgency without revealing specifics
- Sound like a realistic SOC escalation
- Do NOT mention specific attack technique names

The player has 10 turns to investigate before the attacker achieves their objective.
`,

  // Clue generation prompt
  clue: (context) => `
TURN ${context.turn}/${context.maxTurns}

INVESTIGATION HISTORY:
${formatHistory(context.history)}

CURRENT ACTION:
- Procedure Used: ${context.procedure.name}
- Category: ${context.procedure.category}
- Dice Roll: ${context.roll} → ${context.result.toUpperCase()}
- Can Detect: ${context.canDetect ? 'YES - relevant to attack chain' : 'NO - not directly relevant'}

Generate a ${context.result} quality clue for this investigation action.

${context.turn >= 8 ? 'URGENCY: Time is running out. Add tension to the narrative.' : ''}
${context.turn >= 9 ? 'CRITICAL: This may be one of the last chances to gather evidence.' : ''}
`,

  // Inject narrative prompt
  inject: (context) => `
An inject event has occurred: ${context.injectName}

Generate a brief (2-3 sentence) narrative describing how this complication affects the investigation.

Effect: ${context.effect}
Current Turn: ${context.turn}/${context.maxTurns}
`,

  // Debrief prompt
  debrief: (context) => `
The game has ended. Player ${context.won ? 'SUCCESSFULLY IDENTIFIED' : 'FAILED TO IDENTIFY'} the attack chain.

ACTUAL ATTACK CHAIN:
- Initial: ${context.scenario.initial.name}
- Pivot: ${context.scenario.pivot.name}
- C2: ${context.scenario.c2.name}
- Persist: ${context.scenario.persist.name}

INVESTIGATION SUMMARY:
${formatHistory(context.history)}

Generate a 4-5 sentence educational debrief that:
1. Explains how the attack chain worked together
2. Points out which clues should have indicated each technique
3. Suggests what procedures would have been most effective
4. Provides one real-world IR learning point
`
};
```

### 4.3 Modifications to Existing Files

#### 4.3.1 `App/js/ai-master.js` Updates

**New Imports:**
```javascript
// Load after ai-master.js in index.html
// <script src="js/ai-settings.js"></script>
// <script src="js/ai-prompts.js"></script>
// <script src="js/ai-llm-service.js"></script>
```

**Modified Functions:**

| Function | Current | Updated |
|----------|---------|---------|
| `generateClue()` | Returns hardcoded clue | Calls `AILLMService.generateResponse('clue', context)` |
| `generateOpening()` | Random from array | Calls `AILLMService.generateResponse('opening', context)` |
| `endGame()` | Static reveal | Calls `AILLMService.generateResponse('debrief', context)` |
| `renderChatPanel()` | Basic panel | Adds settings gear icon |

**Fallback Behavior:**
```javascript
async generateClue(result) {
  // Check if LLM is configured
  if (AISettings.getApiKey() && AILLMService.isConfigured()) {
    try {
      return await AILLMService.generateResponse('clue', {
        scenario: this.state.scenario,
        procedure: this.state.selectedProcedure,
        roll: result.roll,
        result: result.type,
        turn: this.state.turn,
        maxTurns: this.state.maxTurns,
        history: this.state.clueHistory
      });
    } catch (error) {
      console.error('[AIMaster] LLM error, falling back to hardcoded:', error);
      // Fall through to hardcoded
    }
  }

  // Fallback to hardcoded clues (existing logic)
  return this.generateHardcodedClue(result);
}
```

#### 4.3.2 `App/index.html` Updates

**Additional Script Imports:**
```html
<!-- AI Module Scripts (add after ai-master.js) -->
<script type="text/javascript" src="js/ai-settings.js"></script>
<script type="text/javascript" src="js/ai-prompts.js"></script>
<script type="text/javascript" src="js/ai-llm-service.js"></script>
```

#### 4.3.3 `App/css/ai-panel.css` Updates

**New Styles:**
```css
/* Settings Button */
.settings-btn {
  background: none;
  border: none;
  color: #888;
  cursor: pointer;
  font-size: 1.2em;
  padding: 5px;
  transition: color 0.2s;
}

.settings-btn:hover {
  color: #e94560;
}

.settings-btn.configured {
  color: #44ff44;
}

/* Settings Modal */
#ai-settings-modal { /* ... */ }

/* API Key Input */
.api-key-input { /* ... */ }

/* Provider Toggle */
.provider-toggle { /* ... */ }

/* Connection Status */
.connection-status { /* ... */ }
.connection-status.success { color: #44ff44; }
.connection-status.error { color: #ff4444; }
```

---

## 5. File Structure

### 5.1 Complete File Tree (After Phase 2)

```
Backdoors & Breaches AI version/
├── README.md                          # Updated with API key instructions
├── IMPLEMENTATION_SPEC.md             # This document
├── gameplayai.md                      # Gameplay guide
├── LICENSE                            # GPL-3.0
├── .gitignore                         # Includes note about API keys
│
└── App/
    ├── index.html                     # Modified: new script imports
    │
    ├── css/
    │   ├── styles.css                 # Original
    │   ├── builder-styles.css         # Original
    │   ├── deck-styles.css            # Original
    │   ├── lightbox.css               # Original
    │   └── ai-panel.css               # NEW: AI panel + settings styles
    │
    ├── js/
    │   ├── card-script.js             # Original
    │   ├── dice-script.js             # Original
    │   ├── flip-script.js             # Original
    │   ├── ui-script.js               # Original
    │   ├── ui-builder.js              # Original
    │   ├── deck-script.js             # Original
    │   ├── lightbox.js                # Original
    │   │
    │   ├── ai-master.js               # NEW: Core AI module
    │   ├── ai-settings.js             # NEW: Settings & API key management
    │   ├── ai-prompts.js              # NEW: Prompt templates
    │   ├── ai-llm-service.js          # NEW: LLM API abstraction
    │   └── card-metadata.json         # NEW: Card AI metadata
    │
    ├── decks/
    │   ├── CoreV1/                    # Original deck
    │   ├── CoreV2.1/                  # Original deck
    │   └── ICS-OT/                    # Original deck
    │
    └── img/                           # Original images
```

---

## 6. Technical Specifications

### 6.1 Browser Requirements

| Feature | Requirement |
|---------|-------------|
| JavaScript | ES2017+ (async/await) |
| Fetch API | Required for API calls |
| localStorage | Required for settings |
| CSS Grid/Flexbox | Required for layout |

**Supported Browsers:**
- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

### 6.2 API Requirements

#### Claude API
- Endpoint: `https://api.anthropic.com/v1/messages`
- Auth: `x-api-key` header
- CORS: Requires `anthropic-dangerous-direct-browser-access: true` header
- Models: `claude-sonnet-4-20250514`, `claude-3-haiku-20240307`

#### OpenAI API
- Endpoint: `https://api.openai.com/v1/chat/completions`
- Auth: `Authorization: Bearer` header
- CORS: Allowed from browser
- Models: `gpt-4o`, `gpt-4o-mini`

### 6.3 Token Usage Estimates

| Request Type | Est. Input Tokens | Est. Output Tokens | Total |
|--------------|-------------------|-------------------|-------|
| Opening | 500 | 100 | 600 |
| Clue | 800 | 100 | 900 |
| Inject Narr. | 300 | 75 | 375 |
| Debrief | 1000 | 200 | 1200 |

**Per Game Estimate:**
- ~10 clue requests: 9,000 tokens
- 1 opening: 600 tokens
- ~2 inject narratives: 750 tokens
- 1 debrief: 1,200 tokens
- **Total: ~11,500 tokens per game**

### 6.4 Error Handling

| Error | Handling |
|-------|----------|
| No API Key | Show settings prompt, use hardcoded fallback |
| Invalid API Key | Show error, prompt to re-enter |
| Rate Limited | Wait and retry with exponential backoff |
| Network Error | Show error, use hardcoded fallback |
| API Error | Log error, show user-friendly message, fallback |

---

## 7. API Integration Details

### 7.1 Request Flow

```
User Action (Roll Dice)
         │
         ▼
┌─────────────────┐
│ AIMaster.       │
│ onDiceRoll()    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐     ┌──────────────┐
│ generateClue()  │────▶│ API Key Set? │
└─────────────────┘     └──────┬───────┘
                               │
              ┌────────────────┼────────────────┐
              │ Yes            │                │ No
              ▼                │                ▼
┌─────────────────┐            │     ┌─────────────────┐
│ AILLMService.   │            │     │ Hardcoded       │
│ generateResponse│            │     │ Clue Fallback   │
└────────┬────────┘            │     └─────────────────┘
         │                     │
         ▼                     │
┌─────────────────┐            │
│ Build Prompts   │            │
│ (AIPrompts)     │            │
└────────┬────────┘            │
         │                     │
         ▼                     │
┌─────────────────┐            │
│ Call Provider   │            │
│ API             │            │
└────────┬────────┘            │
         │                     │
         ▼                     │
┌─────────────────┐            │
│ Parse Response  │            │
└────────┬────────┘            │
         │                     │
         └─────────────────────┘
                   │
                   ▼
         ┌─────────────────┐
         │ Display in Chat │
         └─────────────────┘
```

### 7.2 Prompt Context Structure

```javascript
{
  // Scenario (hidden from player)
  scenario: {
    initial: { id: "009", name: "Exploitable External Service", type: "initial" },
    pivot: { id: "011", name: "Internal Password Spray", type: "pivot" },
    c2: { id: "029", name: "DNS as C2", type: "c2" },
    persist: { id: "022", name: "Application Shimming", type: "persist" }
  },

  // Current procedure
  procedure: {
    name: "SIEM Log Analysis",
    id: "siem_analysis",
    cardId: "034",
    category: "logs"
  },

  // Dice result
  roll: 15,
  result: "success",

  // Game state
  turn: 3,
  maxTurns: 10,

  // Investigation history
  history: [
    { turn: 1, procedure: "Firewall Log Review", roll: 8, result: "failure", clue: "..." },
    { turn: 2, procedure: "Network Threat Hunting", roll: 14, result: "partial", clue: "..." }
  ]
}
```

---

## 8. Security Considerations

### 8.1 API Key Storage

| Aspect | Implementation |
|--------|----------------|
| Storage Location | `localStorage` (browser-only) |
| Encryption | None (browser sandbox security) |
| Transmission | HTTPS only to API endpoints |
| Never Sent To | Any server except Claude/OpenAI |

### 8.2 User Warnings

Display on first settings access:
```
⚠️ API Key Security Notice

Your API key will be stored in your browser's localStorage.

• Only use on trusted personal devices
• Never share your browser profile
• Clear key when using shared computers
• Your key is sent directly to Claude/OpenAI only

[I Understand] [Cancel]
```

### 8.3 Code Security

- No eval() or dynamic code execution
- All API responses treated as text only
- Content Security Policy compatible
- No external script loading

---

## 9. Testing Plan

### 9.1 Unit Tests

| Component | Test Cases |
|-----------|------------|
| AISettings | Get/set/clear API key, provider switching, validation |
| AILLMService | Request building, response parsing, error handling |
| AIPrompts | Template generation, context injection |
| AIMaster | State management, game flow, fallback behavior |

### 9.2 Integration Tests

| Scenario | Expected Result |
|----------|-----------------|
| No API key configured | Game works with hardcoded clues |
| Valid Claude key | LLM clues generated successfully |
| Valid OpenAI key | LLM clues generated successfully |
| Invalid key | Error shown, fallback to hardcoded |
| Network failure mid-game | Graceful fallback, game continues |
| Rate limiting | Retry with backoff, fallback if persistent |

### 9.3 Manual Testing Checklist

- [ ] Fresh install (no localStorage)
- [ ] Settings modal opens/closes
- [ ] API key saves correctly
- [ ] Provider switch works
- [ ] Model selection works
- [ ] Test connection validates key
- [ ] Game plays with LLM clues
- [ ] Clues are contextually appropriate
- [ ] History affects clue generation
- [ ] Debrief is educational
- [ ] Fallback works when API fails
- [ ] Works on Chrome, Firefox, Safari, Edge

---

## 10. Open Source Distribution

### 10.1 README Updates

Add new section:
```markdown
## AI Solo Mode Setup

### Quick Start
1. Open `App/index.html` in your browser
2. Click "Solo Mode: OFF" to enable
3. Click the ⚙️ gear icon in the AI panel
4. Enter your API key:
   - **Claude**: Get key from https://console.anthropic.com/
   - **OpenAI**: Get key from https://platform.openai.com/
5. Select your preferred model
6. Click "Save" and start playing!

### Playing Without API Key
The game works without an API key using built-in clues.
For the full AI experience, add your own key.

### API Costs
Estimated cost per game:
- Claude Sonnet: ~$0.03
- Claude Haiku: ~$0.005
- GPT-4o: ~$0.05
- GPT-4o-mini: ~$0.01
```

### 10.2 .gitignore Additions

```gitignore
# Never commit API keys
.env
*.key
api_key.txt

# Note: API keys stored in localStorage are not in repo
# but users should be aware of browser security
```

### 10.3 License Compliance

- Original B&B Shuffle: GPL-3.0 (allows modification)
- AI additions: GPL-3.0 (compatible)
- Card assets: Property of Black Hills InfoSec (used with attribution)

---

## Appendix A: Implementation Checklist

### Phase 1 (Complete)
- [x] Card metadata JSON
- [x] AI Master core module
- [x] Chat panel UI
- [x] CSS styling
- [x] Hardcoded clue generation
- [x] Dice roll integration
- [x] Procedure selection
- [x] Accusation system
- [x] Inject handling
- [x] Game flow management

### Phase 2 (Complete)
- [x] Settings management (ai-settings.js)
- [x] Settings UI (modal, inputs)
- [x] Prompt templates (ai-prompts.js)
- [x] LLM service abstraction (ai-llm-service.js)
- [x] Claude API integration
- [x] OpenAI API integration
- [x] Error handling & fallbacks
- [x] Loading states
- [ ] README documentation
- [ ] Testing

---

## Appendix B: Glossary

| Term | Definition |
|------|------------|
| Inject | Random event card that affects gameplay |
| Procedure | Investigation action card (SIEM, Forensics, etc.) |
| Scenario | The hidden attack chain (4 cards) |
| C2 | Command and Control |
| IR | Incident Response |
| SIEM | Security Information and Event Management |
| UEBA | User and Entity Behavior Analytics |

---

*End of Implementation Specification*
