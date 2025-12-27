# Adding Custom Cards to Backdoors & Breaches AI Solo Mode

This guide explains how to add new cards, create custom decks, or modify existing decks for use with the AI Solo Mode.

---

## Table of Contents

1. [Understanding the File Structure](#1-understanding-the-file-structure)
2. [Adding Cards to an Existing Deck](#2-adding-cards-to-an-existing-deck)
3. [Creating a New Deck](#3-creating-a-new-deck)
4. [Generating AI Metadata](#4-generating-ai-metadata)
5. [Manual Metadata Creation](#5-manual-metadata-creation)
6. [Testing Your Changes](#6-testing-your-changes)

---

## 1. Understanding the File Structure

Each deck consists of two main files:

```
App/decks/YourDeck/
├── carddb.json          # Card definitions (required)
├── card-metadata.json   # AI clue hints (optional but recommended)
└── *.png                # Card images
```

### carddb.json (Required)

This file defines all cards in the deck. The game reads this file to know what cards exist.

```json
{
  "title": "Your Deck Name",
  "revdate": "2024-01-01",
  "data": [
    {
      "name": "Card Name",
      "image": "decks/YourDeck/card-image.png",
      "type": "initial",
      "id": "001",
      "details": "<a href='https://example.com'>Reference Link</a>"
    }
  ],
  "red": "img/bb-back-init.png",
  "yellow": "img/bb-back-pivot.png",
  "brown": "img/bb-back-c2.png",
  "purple": "img/bb-back-persist.png",
  "grey": "img/bb-back-inject.png"
}
```

### card-metadata.json (Optional)

This file provides AI-specific data for clue generation. Without it, the AI will still work but with generic clues.

```json
{
  "version": "1.0",
  "procedures": {
    "033": {
      "id": "server_analysis",
      "name": "Server Analysis",
      "category": "endpoint",
      "detects": ["pivot", "persist", "c2"]
    }
  },
  "scenarios": {
    "initial": {
      "001": {
        "name": "Phish",
        "description": "Attacker used phishing to gain initial access",
        "clueHints": {
          "strong": ["Email logs show malicious attachment opened..."],
          "partial": ["Suspicious email activity detected..."],
          "weak": ["Some email traffic observed..."]
        }
      }
    }
  }
}
```

---

## 2. Adding Cards to an Existing Deck

### Step 1: Create the Card Image

1. Create a PNG image for your card (recommended: 375x525 pixels)
2. Save it in the deck's folder: `App/decks/DeckName/your-card.png`

### Step 2: Add to carddb.json

Open the deck's `carddb.json` and add your card to the `data` array:

```json
{
  "name": "Your New Attack",
  "image": "decks/DeckName/your-card.png",
  "type": "initial",
  "id": "011",
  "details": "<a href='https://attack.mitre.org/...'>MITRE ATT&CK Reference</a>"
}
```

**Card Types:**
| Type | Description |
|------|-------------|
| `initial` | Initial Compromise cards (red) |
| `pivot` | Pivot & Escalate cards (yellow) |
| `c2` | C2 & Exfil cards (brown) |
| `persist` | Persistence cards (purple) |
| `procedure` | Investigation procedure cards (blue) |
| `inject` | Inject event cards (grey) |

**ID Guidelines:**
- Initial Compromise: 001-010
- Pivot & Escalate: 011-020
- Persistence: 018-026
- C2 & Exfil: 027-032
- Procedures: 033-053
- Injects: 044-052

### Step 3: Update AI Metadata (Optional but Recommended)

If the deck has a `card-metadata.json`, add your card's AI data:

For **scenario cards** (initial, pivot, c2, persist):
```json
"scenarios": {
  "initial": {
    "011": {
      "name": "Your New Attack",
      "description": "Brief description of the attack technique",
      "clueHints": {
        "strong": [
          "Specific forensic evidence pointing to this attack",
          "Another detailed clue with artifacts"
        ],
        "partial": [
          "Vague hint that something is wrong",
          "Anomaly that could indicate this attack"
        ],
        "weak": [
          "Very ambiguous observation",
          "Could be normal, could be malicious"
        ]
      }
    }
  }
}
```

For **procedure cards**:
```json
"procedures": {
  "054": {
    "id": "your_procedure",
    "name": "Your Procedure Name",
    "category": "endpoint",
    "detects": ["initial", "pivot"]
  }
}
```

**Procedure Categories:**
- `logs` - Log analysis (SIEM, firewall logs)
- `network` - Network traffic analysis
- `endpoint` - Endpoint/host analysis
- `forensics` - Deep forensic analysis
- `behavior` - Behavioral analytics
- `deception` - Honeypots, deception tech
- `containment` - Isolation, response actions
- `management` - Crisis management, coordination

---

## 3. Creating a New Deck

### Step 1: Create the Deck Folder

```
App/decks/MyNewDeck/
```

### Step 2: Create carddb.json

Create `App/decks/MyNewDeck/carddb.json`:

```json
{
  "title": "My New Deck",
  "revdate": "2024-01-01",
  "link": "",
  "data": [
    {
      "name": "Spear Phishing",
      "image": "decks/MyNewDeck/IC-1.png",
      "type": "initial",
      "id": "001"
    },
    {
      "name": "Pass the Hash",
      "image": "decks/MyNewDeck/PE-1.png",
      "type": "pivot",
      "id": "011"
    }
  ],
  "red": "img/bb-back-init.png",
  "yellow": "img/bb-back-pivot.png",
  "brown": "img/bb-back-c2.png",
  "purple": "img/bb-back-persist.png",
  "grey": "img/bb-back-inject.png",
  "green": "",
  "logo": ""
}
```

### Step 3: Add Card Images

Add PNG images for each card referenced in carddb.json.

### Step 4: Register the Deck

Add your deck to `App/index.html` in the deck selector:

```html
<input type="radio" id="mynewdeck" name="deck" value="MyNewDeck">
<label for="mynewdeck">My New Deck</label><br>
```

Update `App/js/ai-master.js` to map your deck:

```javascript
const deckFolderMap = {
  'CoreV1': 'CoreV1',
  'CoreV21': 'CoreV2.1',
  'ICSOT': 'ICS-OT',
  'MyNewDeck': 'MyNewDeck'  // Add this line
};
```

### Step 5: Generate AI Metadata

See next section.

---

## 4. Generating AI Metadata

The easiest way to create AI metadata is using the built-in generator tool.

### Using the Generator Tool

1. Open `App/tools/generate-metadata.html` in your browser
2. Enter your API key (Claude or OpenAI)
3. Select your deck or upload a custom carddb.json
4. Click "Generate Metadata"
5. Download the generated `card-metadata.json`
6. Save it to your deck folder: `App/decks/YourDeck/card-metadata.json`

### What the Generator Creates

For each **procedure card**, it generates:
- Detection category (logs, network, endpoint, etc.)
- Which attack phases it can detect (initial, pivot, c2, persist)

For each **scenario card**, it generates:
- Brief description of the attack
- Strong clues (clear forensic evidence)
- Partial clues (hints that something is wrong)
- Weak clues (ambiguous observations)

### API Cost Estimate

- Claude Sonnet: ~$0.15-0.25 per deck
- Claude Haiku: ~$0.03-0.05 per deck
- GPT-4o: ~$0.20-0.40 per deck
- GPT-4o-mini: ~$0.02-0.05 per deck

---

## 5. Manual Metadata Creation

If you prefer to create metadata manually or want to customize the generated output:

### Procedure Card Metadata

```json
"033": {
  "id": "server_analysis",
  "name": "Server Analysis",
  "category": "endpoint",
  "detects": ["pivot", "persist", "c2"]
}
```

**Deciding what a procedure detects:**

| Procedure Type | Typically Detects |
|----------------|-------------------|
| SIEM/Log Analysis | All phases |
| Network Analysis | initial (external), pivot, c2 |
| Endpoint Analysis | pivot, persist, c2 |
| Memory Analysis | pivot, persist, c2 |
| Firewall Review | initial, c2 |
| Behavior Analytics | initial, pivot |
| Response Actions | Nothing (empty array) |

### Scenario Card Metadata

```json
"001": {
  "name": "Phish",
  "description": "Attacker sent phishing email to gain initial access",
  "clueHints": {
    "strong": [
      "Email logs show a message with a malicious attachment was opened by user jsmith@corp.com at 14:32. The attachment 'Invoice_2024.xlsm' contained macros that executed PowerShell.",
      "Endpoint telemetry shows WINWORD.EXE spawning powershell.exe with encoded command immediately after the user opened an email attachment."
    ],
    "partial": [
      "Suspicious email activity detected around the incident timeframe. Several users received messages from an external sender with attachments.",
      "Some Office documents were opened with macros enabled in the past 24 hours. This warrants further investigation."
    ],
    "weak": [
      "Email gateway processed higher than normal volume of messages with attachments yesterday.",
      "Some users reported receiving unusual emails but didn't click on anything suspicious."
    ]
  }
}
```

**Writing Good Clues:**

| Clue Type | Description | Example |
|-----------|-------------|---------|
| Strong | Specific artifacts, IPs, file paths, timestamps | "Process explorer.exe (PID 4532) loaded unsigned DLL from C:\Users\Public\malware.dll" |
| Partial | Indicates anomaly but not conclusive | "Unusual DLL loading activity detected on several workstations" |
| Weak | Very vague, could be normal | "Some systems showing slightly elevated process activity" |

**Important:** Never mention the attack technique name in the clues! The player must deduce it.

---

## 6. Testing Your Changes

### Test the Deck Loads

1. Open `App/index.html`
2. Click "Choose Deck"
3. Select your deck
4. Verify cards appear correctly

### Test Solo Mode

1. Click "Solo Mode: ON"
2. Verify the scenario cards are hidden
3. Select a procedure card
4. Roll the dice
5. Verify a clue appears

### Test with API (if metadata exists)

1. Click "Settings" in the AI panel
2. Enter your API key
3. Test connection
4. Play a few turns
5. Verify LLM-generated clues are contextual

### Common Issues

| Issue | Solution |
|-------|----------|
| Cards don't appear | Check image paths in carddb.json |
| Deck not in selector | Add to index.html deck selector |
| AI uses generic clues | Create/check card-metadata.json |
| Procedure doesn't detect attacks | Check "detects" array in metadata |
| Wrong clues for card | Verify card ID matches in metadata |

---

## Quick Reference

### Minimum Files for a New Deck
```
App/decks/MyDeck/
├── carddb.json       # Required
└── *.png             # Card images
```

### Full AI Support
```
App/decks/MyDeck/
├── carddb.json       # Card definitions
├── card-metadata.json # AI clue hints
└── *.png             # Card images
```

### Card ID Ranges (Convention)
| Type | ID Range |
|------|----------|
| Initial Compromise | 001-010 |
| Pivot & Escalate | 011-017 |
| Persistence | 018-026 |
| C2 & Exfil | 027-032 |
| Procedures | 033-053 |
| Injects | 044-052 |

---

## Need Help?

- Check existing decks for examples: `App/decks/CoreV2.1/`
- Use the metadata generator: `App/tools/generate-metadata.html`
- The AI will work without metadata, just with less specific clues
