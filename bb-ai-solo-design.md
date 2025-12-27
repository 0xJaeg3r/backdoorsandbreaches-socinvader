# Backdoors & Breaches AI Solo Mode

## Technical Design: Modifying B-B-Shuffle

---

## 1. Project Overview

**Goal:** Add an AI Incident Master to the existing B-B-Shuffle game for solo IR training.

**Base Repository:** https://github.com/p3hndrx/B-B-Shuffle  
**License:** GPL-3.0 (modification allowed)  
**Current Stack:** Vanilla HTML/CSS/JavaScript + Docker

---

## 2. What Already Exists

```
B-B-Shuffle/
├── App/
│   ├── img/              # Card images
│   ├── js/               # Game logic
│   └── css/              # Styling
├── index.html            # Main game board
├── dockerfile
└── docker-compose.yml
```

### Working Features
- ✅ Card shuffle/deal
- ✅ D20 dice rolling with success thresholds
- ✅ Scenario card reveal
- ✅ Inject cards
- ✅ Procedure tracking
- ✅ Turn counter
- ✅ Lightbox card viewer
- ✅ Docker deployment

### Needs Addition
- ❌ LLM-powered Incident Master
- ❌ Narrative/clue generation
- ❌ Solo play mode (hide scenario from player)
- ❌ Chat interface

---

## 3. Architecture

```
┌────────────────────────────────────────────────────┐
│            Modified B-B-Shuffle Frontend           │
│  ┌──────────────┐  ┌────────────┐  ┌────────────┐  │
│  │  Game Board  │  │  AI Chat   │  │ Procedures │  │
│  │  (existing)  │  │   (NEW)    │  │ (existing) │  │
│  └──────────────┘  └────────────┘  └────────────┘  │
└────────────────────────────────────────────────────┘
                         │
                         ▼
              ┌─────────────────────┐
              │  Cloudflare Worker  │
              │    /api/clue        │
              └─────────────────────┘
                         │
                         ▼
                  ┌─────────────┐
                  │  Claude API │
                  └─────────────┘
```

### Backend Options

| Option | Pros | Cons |
|--------|------|------|
| Cloudflare Worker | Free tier, no server, fast | Slight setup |
| Vercel Edge | Familiar if using Vercel | Slight setup |
| Client-side API | Simplest, no backend | Exposes API key |

**Recommendation:** Cloudflare Worker for production, client-side for prototyping.

---

## 4. Files to Create/Modify

### 4.1 New: `App/js/ai-master.js`

Core AI integration module:

