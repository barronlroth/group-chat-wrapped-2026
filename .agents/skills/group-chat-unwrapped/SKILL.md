---
name: group-chat-unwrapped
description: >-
  Generate a local 2026 Group Chat Unwrapped interactive deck for any macOS iMessage or
  WhatsApp (wacli) group chat directly inside Antigravity with zero Gemini API key required.
  Use when the user asks to unwrap a group chat, run Group Chat Wrapped/Unwrapped on a chat,
  analyze a 2026 iMessage or WhatsApp group chat without an API key, or ask follow-up questions
  about an unwrapped group chat.
---

# Group Chat Unwrapped 2026 (Zero-API-Key Agent Skill)

Generate a complete, SQLite-verified **Group Chat Unwrapped 2026** deck using Antigravity's own reasoning and multimodal vision — **no `GEMINI_API_KEY` required**.

Every quote is hydrated verbatim by `msgId` from local SQLite (`chat.db` or `wacli.db`), and the finished deck opens directly in the local macOS iMessage Native web app (`http://localhost:4310`).

## Prerequisites & Setup Check

1. Verify Node 22+ (`node -v`). Install dependencies and build if `dist/` is missing:
   ```bash
   npm install && npm run build
   ```
2. Check if the local server is running (`curl -s http://localhost:4310/api/health`). If unreachable, start `npm start` in the background (`IsDaemon: true`) and confirm `/api/health` returns `"ok": true`.
3. Confirm at least one message source is ready in `/api/health`:
   - **iMessage (`hasFullDiskAccess: true`):** If `false` and the user wants an iMessage chat, open System Settings for the app hosting this shell (e.g., Antigravity or Terminal):
     ```bash
     open "x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles"
     ```
     Wait for the user to grant Full Disk Access and restart, then re-verify.
   - **WhatsApp (`hasWhatsAppAccess: true`):** Requires no Full Disk Access. If `false` and the user wants a WhatsApp chat, guide them through `brew install steipete/tap/wacli`, `wacli auth`, and `wacli sync --once`.
   - *Done when:* `/api/health` is `"ok": true` and the desired source (`hasFullDiskAccess` or `hasWhatsAppAccess`) is `true`.

## Workflow (Run in Order)

### Step 1: Pick the 2026 Group Chat
Run:
```bash
npm run agent:list
```
- If the user named a chat (e.g., `"Tennis Chat"` or `"Blade"`), match its `chatId` (prefer highest `messageCount2026` if duplicates exist).
- Otherwise present the top group chat titles, platform (`imessage` / `whatsapp`), and 2026 message counts and ask the user which chat to unwrap.
- *Done when:* You have a single confirmed `chatId`.

### Step 2: Export Forensics, Transcript, Schema, and Top Photos
Run:
```bash
npm run agent:prepare -- "<chatId>"
```
This writes strictly local, gitignored files under `.cache/agent/<safeKey>/`:
- `dossier.json` — deterministic 2026 forensics (message shares, monthly counts, spike days, unsent/edited counts, unwatched links, reaction politics, 3 AM demon, candidate `msgId`s).
- `transcript.txt` — compact numbered 2026 transcript (`[msgId] Mon D H:MM PM | Sender: text [reactions]`).
- `photos-manifest.json` + `photos/*.jpg` — up to 10 top-reacted photos converted to web-safe JPEGs (including on-demand WhatsApp downloads).
- `draft-schema.json` — exact JSON schema expected by `agent:hydrate`.
- `editorial-guidelines.md` — tone, guardrails, and exact member spellings.
- *Done when:* `agent:prepare` exits `0` and prints `"ok": true` with file paths.

### Step 3: Read Evidence, Inspect Photos, and Author `draft.json`
1. Read `editorial-guidelines.md`, `dossier.json`, `draft-schema.json`, and `photos-manifest.json`.
2. Read `transcript.txt` thoroughly (chunk by line ranges with `read_file` when over 800 lines — read across the whole year from January through December so you catch multi-month switch-ups and the wildest real-life stories).
3. If `photos-manifest.json` has entries, inspect the candidate JPEGs directly with `read_file`. Pick the 3–5 funniest or most iconic candid moments (skip dull screenshots/memes) and write crisp, deadpan 1-sentence captions in `curatedPhotos`.
4. Write valid JSON matching `draft-schema.json` to `.cache/agent/<safeKey>/draft.json`:
   - **Real `msgId`s only:** Cite integer `msgId`s that appear verbatim in `transcript.txt`. Never invent quotes or reuse the same `msgId` across different dynamic slides.
   - **Select 6–8 strongest dynamic slides** in `selectedDynamicSlides`. Prioritize **`wildest-stories`** (top 2–3 real-life disasters/moments with 3–5 sequential verbatim receipts each), **`aged-like-milk`** (2–3 public contradictions days or months apart), **`the-incident`** (biggest spike day), and **`top-photos`** (if strong candid photos exist), plus only the sharpest forensic awards (`room-killer-monologue`, `link-spammer`, `dirty-deleter`, `tapback-politics`, `three-am-demon`, `delusion-index`, `zero-context`, etc.).
   - **Plain-English copy:** Write in deadpan tabloid/forensic roast voice. Refer to spike days as `"4.6× louder than normal"`, never `"z-score"` or database terms (`ROWID`, `SQLite`, `chat.db`, `tapback` on WhatsApp).
   - **Exact member names:** Include every member from `dossier.json` in `cast[]` using exact spelling.
   - **Skip genuine trauma:** Avoid dates involving bereavement, medical emergencies, breakups, or serious personal distress.
   - **Suspense budget:** Add `suspenseSetupLine` + `suspenseSetupSubline` to only the 3–4 biggest punchline slides (empty on the rest).
- *Done when:* `.cache/agent/<safeKey>/draft.json` is written and parses as valid JSON.

### Step 4: Hydrate Verbatim Receipts & Open the Deck
Run:
```bash
npm run agent:hydrate -- "<chatId>"
```
- Inspect the JSON output: verify `ok: true`, high `validMsgIds` (if `droppedMsgIds > 0`, fix any invalid `msgId`s in `draft.json` and re-run `agent:hydrate`), and expected `slideCount`.
- Present the local viewer URL (`http://localhost:4310/imessage?chat=<encodedChatId>`) — or open it for the user if requested — and note that all 9:16 share cards (`Cmd+V`) and alternate themes (`/editorial`, `/zine`) work immediately with zero API key.
- *Done when:* `agent:hydrate` exits `0` with cached payload written to `.cache/wrapped/` and the viewer URL delivered.

## Follow-Up Questions ("Ask Chat" Without an API Key)

After unwrapping a chat, the user can ask follow-up questions directly in this Antigravity conversation (e.g., `"Who flaked the most?"`, `"What happened in August?"`). Answer using the already-loaded `transcript.txt` and `dossier.json` in `.cache/agent/<safeKey>/` — citing real dates and verbatim quotes from the local file without requiring a Gemini API key.

## Privacy Boundary

- Keep `~/Library/Messages/chat.db`, `~/.wacli/wacli.db`, and `.cache/` strictly local and untracked.
- Summarize findings in the web UI rather than printing raw private transcripts into terminal stdout or chat logs unless the user explicitly asks about a specific moment.
