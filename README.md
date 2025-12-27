
<img src="https://raw.githubusercontent.com/p3hndrx/B-B-Shuffle/Engine-V1/App/img/bb-logo.png" width="500px"
     alt="BackDoors & Breaches"
     style="float: left; margin-right: 10px;" />

# B&B-Shuffle - AI Solo Mode Edition

A web-based dashboard for playing [Backdoors & Breaches](https://www.blackhillsinfosec.com/projects/backdoorsandbreaches/) with an **AI-powered Incident Master** for solo play.

Backdoors & Breaches is the property of [Black Hills InfoSec](https://www.blackhillsinfosec.com/). It is a great tool for conducting incident response walkthroughs and training seminars.

---

## What's New: AI Solo Mode

This fork adds an **AI Incident Master** that allows you to play Backdoors & Breaches solo! The AI:

- Hides the attack scenario from you (the player)
- Generates contextual clues based on your investigation procedures and dice rolls
- Provides narrative immersion for IR training
- Supports multiple LLM providers (Claude and OpenAI)

---

## Quick Start

### 1. Open the Application

**Option A: Direct File Opening (Simplest)**
1. Navigate to the project directory
2. Open `App/index.html` directly in your web browser

**Option B: Using a Local HTTP Server (Recommended)**
```bash
# Python 3
python -m http.server 8000

# Or Node.js
npx http-server
```
Then navigate to: `http://localhost:8000/App/`

### 2. Enable Solo Mode

1. Click the **"Solo Mode: OFF"** button (top-left area) to enable AI mode
2. The AI chat panel will appear on the right side
3. Scenario cards will be hidden from you

### 3. Configure AI (Optional but Recommended)

For the best experience, configure an LLM API key:

1. Click the **gear icon** in the AI panel header
2. Select your provider (Claude or OpenAI)
3. Enter your API key:
   - **Claude**: Get key from [console.anthropic.com](https://console.anthropic.com/)
   - **OpenAI**: Get key from [platform.openai.com](https://platform.openai.com/)
4. Select your preferred model
5. Click **Save**

> **Note:** The game works without an API key using built-in clues, but the AI-generated clues provide a much richer experience.

### 4. Play!

1. **Select a procedure card** - Click on any procedure to select it for investigation
2. **Roll the dice** - Use the "Roll Dice" button in the Game Progress panel
3. **Read the AI's clue** - The Incident Master will provide clues based on your roll
4. **Make an accusation** - When ready, click "Make Accusation" to guess the attack chain
5. **Win or lose** - Correctly identify all 4 attack cards before running out of turns!

---

## Game Rules (Solo Mode)

- You have **10 turns** to identify the hidden attack chain
- Each turn: Select a procedure → Roll dice → Get a clue
- **Roll results:**
  - 1 (Critical Fail): Misleading information + Inject event
  - 2-10 (Failure): No useful information
  - 11-14 (Partial): Vague hint
  - 15-19 (Success): Clear clue
  - 20 (Critical Success): Detailed evidence + Inject event
- **Established Procedures** get a +3 bonus to rolls
- **Make an accusation** anytime to guess the 4 attack cards
- **Win** by correctly identifying all 4 cards, **Lose** if you run out of turns

---

## Features

### Original Features
- Dice rolling with modifiers
- Card shuffling and random scenario generation
- Multiple card decks (CoreV1, CoreV2.1, CoreV3, ICS/OTv1)
- Inject cards for random events
- Draggable turn counters
- Lightbox card viewer
- DM controls for multiplayer sessions

### AI Solo Mode Features
- AI Incident Master chat panel
- Hidden scenario cards
- Contextual clue generation
- Investigation history tracking
- Accusation system with win/lose conditions
- Support for Claude and OpenAI APIs
- Fallback to built-in clues when no API configured
- Dark SOC-themed UI

---

## API Costs (Estimated)

| Provider | Model | Cost per Game |
|----------|-------|---------------|
| Claude | Sonnet | ~$0.03 |
| Claude | Haiku | ~$0.005 |
| OpenAI | GPT-4o | ~$0.05 |
| OpenAI | GPT-4o-mini | ~$0.01 |

---

## File Structure

```
App/
├── index.html              # Main application
├── css/
│   ├── ai-panel.css        # AI chat panel styles
│   └── soc-theme.css       # Dark SOC theme
├── js/
│   ├── ai-master.js        # Core AI game logic
│   ├── ai-settings.js      # API key management
│   ├── ai-prompts.js       # LLM prompt templates
│   ├── ai-llm-service.js   # LLM API abstraction
│   └── card-metadata.json  # Card detection mappings
├── decks/                  # Card deck images
└── img/                    # UI images and assets
```

---

## Technical Requirements

- Modern web browser (Chrome, Firefox, Safari, Edge)
- No backend server required - runs entirely in browser
- API key stored in browser localStorage (never sent to any server except the LLM provider)

---

## Security Note

Your API key is stored locally in your browser's localStorage and is only sent directly to the Claude/OpenAI API endpoints. It is never transmitted to any other server.

- Only use on trusted personal devices
- Clear your API key when using shared computers
- The application makes direct browser-to-API calls

---

## Credits

### Original Project
- [B&B-Shuffle](https://github.com/p3hndrx/B-B-Shuffle) by p3hndrx
- [Backdoors & Breaches](https://www.blackhillsinfosec.com/projects/backdoorsandbreaches/) by Black Hills InfoSec

### Libraries Used
- [Lightbox2](https://lokeshdhakar.com/projects/lightbox2/) by Lokesh Dhakar
- [jQuery](https://jquery.com/)
- [Google Fonts](https://fonts.google.com/)

### AI Solo Mode
- AI integration and solo mode gameplay mechanics

---

<img src="https://raw.githubusercontent.com/p3hndrx/B-B-Shuffle/Engine-V1/App/img/blackhills-logo.png" width="200px"
     alt="Black Hills InfoSec"
     style="float: left; margin-right: 10px;" />