```javascript
const AIMaster = {
  config: {
    apiEndpoint: 'https://your-worker.workers.dev/api/clue',
    maxTurns: 10
  },
  
  state: {
    scenario: null,      // Hidden attack cards
    turn: 1,
    clueHistory: [],
    selectedProcedure: null
  },

  // Called on page load
  async init() {
    this.state.scenario = {
      initial: this.pickRandom(window.INITIAL_COMPROMISE),
      c2: this.pickRandom(window.C2_PERSISTENCE),
      pivot: this.pickRandom(window.PIVOT_ESCALATE)
    };
    
    // Hide the DM solution panel
    document.querySelector('.dm-solution')?.remove();
    
    // Add chat panel
    this.renderChatPanel();
    
    // Get opening narrative
    const opening = await this.callLLM('opening');
    this.addMessage(opening, 'narrator');
  },

  pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  },

  async playProcedure() {
    if (!this.state.selectedProcedure) {
      alert('Select a procedure card first');
      return;
    }
    
    const roll = this.rollD20();
    const result = this.interpretRoll(roll);
    
    // Show dice result
    this.showDiceResult(roll, result);
    
    // Get clue from LLM
    const clue = await this.callLLM('clue', {
      procedure: this.state.selectedProcedure,
      roll: roll,
      result: result
    });
    
    // Record history
    this.state.clueHistory.push({
      turn: this.state.turn,
      procedure: this.state.selectedProcedure.name,
      roll, result, clue
    });
    
    this.addMessage(clue, 'narrator');
    this.state.turn++;
    this.updateTurnDisplay();
    
    // Check game over
    if (this.state.turn > this.config.maxTurns) {
      this.endGame(false);
    }
  },

  rollD20() {
    return Math.floor(Math.random() * 20) + 1;
  },

  interpretRoll(roll) {
    if (roll === 1) return 'critical_fail';
    if (roll <= 5) return 'failure';
    if (roll <= 14) return 'partial';
    if (roll <= 19) return 'success';
    return 'critical_success';
  },

  async callLLM(type, data = {}) {
    const payload = {
      type,
      scenario: this.state.scenario,
      turn: this.state.turn,
      maxTurns: this.config.maxTurns,
      history: this.state.clueHistory,
      ...data
    };

    try {
      const res = await fetch(this.config.apiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      return json.text;
    } catch (err) {
      console.error('LLM API error:', err);
      return 'Error contacting AI. Check console.';
    }
  },

  renderChatPanel() {
    const panel = document.createElement('div');
    panel.id = 'ai-chat';
    panel.innerHTML = `
      <div class="chat-header">
        <h3>🎯 Incident Master</h3>
        <span id="turn-display">Turn 1/${this.config.maxTurns}</span>
      </div>
      <div id="chat-messages"></div>
      <div class="chat-actions">
        <button onclick="AIMaster.playProcedure()">▶ Play Procedure</button>
        <button onclick="AIMaster.showAccusation()">🎯 Make Accusation</button>
      </div>
    `;
    document.body.appendChild(panel);
  },

  addMessage(text, type) {
    const container = document.getElementById('chat-messages');
    const msg = document.createElement('div');
    msg.className = `message ${type}`;
    msg.textContent = text;
    container.appendChild(msg);
    container.scrollTop = container.scrollHeight;
  },

  showDiceResult(roll, result) {
    this.addMessage(`🎲 Rolled ${roll} — ${result.replace('_', ' ').toUpperCase()}`, 'system');
  },

  updateTurnDisplay() {
    document.getElementById('turn-display').textContent = 
      `Turn ${this.state.turn}/${this.config.maxTurns}`;
  },

  showAccusation() {
    // Build modal with dropdowns for each card type
    const modal = document.createElement('div');
    modal.id = 'accusation-modal';
    modal.innerHTML = `
      <div class="modal-content">
        <h3>Identify the Attack Chain</h3>
        <label>Initial Compromise:</label>
        <select id="guess-initial">
          ${window.INITIAL_COMPROMISE.map(c => 
            `<option value="${c.id}">${c.name}</option>`
          ).join('')}
        </select>
        <label>C2 & Persistence:</label>
        <select id="guess-c2">
          ${window.C2_PERSISTENCE.map(c => 
            `<option value="${c.id}">${c.name}</option>`
          ).join('')}
        </select>
        <label>Pivot & Escalation:</label>
        <select id="guess-pivot">
          ${window.PIVOT_ESCALATE.map(c => 
            `<option value="${c.id}">${c.name}</option>`
          ).join('')}
        </select>
        <button onclick="AIMaster.submitAccusation()">Submit</button>
        <button onclick="this.parentElement.parentElement.remove()">Cancel</button>
      </div>
    `;
    document.body.appendChild(modal);
  },

  submitAccusation() {
    const guesses = {
      initial: document.getElementById('guess-initial').value,
      c2: document.getElementById('guess-c2').value,
      pivot: document.getElementById('guess-pivot').value
    };

    const results = {
      initial: guesses.initial === this.state.scenario.initial.id,
      c2: guesses.c2 === this.state.scenario.c2.id,
      pivot: guesses.pivot === this.state.scenario.pivot.id
    };

    const correct = Object.values(results).filter(Boolean).length;
    
    document.getElementById('accusation-modal').remove();

    if (correct === 3) {
      this.endGame(true);
    } else {
      this.addMessage(
        `Accusation: ${correct}/3 correct. ` +
        `${results.initial ? '✓' : '✗'} Initial, ` +
        `${results.c2 ? '✓' : '✗'} C2, ` +
        `${results.pivot ? '✓' : '✗'} Pivot. ` +
        `Game continues...`, 
        'system'
      );
    }
  },

  async endGame(won) {
    const scenario = this.state.scenario;
    const debrief = await this.callLLM('debrief', { won });
    
    this.addMessage(
      `GAME OVER — ${won ? 'YOU WIN! 🎉' : 'Out of turns.'}\n\n` +
      `The attack was:\n` +
      `• Initial: ${scenario.initial.name}\n` +
      `• C2: ${scenario.c2.name}\n` +
      `• Pivot: ${scenario.pivot.name}\n\n` +
      debrief,
      'narrator'
    );
  }
};

// Initialize when DOM ready
document.addEventListener('DOMContentLoaded', () => AIMaster.init());
```

