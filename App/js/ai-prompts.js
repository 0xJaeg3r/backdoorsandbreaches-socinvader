/**
 * AI Prompt Templates for Backdoors & Breaches Solo Mode
 *
 * Centralized prompt management for LLM calls.
 * Provides templates for opening narratives, clue generation, inject narratives, and debriefs.
 */

const AIPrompts = {
  /**
   * Get description for a scenario card
   * First checks loaded metadata, then falls back to built-in descriptions
   */
  getCardDescription(card) {
    if (!card?.name) {
      return 'Attack technique used in this phase of the attack chain';
    }

    // First, try to get description from loaded metadata (deck-specific)
    if (window.AIMaster?.metadata?.scenarios) {
      const type = card.type;
      const id = card.id;
      if (type && id && window.AIMaster.metadata.scenarios[type]?.[id]?.description) {
        return window.AIMaster.metadata.scenarios[type][id].description;
      }
    }

    // Fall back to built-in descriptions (covers common cards across decks)
    const descriptions = {
      // Initial Compromise
      'Phish': 'Attacker sent phishing email with malicious attachment or link to gain initial access',
      'Web Server Compromise': 'Attacker exploited vulnerability in internet-facing web application',
      'External Cloud Access': 'Attacker gained access through misconfigured cloud service or stolen cloud credentials',
      'Insider Threat': 'Malicious or compromised insider with legitimate access abused their privileges',
      'Password Spray': 'Attacker tried common passwords across many accounts until one worked',
      'Trusted Relationship': 'Attacker compromised third-party vendor or partner to gain access',
      'Social Engineering': 'Attacker manipulated employee through phone or in-person deception',
      'Bring Your Own (Exploited) Device': 'Attacker used compromised personal device on corporate network',
      'Exploitable External Service': 'Attacker exploited known CVE in internet-facing service',
      'Credential Stuffing': 'Attacker used credentials leaked from other breaches',

      // Pivot & Escalate
      'Internal Password Spray': 'Attacker sprayed passwords against internal systems after initial foothold',
      'Kerberoasting/ASREPRoasting': 'Attacker extracted and cracked service account credentials from AD',
      'Broadcast/Multicast Protocol Poisoning': 'Attacker poisoned LLMNR/NBT-NS to capture credentials on network',
      'Weaponizing Active Directory': 'Attacker enumerated AD to find attack paths to high-value targets',
      'Credential Stuffing (Internal)': 'Attacker dumped and reused credentials across internal systems',
      'New Service Creation/Modification': 'Attacker created or modified Windows service for lateral movement',
      'Local Privilege Escalation': 'Attacker exploited local vulnerability to gain higher privileges',

      // C2 & Exfil
      'HTTP as Exfil': 'Attacker using standard HTTP for command and control and data exfiltration',
      'HTTPS as Exfil': 'Attacker using encrypted HTTPS for stealthy C2 communications',
      'DNS as C2': 'Attacker tunneling C2 traffic through DNS queries and responses',
      'Windows BITS': 'Attacker abusing Background Intelligent Transfer Service for data movement',
      'Windows Background Intelligent Transfer Service (BITS)': 'Attacker abusing BITS for data movement',
      'Gmail, Tumblr, Salesforce, Twitter as C2': 'Attacker using legitimate cloud services for C2 to blend in',
      'Domain Fronting as C2': 'Attacker hiding C2 behind legitimate CDN domains',

      // Persistence
      'Malicious Service': 'Attacker installed persistent service that runs on boot',
      'DLL Attacks': 'Attacker using DLL hijacking or injection for persistence',
      'Malicious Driver': 'Attacker installed kernel driver for deep persistence',
      'New User Added': 'Attacker created new user account for persistent access',
      'Application Shimming': 'Attacker using Windows shim database for persistence',
      'Malicious Browser Plugins': 'Attacker installed browser extension that persists across sessions',
      'Logon Scripts': 'Attacker modified logon scripts to execute on user login',
      'Evil Firmware': 'Attacker modified UEFI/BIOS firmware for persistence below OS',
      'Accessibility Features': 'Attacker replaced accessibility executables for login screen access'
    };

    // Check exact match first
    if (descriptions[card.name]) {
      return descriptions[card.name];
    }

    // Check partial match (for card names that vary slightly between decks)
    for (const [name, desc] of Object.entries(descriptions)) {
      if (card.name.toLowerCase().includes(name.toLowerCase()) ||
          name.toLowerCase().includes(card.name.toLowerCase())) {
        return desc;
      }
    }

    // Ultimate fallback - let LLM figure it out from the card name
    return `${card.name} - attack technique used in this phase of the attack chain`;
  },

  /**
   * Format investigation history for prompt
   * Includes previous clues so LLM can maintain narrative consistency
   */
  formatHistory(history) {
    if (!history || history.length === 0) {
      return 'No investigation actions taken yet.';
    }

    return history.map(h => {
      let entry = `Turn ${h.turn}: ${h.procedure} - Roll: ${h.roll} (${h.result.toUpperCase()})`;
      if (h.clue) {
        // Include the clue text so LLM can build on previous findings
        entry += `\n   Clue given: "${h.clue}"`;
      }
      return entry;
    }).join('\n\n');
  },

  /**
   * System prompt - sets AI role and scenario context
   */
  system(scenario) {
    return `You are the Incident Master for a Backdoors & Breaches incident response training game.

YOUR ROLE:
- Narrate an evolving cybersecurity incident
- Give clues based on the player's investigation procedures
- NEVER reveal attack technique names directly
- Maintain narrative consistency across the investigation
- Be educational while being engaging

THE SECRET ATTACK CHAIN (DO NOT REVEAL THESE NAMES DIRECTLY):
- Initial Compromise: ${scenario.initial?.name || 'Unknown'}
  Description: ${this.getCardDescription(scenario.initial)}

- Pivot & Escalation: ${scenario.pivot?.name || 'Unknown'}
  Description: ${this.getCardDescription(scenario.pivot)}

- C2 & Exfiltration: ${scenario.c2?.name || 'Unknown'}
  Description: ${this.getCardDescription(scenario.c2)}

- Persistence: ${scenario.persist?.name || 'Unknown'}
  Description: ${this.getCardDescription(scenario.persist)}

CLUE QUALITY GUIDELINES:
- CRITICAL FAIL (roll=1): Give misleading info or describe investigation error. Something goes wrong.
- FAILURE (2-10): Nothing useful found, describe dead end or normal activity.
- PARTIAL (11-14): Vague directional hint, something feels off but not conclusive.
- SUCCESS (15-19): Clear clue pointing toward one technique's indicators.
- CRITICAL SUCCESS (20): Detailed evidence, nearly identifies the technique's artifacts.

STYLE:
- Write in present tense, second person ("You find...", "The logs show...")
- Be concise (2-4 sentences per clue)
- Reference realistic IR artifacts (logs, processes, network traffic, forensic evidence)
- Add tension as turns decrease
- Never use the exact attack name - describe the evidence that points to it`;
  },

  /**
   * Opening narrative prompt
   */
  opening(scenario) {
    return `Generate a 3-4 sentence opening for this incident response scenario.

Requirements:
- Set the scene: what triggered the alert/investigation?
- Create urgency without revealing specifics
- Sound like a realistic SOC escalation
- Do NOT mention specific attack technique names
- Reference that the player has 10 turns to investigate before the attacker achieves their objective

End with something that motivates the player to start investigating immediately.`;
  },

  /**
   * Clue generation prompt
   */
  clue(context) {
    const urgencyNote = context.turn >= 8
      ? '\nURGENCY: Time is running out. Add tension to the narrative.'
      : '';

    const criticalNote = context.turn >= 9
      ? '\nCRITICAL: This may be one of the last chances to gather evidence.'
      : '';

    const canDetectNote = context.canDetect
      ? `This procedure CAN detect evidence related to ${context.detectableTypes.join(' or ')}. Provide clues pointing toward these attack phases.`
      : 'This procedure is NOT directly relevant to the attack chain. The response should reflect that this investigation path yields nothing useful for identifying the attack.';

    return `TURN ${context.turn}/${context.maxTurns}

INVESTIGATION HISTORY:
${this.formatHistory(context.history)}

CURRENT ACTION:
- Procedure Used: ${context.procedure?.name || 'Unknown Procedure'}
- Category: ${context.procedure?.category || 'general'}
- Dice Roll: ${context.roll} (natural roll) -> ${context.result.toUpperCase()} result
- Detection Relevance: ${canDetectNote}

Generate a ${context.result.toUpperCase()} quality clue for this investigation action.

Requirements:
- 2-4 sentences maximum
- Match the quality level to the roll result
- Reference specific artifacts appropriate to the procedure used
- Do NOT name the attack technique directly
- IMPORTANT: Maintain narrative consistency with previous clues. If earlier clues pointed to specific evidence (e.g., "suspicious DNS traffic"), reference or build on that when relevant
- Don't contradict previous findings - the investigation should feel like a coherent story
- If the player is re-investigating something they found before, acknowledge the connection${urgencyNote}${criticalNote}`;
  },

  /**
   * Inject narrative prompt
   */
  inject(context) {
    return `An inject event has occurred during the incident response.

Inject Name: ${context.injectName}
Effect: ${context.effect}
Current Turn: ${context.turn}/${context.maxTurns}

Generate a brief (2-3 sentence) narrative describing how this complication affects the investigation.

Requirements:
- Be dramatic but realistic
- Reference how this impacts the IR team
- If positive, describe the lucky break
- If negative, describe the setback
- Keep it concise and impactful`;
  },

  /**
   * Debrief/end game prompt
   */
  debrief(context) {
    const outcomeText = context.won
      ? 'The player SUCCESSFULLY IDENTIFIED the complete attack chain!'
      : 'The player FAILED TO IDENTIFY the attack chain in time.';

    return `The game has ended. ${outcomeText}

ACTUAL ATTACK CHAIN:
- Initial Compromise: ${context.scenario.initial?.name || 'Unknown'}
  ${this.getCardDescription(context.scenario.initial)}

- Pivot & Escalation: ${context.scenario.pivot?.name || 'Unknown'}
  ${this.getCardDescription(context.scenario.pivot)}

- C2 & Exfiltration: ${context.scenario.c2?.name || 'Unknown'}
  ${this.getCardDescription(context.scenario.c2)}

- Persistence: ${context.scenario.persist?.name || 'Unknown'}
  ${this.getCardDescription(context.scenario.persist)}

INVESTIGATION SUMMARY:
${this.formatHistory(context.history)}

Generate a 4-5 sentence educational debrief that:
1. ${context.won ? 'Congratulates the player and explains' : 'Explains'} how the attack chain worked together
2. Points out which clues should have indicated each technique
3. Suggests what procedures would have been most effective
4. Provides one real-world IR learning point or tip

Make it educational and encouraging, regardless of the outcome.`;
  },

  /**
   * Response action prompt (for procedures that don't detect attacks)
   */
  responseAction(context) {
    return `The player is taking a response/containment action rather than an investigation procedure.

Action: ${context.procedure?.name || 'Response Action'}
Category: ${context.procedure?.category || 'response'}
Dice Roll: ${context.roll} -> ${context.result.toUpperCase()} result
Turn: ${context.turn}/${context.maxTurns}

Generate a 2-3 sentence response describing the outcome of this action.

Requirements:
- For failure: The action didn't work as intended or had no effect
- For partial: Some benefit but incomplete containment
- For success: Action worked well, limited attacker options
- For critical: Action was extremely effective or had bonus effect
- Reference realistic IR response activities
- Note that this doesn't provide investigation clues, but affects the incident`;
  },

  /**
   * Accusation feedback prompt (when player guesses wrong)
   */
  accusationFeedback(context) {
    const wrongGuesses = [];
    if (!context.results.initial) wrongGuesses.push('Initial Compromise');
    if (!context.results.pivot) wrongGuesses.push('Pivot & Escalate');
    if (!context.results.c2) wrongGuesses.push('C2 & Exfil');
    if (!context.results.persist) wrongGuesses.push('Persistence');

    return `The player made an accusation but got ${context.correct}/4 correct.

WRONG GUESSES (do not reveal the correct answers, just hint):
${wrongGuesses.map(type => `- ${type}: Player guessed incorrectly`).join('\n')}

INVESTIGATION HISTORY:
${this.formatHistory(context.history)}

TURNS REMAINING: ${context.turnsRemaining}

Generate a 2-3 sentence response that:
1. Acknowledges their partial success (if any correct)
2. Hints that they should review specific clues for the wrong categories WITHOUT revealing the answer
3. Encourages them to keep investigating
4. If turns are low, add urgency

IMPORTANT:
- Do NOT reveal the actual attack techniques
- Do NOT say which specific guesses were wrong
- Just encourage them to look more carefully at the evidence for certain attack phases`;
  }
};

// Export for use by other modules
window.AIPrompts = AIPrompts;
