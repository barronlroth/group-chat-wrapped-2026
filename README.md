# Group Chat Wrapped 2026

Turn a year of your macOS iMessage group chat into a Spotify Wrapped-style season finale — tabloid headlines up top, ice-cold deadpan forensic receipts underneath, and one-click **1080×1920 (9:16)** PNG cards ready to paste (`Cmd+V`) straight back into the chat.

Runs 100% locally on your Mac. Reads `~/Library/Messages/chat.db` read-only, computes exhaustive deterministic iMessage forensics, pairs them with full-year Gemini Interactions API analysis and Multimodal Vision photo curation, and hydrates every single quoted receipt verbatim by `msg_id` from SQLite so nothing is ever fabricated.

## Three Interactive Visual Worlds

Compare all three aesthetics live against the exact same cached Wrapped data (or try the built-in synthetic Demo Chat, **The Delusion Council**, with zero permissions required):

- **`/editorial`** — *Spotify Wrapped Editorial*: drenched per-slide color-blocked worlds, oversized kinetic `Archivo Black` display typography, geometric backdrops, and bold 9:16 editorial posters.
- **`/imessage`** — *Unhinged iMessage Native*: authentic Apple Messages daylight/midnight bubbles with curved SVG tails, `•••` typing-indicator suspense reveals, dashed unsent ghost bubbles, and iOS Contact-Poster 9:16 roast cards.
- **`/zine`** — *Nostalgic Zine / Scrapbook*: rotating risograph/newsprint/manila/xerox paper stocks, tilted Polaroid frames with masking tape, highlighter swipes, and rubber-stamp verdicts.

Each aesthetic includes a bespoke bundled **Lyria 3.5** instrumental soundtrack (`public/audio/`) plus layered Web Audio reveal SFX (with a mute toggle).

## Deterministic iMessage Forensics

Before the LLM writes a single word, `server/forensics.ts` extracts and computes exact numbers directly from `chat.db` (including modern macOS binary `attributedBody` decoding and `.heic` → `.jpg` attachment conversion via `sips`):

- **The Cowardice Ledger (`date_retracted` & `date_edited`)** — unsent messages and panicked edits per member
- **Unwatched Link & Reel Spammer** — domain breakdown (`instagram.com`, `tiktok.com`, `x.com`, `open.spotify.com`, `airbnb.com`) cross-checked against 15-minute reply/tapback silence
- **Sleep-Adjusted Daytime Room Killer** — messages followed by ≥6 hours of silence excluding 11 PM–7 AM overnight gaps
- **Longest Unbroken Solo Monologue** — max consecutive unanswered messages and duration
- **Tapback Matrix (including Sequoia custom emoji tapbacks)** — Comedian Efficiency (Laughs per 100 texts), Screaming Into the Void (lowest reaction rate), Secret Hater, and lopsided Heart ratios
- **One-Word Reply Merchant vs. Essay Writer** — percentage of ≤2-word replies vs. average word count
- **Chronically Online vs. The Ghost** — median reply latency, longest silent disappearance in days, and comeback receipt
- **3 AM Demon, Secret 1-on-1 Detector, TF-IDF Signature Words, ALL-CAPS Rage, Voice Note Counts, and Top 5 Z-Score Spike Days**

All raw numbers remain inspectable in the collapsible **Receipts & Stats** drawer on the Finale screen.

## Quick Start

### Prerequisites
- macOS with Apple Messages (`~/Library/Messages/chat.db`)
- Node.js 22+ (tested on Node 26 using built-in `node:sqlite`)
- A Gemini API key via `GEMINI_API_KEY` environment variable or authenticated via [`gemini-api`](https://aistudio.google.com/docs/cli.md) macOS Keychain

### Install & Run

```bash
npm install
npm run dev
```

Open **http://localhost:5173** in your browser:
1. Click **Editorial**, **iMessage**, or **Zine** on the **Demo Fixture** bar to preview all three worlds immediately with no permissions.
2. To analyze your real 2026 group chats, grant **Full Disk Access** to your terminal app (`System Settings → Privacy & Security → Full Disk Access`), restart your terminal, and click **Re-check**.
3. Pick any 2026 group chat, optionally type real names for unresolved phone numbers/emails, choose an AI pipeline, and launch.

### Production Build

```bash
npm run build
npm start
```

Serves both the API and the built frontend on **http://localhost:4310**.

## A/B Pipeline Eval (Compare on Your Own Chat)

Compare **`writers-room`** (2-pass: `gemini-4-hydrogen` receipt miner → `gemini-4-neon` comedy editor) against **`single-pass`** (1 extended-thinking `gemini-4-neon` call) directly on one of your real 2026 group chats:

```bash
npm run eval -- "Your Group Chat Name"
```

Outputs both JSON decks into `.cache/eval/` and prints a side-by-side table of latency, slide types selected, suspense beats, verbatim SQLite hydration accuracy, headlines, and sample roasts.

## Controls & Sharing

- **Playback:** Auto-advancing Stories cadence with top progress bars and selective 2-beat suspense reveals (`Space` to pause/resume, `←`/`→` or click edges to navigate, mute toggle in top bar).
- **9:16 Shareouts:** Click **9:16 Share** on any slide — or use the **Finale Export Gallery** (which also generates individual 9:16 Roast Cards for every cast member) — to toggle blur/hide on sensitive quotes or photos, **Copy Image (`Cmd+V`)** straight into iMessage, download individual PNGs, or **Download All (`.zip`)**.

## Privacy

- `chat.db` and macOS Contacts (`AddressBook-v22.abcddb`) are opened strictly **read-only** locally.
- Generated decks, nicknames, and converted JPEG attachments are stored only inside the gitignored `.cache/` directory.
- When generating a Wrapped for a live chat, the resolved 2026 transcript, computed forensics, and top reacted photos are sent directly from your Mac to the Gemini API using your own API key (`store: false`).

## License

[MIT](./LICENSE)