### 4.2 New: `App/js/cards-enhanced.js`

Enhanced card data with detection mappings:

```javascript
// Extend existing card arrays with AI-relevant metadata
window.INITIAL_COMPROMISE = [
  {
    id: 'phishing',
    name: 'Phishing',
    description: 'Attacker sent malicious email with payload',
    image: 'img/initial/phishing.png',
    detectableBy: ['email_analysis', 'endpoint_forensics', 'user_interviews'],
    clueHints: [
      'Suspicious attachment opened by user',
      'Macro execution in Office document',
      'Email from spoofed internal domain'
    ]
  },
  {
    id: 'web_exploit',
    name: 'Exploit Public-Facing Application',
    description: 'Vulnerability exploited in web application',
    image: 'img/initial/web-exploit.png',
    detectableBy: ['log_review', 'network_analysis', 'vuln_scan'],
    clueHints: [
      'Unusual POST requests in web logs',
      'Webshell uploaded to server',
      'SQL injection attempts in WAF logs'
    ]
  },
  // ... add all initial compromise cards
];

window.C2_PERSISTENCE = [
  {
    id: 'scheduled_task',
    name: 'Scheduled Task/Job',
    description: 'Attacker created scheduled task for persistence',
    image: 'img/c2/scheduled-task.png',
    detectableBy: ['endpoint_forensics', 'siem_review', 'baseline_compare'],
    clueHints: [
      'New scheduled task not in baseline',
      'Task running encoded PowerShell',
      'Unusual timing pattern for task execution'
    ]
  },
  // ... add all C2/persistence cards
];

window.PIVOT_ESCALATE = [
  {
    id: 'pass_the_hash',
    name: 'Pass the Hash',
    description: 'Attacker using stolen hash for lateral movement',
    image: 'img/pivot/pass-hash.png',
    detectableBy: ['auth_logs', 'siem_review', 'network_analysis'],
    clueHints: [
      'NTLM authentication from unexpected source',
      'Same account active on multiple hosts simultaneously',
      'Authentication without corresponding logon event'
    ]
  },
  // ... add all pivot cards
];

window.PROCEDURE_CARDS = [
  {
    id: 'siem_review',
    name: 'SIEM Log Review',
    description: 'Analyze aggregated security events',
    category: 'logs'
  },
  {
    id: 'endpoint_forensics',
    name: 'Endpoint Forensics',
    description: 'Examine endpoint for artifacts and persistence',
    category: 'endpoint'
  },
  {
    id: 'network_analysis',
    name: 'Network Traffic Analysis',
    description: 'Review netflow and packet captures',
    category: 'network'
  },
  {
    id: 'email_analysis',
    name: 'Email Header Analysis',
    description: 'Examine email headers and attachments',
    category: 'email'
  },
  // ... add all procedure cards
];
```

### 4.3 New: `App/css/ai-panel.css`

