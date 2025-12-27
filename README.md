<img src="App/img/soc-invader-banner.jpg" width="100%" alt="SOC Invader Banner" />

# SOC Invader

An arcade-style, AI-powered solo experience for [Backdoors & Breaches](https://www.blackhillsinfosec.com/projects/backdoorsandbreaches/) - the incident response card game.

Backdoors & Breaches is the property of [Black Hills InfoSec](https://www.blackhillsinfosec.com/). SOC Invader transforms it into a solo training game with an AI Incident Master.

---

## About SOC Invader

SOC Invader brings the tabletop IR training game to life with:

- **AI Incident Master** - An AI opponent that hides the attack scenario and feeds you clues
- **Arcade SOC Theme** - Dark, futuristic Security Operations Center aesthetic
- **Solo Gameplay** - Practice incident response without needing a game master
- **LLM Integration** - Supports Claude and OpenAI for dynamic, contextual clues

<img src="App/img/soc-invader-screenshot-04.jpg" width="100%" alt="SOC Invader Gameplay Screenshot" />

---

## Quick Start

### 1. Launch the Game

**Option A: Direct File Opening**
1. Navigate to the project directory
2. Open `App/index.html` in your web browser

**Option B: Local HTTP Server (Recommended)**
```bash
# Python 3
python -m http.server 8000

# Or Node.js
npx http-server
```
Then navigate to: `http://localhost:8000/App/`

### 2. Enable Solo Mode

1. Click **"Solo Mode: OFF"** button to activate the AI
2. The Incident Master panel appears on the right
3. Scenario cards are hidden from you

### 3. Configure AI (Optional)

For the best experience, add your LLM API key:

1. Click the **gear icon** in the Incident Master panel
2. Select provider: **Claude** or **OpenAI**
3. Enter your API key:
   - Claude: [console.anthropic.com](https://console.anthropic.com/)
   - OpenAI: [platform.openai.com](https://platform.openai.com/)
4. Choose your model and click **Save**

> The game works without an API key using built-in clues, but AI-generated clues are more immersive.

### 4. Play

1. **Select a procedure** - Click any procedure card to investigate
2. **Roll the dice** - Hit "Roll Dice" in Game Progress
3. **Get your clue** - The Incident Master responds based on your roll
4. **Make your accusation** - Identify the 4-card attack chain before time runs out

---

## Game Rules

| Turns | 10 turns to identify the attack chain |
|-------|---------------------------------------|
| Goal | Correctly identify all 4 attack cards |

### Each Turn
1. Select a procedure card
2. Roll the D20
3. Receive a clue from the Incident Master

### Roll Results

| Roll | Result | What Happens |
|------|--------|--------------|
| 1 | Critical Fail | Misleading info + Inject event |
| 2-10 | Failure | No useful information |
| 11-14 | Partial | Vague hint |
| 15-19 | Success | Clear clue |
| 20 | Critical Success | Detailed evidence + Inject event |

### Bonuses
- **Established Procedures** (top row) get **+3** to rolls

### Win/Lose
- **Win**: Correctly identify all 4 attack cards
- **Lose**: Run out of turns

---

## Features

### Gameplay
- AI-powered Incident Master
- Hidden scenario system
- Contextual clue generation
- Investigation history tracking
- Accusation system

### Visuals
- Dark SOC-themed UI
- Animated background
- Arcade-style typography
- Card lightbox viewer

### Technical
- Multiple LLM providers (Claude/OpenAI)
- Fallback clues when offline
- Multiple card decks (CoreV1, CoreV2.1, CoreV3, ICS/OTv1)
- No backend required - runs in browser

---

## Estimated API Costs

| Provider | Model | Per Game |
|----------|-------|----------|
| Claude | Sonnet | ~$0.03 |
| Claude | Haiku | ~$0.005 |
| OpenAI | GPT-4o | ~$0.05 |
| OpenAI | GPT-4o-mini | ~$0.01 |

---

## Project Structure

```
App/
├── index.html              # Main game
├── css/
│   ├── ai-panel.css        # Incident Master panel
│   └── soc-theme.css       # SOC Invader theme
├── js/
│   ├── ai-master.js        # AI game logic
│   ├── ai-settings.js      # API configuration
│   ├── ai-prompts.js       # LLM prompts
│   ├── ai-llm-service.js   # LLM API layer
│   └── card-metadata.json  # Card mappings
├── decks/                  # Card images
└── img/                    # Assets
```

---

## Security

Your API key is stored in browser localStorage and sent only to Claude/OpenAI APIs directly. Never transmitted elsewhere.

- Use on trusted devices only
- Clear API key on shared computers

---

## Credits

### Original Game
- [Backdoors & Breaches](https://www.blackhillsinfosec.com/projects/backdoorsandbreaches/) by **Black Hills InfoSec**
- [B&B-Shuffle](https://github.com/p3hndrx/B-B-Shuffle) by **p3hndrx**

### Libraries
- [Lightbox2](https://lokeshdhakar.com/projects/lightbox2/) by Lokesh Dhakar
- [jQuery](https://jquery.com/)

---

<img src="https://raw.githubusercontent.com/p3hndrx/B-B-Shuffle/Engine-V1/App/img/blackhills-logo.png" width="200px"
     alt="Black Hills InfoSec" />
