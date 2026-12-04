# Group Chat Unwrapped 2026

**[Live Showcase & Agent Setup Page →](https://www.barronroth.com/group-chat-wrapped-2026/)**

Turn a full year of your macOS **iMessage** or **WhatsApp (`wacli`)** group chat into a season finale you can click through, interrogate with follow-up questions, and paste straight back into the chat as **1080×1920 (9:16)** PNG cards.

Runs 100% locally on your Mac. Reads `~/Library/Messages/chat.db` (iMessage), `~/.wacli/wacli.db` (WhatsApp via `wacli`), and macOS Contacts strictly **read-only**, computes deterministic 2026 forensics locally, reads the full transcript once on **Gemini 4 Neon** (Single-Pass, medium thinking), and hydrates every quoted receipt verbatim by `msg_id` from SQLite so nothing is ever fabricated.

<p align="center">
  <img src="./docs/screenshots/demo-opener.png" alt="Group Chat Unwrapped 2026 — iMessage Native Opener (Demo Mode)" width="100%" />
</p>

| Biggest Switch-Ups | Wildest Stories of 2026 |
| :---: | :---: |
| <img src="./docs/screenshots/demo-switchups.png" alt="Biggest Switch-Ups slide in iMessage Native (Demo Mode)" width="100%" /> | <img src="./docs/screenshots/demo-stories.png" alt="Wildest Stories of 2026 slide in iMessage Native (Demo Mode)" width="100%" /> |

*All screenshots above come from the built-in synthetic Demo Chat (**Court Time (0 Games Played)**) — zero personal data.*

## What's Inside

- **Authentic macOS iMessage Native (`/imessage`)** — Native San Francisco typography, real macOS Contact photos with First + Last initials fallback, strict Apple Messages bubble ownership (blue right-aligned strictly for your own texts, gray left-aligned for everyone else), manual linear slide pacing (`←` / `→` / `Space`), and full uncropped **Most-Reacted Photos** curated from your `.heic` / `.jpg` attachments.
- **Wildest Stories of 2026** — Surfaces the top 2–3 real-life stories that actually happened to people in your chat this year, backed by sequential verbatim message receipts and tapbacks.
- **Biggest Switch-Ups** — Pairs receipts days or months apart where someone contradicted themselves in public, complete with day-count stamps and deadpan forensic verdicts.
- **Ask Chat (Stateful Multi-Turn Q&A)** — Click **Ask Chat** on any slide to keep interrogating the full 2026 transcript (`"Who flaked the most?"`, `"What happened in May?"`). Powered by `gemini-4-neon` with `previous_interaction_id` so follow-ups reuse your chat's live session.
- **1080×1920 (9:16) `Cmd+V` Shareout Cards** — Copy any slide or individual cast roast card directly to your clipboard (`Cmd+V` straight into Apple Messages), download individual PNGs, or export the entire season as a `.zip` from the Finale Gallery.
- **Optional Alternate Visual Themes** — Compare **Editorial (`/editorial`)** and **Zine / Scrapbook (`/zine`)** against the exact same cached 2026 deck at any time.

### Deterministic iMessage Forensics

Before the model writes a single headline, `server/forensics.ts` computes exact numbers directly from `chat.db` (including modern macOS binary `attributedBody` decoding, Sequoia custom emoji tapbacks, and on-demand `.heic` → `.jpg` conversion via `sips`):

- Unsent and panicked edited texts per member
- Unwatched link & Reel spammer rates (cross-checked against 15-minute reply/tapback silence)
- Sleep-adjusted daytime conversation killers (excluding 11 PM–7 AM overnight gaps)
- Longest unbroken solo monologue, 3 AM demon, secret 1-on-1 rallies, and reply latency
- Full tapback matrix (laughs per 100 texts, lowest reaction rate, lopsided hearts)
- Top volume spike days, signature catchphrases, voice note counts, and 7×24 activity heatmaps

All raw numbers remain inspectable in the **Receipts & Stats** drawer on the Finale screen.

---

## Fastest Setup: Use Antigravity — Zero API Key Needed (or others)

The repo ships with a built-in Antigravity workspace skill ([`.agents/skills/group-chat-unwrapped/SKILL.md`](./.agents/skills/group-chat-unwrapped/SKILL.md)) that lets **Antigravity** read your local forensics, transcript, and top photos directly inside your session, hydrate 100% verbatim receipts from SQLite (`npm run agent:prepare` → `npm run agent:hydrate`), and launch the interactive web deck — **with zero Gemini API key required**.

Paste this prompt into **Antigravity** (or other coding agents) on your Mac:

```text
Clone https://github.com/barronlroth/group-chat-wrapped-2026, use the bundled group-chat-unwrapped skill (and AGENTS.md) to set it up locally on my Mac, list my 2026 iMessage/WhatsApp group chats, unwrap the one I pick with zero API key required, and open it in my browser.
```

> **How it works under the hood:** `npm run agent:list` → `npm run agent:prepare -- <chatId>` (exports deterministic forensics, numbered transcript, schema, and converted top-photo JPEGs to `.cache/agent/`) → Antigravity reads the transcript & inspects the photos directly → `npm run agent:hydrate -- <chatId>` hydrates verbatim SQLite receipts into `.cache/wrapped/` and opens `http://localhost:4310/imessage?chat=<chatId>`. Follow-up questions work right inside your Antigravity thread too!

---

## Manual Quick Start (3 Steps)

### Prerequisites
- **macOS** with Apple Messages (`~/Library/Messages/chat.db`) and/or **WhatsApp** synced locally via [`wacli`](https://wacli.sh) (`~/.wacli/wacli.db`)
- **Node.js 22+** (uses built-in `node:sqlite`)

### 1. Clone & Install

```bash
git clone https://github.com/barronlroth/group-chat-wrapped-2026.git
cd group-chat-wrapped-2026
npm install
```

### 2. Connect Your Chats (iMessage, WhatsApp, or Both)

- **For iMessage:** Open **System Settings → Privacy & Security → Full Disk Access**, enable your terminal/agent host app (Antigravity, Terminal, iTerm, Ghostty, or Warp), and restart if macOS prompts.
- **For WhatsApp (no Full Disk Access needed):** Install [`wacli`](https://wacli.sh) and sync your local history once:
  ```bash
  brew install steipete/tap/wacli
  wacli auth
  wacli sync --once
  ```
  Group Chat Unwrapped reads `~/.wacli/wacli.db` directly read-only (reactions, edits, unsent texts, replies, and on-demand photo downloads via `wacli media download`) and merges WhatsApp group chats right alongside iMessage in the Picker with an **All / iMessage / WhatsApp** filter and one-click **Sync WhatsApp** button.

> Want to try it immediately with zero permissions or API key? Skip straight to Step 3 and click **iMessage Demo** on the **Court Time (0 Games Played)** Demo Fixture bar.

### 3. Launch

```bash
# Development mode (hot reload — opens at http://localhost:5173)
npm run dev

# Or production single-server build (serves on http://localhost:4310)
npm run build && npm start
# (Shortcut: npm run wrapped)
```

Pick any 2026 group chat, optionally add names for unresolved phone numbers/emails in the Cast Directory, and launch **iMessage Native**.

---

## Optional: Standalone API Key Setup (for In-Browser Generation & Ask Chat)

> **Using Antigravity?** Skip this section — the bundled [`group-chat-unwrapped`](./.agents/skills/group-chat-unwrapped/SKILL.md) skill runs end-to-end with **no API key**.
>
> **Want one-click generation & Ask Chat directly inside the browser?** Google AI Pro (**$10/mo**) and Google AI Ultra (**$40–$100/mo**) plans include free monthly Gemini API credits — follow the [step-by-step guide to claim your credits in Google AI Studio](https://aistudio.google.com/learn/claim-google-ai-plan-credits-in-ai-studio) and connect via either path below:

### Option 1: Use the `gemini-api` CLI (Recommended — Zero Extra Setup)
If you already use Google's `gemini-api` CLI, you don't need to copy or paste anything into the app:

```bash
gemini-api configure --api-key "YOUR_KEY"
```

Group Chat Unwrapped automatically detects your saved key from **macOS Keychain** (`gemini-api`) or `~/.config/gemini-api/config.yaml` and shows a green **`Gemini · Keychain (gemini-api)`** badge in the header.

### Option 2: No CLI Needed — Paste in App UI or `.env.local`
1. Create an API key in [Google AI Studio](https://aistudio.google.com/).
2. Start the app (`npm run dev` or `npm start`) and paste your key directly into the **Gemini API Key Setup** panel in the UI. It saves locally to gitignored `.env.local` (`GEMINI_API_KEY=...`).
3. Alternatively, export `GEMINI_API_KEY` in your shell before starting the server.

**Key resolution order:** `GEMINI_API_KEY` / `GOOGLE_API_KEY` env var → `.env.local` → `.env` → macOS Keychain (`gemini-api`) → `~/.config/gemini-api/config.yaml`.

---

## Cost Breakdown

*Benchmark based on an active year-long group chat of **~15,000 texts total (~45 texts/day)** (smaller chats around **~6,500 texts / ~20 texts/day** land toward the low end).*

| Action | Typical Cost | Notes |
| :--- | :--- | :--- |
| **Unwrap via Antigravity Skill** | **$0 extra API spend** | Uses your active Antigravity session directly via `agent:prepare` + `agent:hydrate` — no Gemini API key needed. |
| **Generate 1 Group Chat Unwrapped (API mode)** | **~$0.40 – $0.70** | Full 2026 transcript (~15,000 texts total / ~45 texts/day) read once on `gemini-4-neon` (Single-Pass, medium thinking) + Vision photo curation. Easily covered by free Google AI Pro ($10/mo) or Ultra ($40–$100/mo) monthly API credits. |
| **Re-watch, switch themes, export 9:16 PNGs** | **$0.00** | Cached locally in `.cache/wrapped/`. Re-opening or exporting cards never hits the API again unless you click Refresh. |
| **Ask Chat follow-up questions** | **Pennies / question** | Reuses the stored `previous_interaction_id` session with implicit context caching instead of re-uploading the transcript. |
| **Demo Mode (`Court Time`)** | **$0.00** | Runs 100% offline with synthetic fixture data. |

---

## Share Interactive Deck With Your Group (Optional Private Link)

In addition to copying/exporting 9:16 PNG cards from the Finale Gallery, you can pack any cached deck into a standalone static site (with contact avatars and curated photos inlined, and local-only controls hidden) or publish it to a private [Spacefast](https://spacefast.com/) Space with a read-only viewer link your friends can open on their phones without an account:

```bash
# Export a self-contained static bundle locally to .cache/share/
npm run share:bundle -- <chatId>

# Or publish directly to a private Spacefast Space + scoped viewer link (requires `spacefast login`)
npm run share:spacefast -- <chatId> --expires 7d
```

You can also click **Share Private Link** in the Finale Export Gallery once the Spacefast CLI is installed and signed in.

---

## A/B Pipeline Eval

Compare the default **`single-pass`** pipeline (`gemini-4-neon` medium thinking + stateful Ask Chat session) against the optional **`writers-room`** 2-pass pipeline (`gemini-4-hydrogen` receipt scout → `gemini-4-neon` comedy editor) directly on one of your 2026 group chats:

```bash
npm run eval -- "Your Group Chat Name"
```

Saves both JSON decks to `.cache/eval/` and prints a side-by-side table of latency, slide selection, verbatim SQLite hydration accuracy, headlines, and sample verdicts.

---

## Privacy & Local Storage

- `~/Library/Messages/chat.db`, `~/.wacli/wacli.db`, and `AddressBook-v22.abcddb` are opened strictly **read-only** (`{ readOnly: true }`) on your Mac — nothing is ever written to Apple Messages, WhatsApp, or Contacts.
- Your API key (`.env.local`), cached decks (`.cache/wrapped/`), Ask Chat session pointers (`.cache/sessions/`), nicknames (`.cache/nicknames.json`), and converted JPEG attachments (`.cache/media/`) live strictly inside gitignored local files.
- When generating a live Unwrapped deck or asking a follow-up question in **Ask Chat**, your resolved 2026 transcript, forensic summary, and top-reacted photos are sent directly from your Mac to the Gemini API using your own API key. (Single-Pass sets `store: true` solely to support multi-turn **Ask Chat** via `previous_interaction_id`; Writers' Room uses `store: false`.)

## License

[MIT](./LICENSE)