```css
#ai-chat {
  position: fixed;
  right: 0;
  top: 0;
  width: 380px;
  height: 100vh;
  background: linear-gradient(180deg, #1a1a2e 0%, #16213e 100%);
  border-left: 3px solid #e94560;
  display: flex;
  flex-direction: column;
  font-family: 'Courier New', monospace;
  z-index: 1000;
}

.chat-header {
  background: #0f0f23;
  padding: 15px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #e94560;
}

.chat-header h3 {
  margin: 0;
  color: #e94560;
  font-size: 1.1em;
}

#turn-display {
  background: #e94560;
  color: #fff;
  padding: 5px 12px;
  border-radius: 4px;
  font-weight: bold;
  font-size: 0.9em;
}

#chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 15px;
}

.message {
  margin-bottom: 12px;
  padding: 12px 15px;
  border-radius: 8px;
  line-height: 1.5;
  animation: slideIn 0.3s ease;
}

.message.narrator {
  background: #0f3460;
  border-left: 4px solid #e94560;
  color: #e8e8e8;
}

.message.system {
  background: rgba(255,255,255,0.05);
  border: 1px dashed #555;
  color: #888;
  font-size: 0.85em;
  text-align: center;
}

.chat-actions {
  padding: 15px;
  display: flex;
  gap: 10px;
  border-top: 1px solid #333;
}

.chat-actions button {
  flex: 1;
  padding: 12px 15px;
  background: #e94560;
  border: none;
  color: #fff;
  font-weight: bold;
  cursor: pointer;
  border-radius: 6px;
  font-size: 0.9em;
  transition: all 0.2s;
}

.chat-actions button:hover {
  background: #ff6b6b;
  transform: translateY(-1px);
}

/* Modal */
#accusation-modal {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}

.modal-content {
  background: #1a1a2e;
  padding: 30px;
  border-radius: 12px;
  border: 2px solid #e94560;
  min-width: 350px;
}

.modal-content h3 {
  color: #e94560;
  margin-top: 0;
}

.modal-content label {
  display: block;
  color: #aaa;
  margin: 15px 0 5px;
  font-size: 0.9em;
}

.modal-content select {
  width: 100%;
  padding: 10px;
  background: #0f0f23;
  border: 1px solid #333;
  color: #fff;
  border-radius: 4px;
}

.modal-content button {
  margin-top: 20px;
  margin-right: 10px;
  padding: 10px 20px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.modal-content button:first-of-type {
  background: #e94560;
  color: #fff;
}

.modal-content button:last-of-type {
  background: #333;
  color: #aaa;
}

/* Adjust main content */
body {
  margin-right: 380px !important;
}

@keyframes slideIn {
  from { opacity: 0; transform: translateX(20px); }
  to { opacity: 1; transform: translateX(0); }
}
```

### 4.4 Modify: `index.html`

Add to `<head>`:
```html
<link rel="stylesheet" href="App/css/ai-panel.css">
```

Add before `</body>`:
```html
<script src="App/js/cards-enhanced.js"></script>
<script src="App/js/ai-master.js"></script>
```

---

## 5. Cloudflare Worker Backend

### `worker.js`

```javascript
export default {
  async fetch(request, env) {
    // CORS headers
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    try {
      const body = await request.json();
      const response = await generateResponse(body, env.ANTHROPIC_API_KEY);
      
      return new Response(JSON.stringify({ text: response }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }
  }
};

async function generateResponse(data, apiKey) {
  const { type, scenario, turn, maxTurns, history, procedure, roll, result, won } = data;
  
  let systemPrompt = buildSystemPrompt(scenario);
  let userPrompt = '';
  
  switch (type) {
    case 'opening':
      userPrompt = buildOpeningPrompt(scenario);
      break;
    case 'clue':
      userPrompt = buildCluePrompt(scenario, procedure, roll, result, turn, maxTurns, history);
      break;
    case 'debrief':
      userPrompt = buildDebriefPrompt(scenario, history, won);
      break;
  }

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 400,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }]
    })
  });

  const json = await response.json();
  return json.content[0].text;
}

function buildSystemPrompt(scenario) {
  return `You are the Incident Master for a Backdoors & Breaches IR training game.

YOUR ROLE:
- Narrate an incident response scenario
- Give clues based on player's investigation procedures
- NEVER reveal attack card names directly
- Maintain consistency with previous clues

SECRET SCENARIO (DO NOT REVEAL NAMES):
- Initial Compromise: ${scenario.initial.name}
  └ ${scenario.initial.description}
  └ Clue hints: ${scenario.initial.clueHints.join('; ')}
  
- C2 & Persistence: ${scenario.c2.name}
  └ ${scenario.c2.description}
  └ Clue hints: ${scenario.c2.clueHints.join('; ')}
  
- Pivot Method: ${scenario.pivot.name}
  └ ${scenario.pivot.description}
  └ Clue hints: ${scenario.pivot.clueHints.join('; ')}

CLUE QUALITY BY DICE ROLL:
- Critical Fail (1): Red herring or investigation error
- Failure (2-5): Nothing useful found
- Partial (6-14): Vague directional hint
- Success (15-19): Clear clue toward one technique
- Critical Success (20): Detailed clue, almost identifies it`;
}

function buildOpeningPrompt(scenario) {
  return `Generate a 3-4 sentence opening for an IR scenario.

