# Backdoors & Breaches - AI Solo Mode Gameplay Guide

## Quick Start

1. Open `App/index.html` in your browser
2. Click **"Solo Mode: OFF"** button to turn it ON
3. The AI Incident Master panel appears on the right
4. An opening narrative sets the scene
5. Investigate by selecting procedures and rolling dice
6. Make an accusation when you think you know the attack chain

---

## Game Setup

When you enable Solo Mode, the game automatically:

1. **Shuffles and hides 4 scenario cards** (you can't see them):
   - Initial Compromise (how attacker got in)
   - Pivot & Escalate (how they moved/elevated)
   - C2 & Exfil (how they communicate/steal data)
   - Persistence (how they maintain access)

2. **Deals 10 procedure cards** (visible to you):
   - 4 Established Procedures (top row)
   - 6 Other Procedures (bottom row)

3. **Sets turn counter to 10** (you have 10 investigation actions)

---

## How to Play

### Step 1: Read the Opening Narrative

The AI presents a scenario like:
> *"ALERT: Your SOC team escalates at 3:47 AM. Multiple endpoints are exhibiting unusual behavior..."*

This sets the stage but doesn't reveal the attack.

### Step 2: Select a Procedure Card

Click on any procedure card to select it. You'll see:
- Red outline on the selected card
- Chat message: "Selected: [Procedure Name]"

**Procedure Types:**

| Procedure | Best For Detecting |
|-----------|-------------------|
| SIEM Log Analysis | All attack phases |
| Firewall Log Review | Initial access, C2 |
| Network Threat Hunting | Pivot, C2 |
| Endpoint Analysis | Pivot, Persist, C2 |
| Memory Analysis | Pivot, Persist, C2 |
| Endpoint Security Protection | Initial, Persist |
| UEBA | Initial, Pivot |
| Server Analysis | Pivot, Persist, C2 |
| Cyber Deception | Pivot, Persist |
| Isolation | Response action (no clues) |
| Crisis Management | Response action (no clues) |

### Step 3: Roll the Dice

Click **"Roll Dice"** or **"Roll Dice (+3)"** for established procedures.

**Roll Results:**

| Roll | Result | What Happens |
|------|--------|--------------|
| 1 | Critical Fail | Red herring or investigation error + INJECT |
| 2-10 | Failure | No useful information found |
| 11-14 | Partial Success | Vague directional hint |
| 15-19 | Success | Clear clue about one attack technique |
| 20 | Critical Success | Detailed clue + INJECT |

### Step 4: Analyze the Clue

The AI gives you a clue based on:
- Which procedure you selected
- What it can detect
- The quality of your roll
- The actual hidden scenario

**Example clues for "DNS as C2":**

- **Success**: *"TXT record queries with base64 encoded data to external domain detected"*
- **Partial**: *"Unusual DNS query patterns detected"*
- **Failure**: *"DNS traffic looks mostly normal"*

### Step 5: Repeat Until Ready

Continue selecting procedures and rolling until you either:
- Think you know the attack chain → Make Accusation
- Run out of turns (10 actions)

---

## Making an Accusation

Click **"Make Accusation"** to guess the attack chain.

You'll select from dropdowns:
- Initial Compromise (10 options)
- Pivot & Escalate (7 options)
- C2 & Exfil (6 options)
- Persistence (9 options)

**Results:**
- **4/4 Correct**: You win! Case closed.
- **Partial**: Shows which you got right/wrong, game continues
- **0/4**: Keep investigating...

---

## Example Full Game

### Setup (Hidden from Player)
```
Initial Compromise: Exploitable External Service (ID: 009)
Pivot & Escalate:   Internal Password Spray (ID: 011)
C2 & Exfil:         DNS as C2 (ID: 029)
Persistence:        Application Shimming (ID: 022)
```

### Turn 1
- **Select**: SIEM Log Analysis
- **Roll**: 15 (Success)
- **Clue**: *"Authentication logs show failed authentication across many accounts from single host"*
- **Thinking**: Hmm, password spray? That's a pivot technique...

### Turn 2
- **Select**: Firewall Log Review
- **Roll**: 18 (Success)
- **Clue**: *"Exploit traffic pattern matches known vulnerability in external service"*
- **Thinking**: External service exploit for initial access!

### Turn 3
- **Select**: Network Threat Hunting
- **Roll**: 12 (Partial)
- **Clue**: *"Unusual DNS query patterns detected"*
- **Thinking**: Something with DNS... C2 maybe?

### Turn 4
- **Select**: Network Threat Hunting (again)
- **Roll**: 19 (Success)
- **Clue**: *"TXT record queries with base64 encoded data to external domain"*
- **Thinking**: Definitely DNS tunneling for C2!

### Turn 5
- **Select**: Endpoint Analysis
- **Roll**: 7 (Failure)
- **Clue**: *"The relevant systems weren't being monitored during the incident window"*
- **Thinking**: Bad luck, try again...

### Turn 6
- **Select**: Memory Analysis
- **Roll**: 16 (Success)
- **Clue**: *"Shim configuration persisting attacker payload detected"*
- **Thinking**: Application shimming for persistence!

### Turn 7 - Make Accusation!

Based on clues:
- Initial: **Exploitable External Service** (firewall showed exploit traffic)
- Pivot: **Internal Password Spray** (SIEM showed auth failures from single host)
- C2: **DNS as C2** (network hunting found DNS tunneling)
- Persist: **Application Shimming** (memory analysis found shim payload)

**Result: 4/4 - YOU WIN!**

---

## Clue Reference by Attack Type

### Initial Compromise Clues

| Attack | Strong Clue Keywords |
|--------|---------------------|
| Phish | Email, macro, attachment, Office document |
| Web Server Compromise | SQL injection, webshell, WAF, POST requests |
| External Cloud Access | Cloud audit, OAuth, API tokens, geographic |
| Insider Threat | Authorized user, personal devices, after-hours |
| Password Spray | Failed authentication, account lockouts, same password |
| Trusted Relationship | Third-party, vendor, partner, contractor |
| Social Engineering | Help desk, phone call, password reset |
| BYOD | Unmanaged device, personal device, NAC bypass |
| Exploitable External Service | CVE, vulnerability, exploit traffic, external service |
| Credential Stuffing | Breach database, botnet IP, credential pairs |

### Pivot & Escalate Clues

| Attack | Strong Clue Keywords |
|--------|---------------------|
| Internal Password Spray | Domain controller, single host, service account |
| Kerberoasting | TGS requests, SPN, Kerberos tickets, AS-REP |
| Broadcast Protocol Poisoning | LLMNR, NBT-NS, ARP spoofing, Responder |
| Weaponizing AD | BloodHound, LDAP queries, AD enumeration |
| Credential Stuffing (Internal) | Mimikatz, LSASS, credential dumping |
| New Service Creation | Windows service, command line, service binary |
| Local Privilege Escalation | SYSTEM privileges, token manipulation |

### C2 & Exfil Clues

| Attack | Strong Clue Keywords |
|--------|---------------------|
| HTTP as Exfil | HTTP beacons, encoded URI, POST requests |
| HTTPS as Exfil | Recently registered domain, self-signed cert, JA3 hash |
| DNS as C2 | TXT record, base64, DNS tunneling, long queries |
| Windows BITS | BITS job, background transfer |
| Social Media C2 | Gmail, Twitter, Tumblr, social media API |
| Domain Fronting | CDN, Host header, SNI mismatch |

### Persistence Clues

| Attack | Strong Clue Keywords |
|--------|---------------------|
| Malicious Service | Encoded PowerShell, temp directory, autostart |
| DLL Attacks | DLL hijacking, unsigned DLL, DLL injection |
| Malicious Driver | Kernel driver, rootkit, unsigned driver |
| New User Added | Local admin, privileged group, no HR record |
| Application Shimming | Shim database, compatibility shim |
| Malicious Browser Plugins | Browser extension, excessive permissions |
| Logon Scripts | Logon script, GPO modification |
| Evil Firmware | UEFI, BIOS, bootkit, firmware hash |
| Accessibility Features | Sticky Keys, IFEO debugger, login screen |

---

## Tips for Success

1. **Match procedures to attack phases**
   - Use network tools (Firewall, RITA) for C2
   - Use endpoint tools for persistence
   - Use SIEM/UEBA for initial compromise

2. **Build on partial clues**
   - Partial success gives direction
   - Roll the same procedure again for more detail

3. **Watch for keywords**
   - Clues contain hints about specific techniques
   - Cross-reference with the clue table above

4. **Don't waste turns on response actions**
   - Isolation and Crisis Management don't give clues
   - Use them strategically if you need to "contain" while thinking

5. **Make educated guesses**
   - You don't need 100% certainty
   - Accusation shows partial results so you can refine

---

## Debugging

If clues seem wrong, check browser console (F12) for:
```
[AIMaster] Parsed initial card: ID=009, Name=Exploitable External Service
[AIMaster] Procedure can detect: ["initial", "pivot", "persist", "c2"]
```

This confirms what scenario is hidden and what your procedure can find.

---

## Coming Soon: LLM Integration

The current prototype uses hardcoded clues. Future version will connect to Claude API for:
- Dynamic narrative generation
- Context-aware clues based on investigation history
- More realistic IR scenario storytelling
- Debrief and learning points after each game
