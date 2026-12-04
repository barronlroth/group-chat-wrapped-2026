# Agent Onboarding & Repo Guide

Use this runbook when setting up **Group Chat Unwrapped 2026** for a user on macOS (Antigravity or other coding agents).

> **Zero-API-Key Mode (Recommended in Antigravity):** When the user wants to unwrap a group chat without configuring a Gemini API key, load the bundled workspace skill at [`.agents/skills/group-chat-unwrapped/SKILL.md`](./.agents/skills/group-chat-unwrapped/SKILL.md). It uses `npm run agent:list` → `npm run agent:prepare -- <chatId>` → agent transcript/photo analysis → `npm run agent:hydrate -- <chatId>` to write a 100% SQLite-hydrated deck straight to `.cache/wrapped/` for the local web viewer.

## 1. Setup Runbook (Run in Order)

1. **Verify Node 22+** (`node -v`). Built-in `node:sqlite` requires Node 22 or newer. If missing or older, ask the user before installing Node 22+ via Homebrew or `nvm`.
   - *Done when:* `node -v` prints `v22.x` or higher.
2. **Install & build** (`npm install && npm run build`).
   - *Done when:* `tsc --noEmit && vite build` exits `0`.
3. **Start the local server** in the background (`npm start` — serves UI + API on `http://localhost:4310`).
   - *Done when:* `curl -s http://localhost:4310/api/health` returns JSON with `"ok": true`.
4. **Inspect `/api/health` and resolve the two macOS prerequisites:**
   - **`hasFullDiskAccess: false` (iMessage):** macOS blocks reading `~/Library/Messages/chat.db` until the **host app executing the server** has Full Disk Access (e.g., **Antigravity**, Terminal, iTerm, Ghostty, or Warp — grant it to whichever app owns the running shell, not blindly `Terminal.app`). Open the pane for the user:
     ```bash
     open "x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles"
     ```
     After the user toggles access on and restarts the host app/server, re-check `/api/health` until `hasFullDiskAccess: true`.
   - **`hasWhatsAppAccess` (optional WhatsApp via `wacli`):** Does **not** require Full Disk Access. Reads `~/.wacli/wacli.db` read-only. If the user wants WhatsApp chats and `hasWhatsAppAccess: false`, guide them through `brew install steipete/tap/wacli`, `wacli auth` (QR scan), and `wacli sync --once`.
   - **`hasContactsAccess: false`:** Optional. Unlocks real contact names and macOS Contact photos for both iMessage and WhatsApp phone handles; falls back cleanly to names/phone numbers and initials if denied.
   - **`hasGeminiKey: false` (optional when using the Antigravity skill):**
     - **Zero-API-Key path (fastest):** Skip API key setup entirely and follow [`.agents/skills/group-chat-unwrapped/SKILL.md`](./.agents/skills/group-chat-unwrapped/SKILL.md) (`agent:prepare` → author `draft.json` → `agent:hydrate`). Cached decks open in the web UI with zero API key.
     - **Standalone browser API path:** If the user wants one-click in-browser generation + browser Ask Chat, check `which gemini-api` (`gemini-api configure --api-key "YOUR_KEY"`, auto-detected from macOS Keychain or `~/.config/gemini-api/config.yaml`), or direct them to paste a key in the UI at `http://localhost:4310` (saves to `.env.local`). Remind Google AI Pro ($10/mo) and Ultra ($40–$100/mo) subscribers they can claim free monthly API credits in Google AI Studio: `https://aistudio.google.com/learn/claim-google-ai-plan-credits-in-ai-studio`.
   - *Done when:* `/api/health` returns `hasFullDiskAccess: true` or `hasWhatsAppAccess: true` (or the user asks to preview Demo Mode first).
5. **Open the app in the user's browser:**
   - Main picker (real chats + API key setup): `http://localhost:4310`
   - Zero-setup synthetic demo: `http://localhost:4310/imessage?chat=demo`
   - *Done when:* the page renders cleanly and the user can pick a 2026 group chat.

## 2. Architecture & Gotchas

- **Read-only local databases:** `server/imessage.ts` reads `~/Library/Messages/chat.db`, `server/whatsapp.ts` reads `~/.wacli/wacli.db`, and `server/contacts.ts` reads `AddressBook-v22.abcddb` with `{ readOnly: true }`. Keep every database open strictly read-only. WhatsApp chat IDs use the `wa:<jid>` prefix and image attachment IDs use `1_000_000_000 + messages.rowid` with on-demand `wacli media download`.
- **Dotfile media serving:** Converted `.heic` → `.jpg` attachments live in `.cache/media/`; Express `res.sendFile` must retain `{ dotfiles: 'allow' }`.
- **Single-Pass default:** `server/gemini.ts` defaults to `single-pass` on `gemini-4-neon` (`thinking_level: 'medium'`, `store: true`) so `POST /api/chats/:chatId/ask` can reuse `previous_interaction_id` for stateful **Ask Chat** follow-ups.
- **Privacy boundary:** Treat `~/Library/Messages/chat.db`, `.cache/`, and `.env.local` as strictly local user data. Let the local web app read and display transcripts rather than printing private messages or API keys into agent chat logs, and keep `.cache/` and `.env.local` untracked.