Set the scene: what triggered the alert/investigation?
Create urgency without revealing specifics.
Sound like a realistic SOC incident.

Do NOT mention specific attack technique names.`;
}

function buildCluePrompt(scenario, procedure, roll, result, turn, maxTurns, history) {
  const historyText = history.map(h => 
    `Turn ${h.turn}: ${h.procedure} (${h.result}) → "${h.clue}"`
  ).join('\n');

  const canDetect = [
    ...scenario.initial.detectableBy,
    ...scenario.c2.detectableBy,
    ...scenario.pivot.detectableBy
  ].includes(procedure.id);

  return `TURN ${turn}/${maxTurns}

PREVIOUS CLUES:
${historyText || 'None yet'}

THIS TURN:
- Procedure: ${procedure.name} (${procedure.description})
- Dice Roll: ${roll} → ${result.toUpperCase()}
- This procedure ${canDetect ? 'CAN' : 'CANNOT'} detect parts of the attack

Generate a 2-3 sentence clue appropriate for a ${result} roll.
Reference realistic IR artifacts (logs, processes, traffic).
Stay consistent with previous clues.
${turn > 7 ? 'Time is running out—add tension.' : ''}`;
}

function buildDebriefPrompt(scenario, history, won) {
  return `The game is over. Player ${won ? 'WON' : 'lost'}.

Generate a brief (3-4 sentence) debrief:
- What clues pointed to each attack technique
- What procedures would have been most effective
- One learning point for real-world IR

Keep it educational and encouraging.`;
}
```

### Deploy to Cloudflare

```bash
# Install wrangler
npm install -g wrangler

# Login
wrangler login

# Create worker
wrangler init bb-ai-worker

# Add secret
wrangler secret put ANTHROPIC_API_KEY

# Deploy
wrangler deploy
```

---

## 6. Development Steps

### Phase 1: Prototype (Day 1-2)
1. Clone B-B-Shuffle repo
2. Add `cards-enhanced.js` with 3-4 cards per category
3. Add `ai-master.js` with basic flow
4. Test with hardcoded clues (no API)

### Phase 2: LLM Integration (Day 3-4)
1. Deploy Cloudflare Worker
2. Test prompt engineering
3. Iterate on clue quality

### Phase 3: Polish (Day 5-7)
1. Add all cards from original game
2. CSS refinements
3. Add inject card support
4. Handle edge cases

### Phase 4: Deploy
1. Build Docker image
2. Host on your preferred platform
3. Share with IR community

---

## 7. Sample Gameplay

```
=== GAME START ===
🎯 Incident Master:
"Your SOC alerts fire at 3:47 AM—multiple endpoints are making 
unusual DNS queries to a recently registered domain. The overnight 
analyst escalates to you. CISO wants a situation report by 8 AM."

=== TURN 1/10 ===
> Player selects: SIEM Log Review
> 🎲 Rolled 12 — PARTIAL SUCCESS

🎯 Incident Master:
"The SIEM shows authentication events from a service account that 
shouldn't be active at this hour. Lots of noise in the logs—hard 
to tell if this is the root cause or just a symptom."

=== TURN 2/10 ===
> Player selects: Endpoint Forensics  
> 🎲 Rolled 18 — SUCCESS

🎯 Incident Master:
"On the patient zero endpoint, you find a scheduled task created 
yesterday that wasn't in your baseline. It's configured to run a 
heavily obfuscated PowerShell script from C:\ProgramData every 4 hours."

=== TURN 3/10 ===
> Player selects: Email Header Analysis
> 🎲 Rolled 3 — FAILURE

🎯 Incident Master:
"You pull the email logs for the affected user but nothing stands 
out—standard business correspondence, newsletter subscriptions. 
No suspicious attachments or links in the past week."

[Player thinks: Maybe not phishing... scheduled task persistence... 
let me check network for C2...]
```

---

## 8. Future Ideas

- **Inject cards**: Random events that add pressure/chaos
- **Difficulty levels**: Adjust clue vagueness
- **Score tracking**: Leaderboard for training teams  
- **MITRE ATT&CK links**: Educational deep dives
- **Voice mode**: TTS for immersion
- **Multiplayer**: Team discusses, LLM moderates

---

*Ready to fork and build!*
