# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: Vite + React 19 + TypeScript + Tailwind CSS v4 + Framer Motion + Lucide React + html-to-image + JSZip on the frontend; Node 26 (`node:sqlite` read-only) + Express + `@google/genai` (Interactions API) on the local backend. Run via a single terminal command (`npm run dev`).

## Users

Technical Mac users running a local terminal command to analyze one of their real Apple Messages (iMessage) group chats from 2026 and drop hilarious 9:16 Wrapped receipt cards back into that group chat.

## Product Purpose

Turn a full year of a macOS iMessage group chat into a Spotify Wrapped-style season finale experience that feels like a dramatic tabloid expose backed by ice-cold forensic receipts. Success means friends immediately screenshot or Cmd+V the 9:16 cards back into the group chat laughing.

## Positioning

Reads macOS `~/Library/Messages/chat.db` (including `attributedBody`, tapbacks, `date_retracted`, `date_edited`, and local photo attachments) plus macOS Contacts locally, pairs exhaustive deterministic iMessage forensics with full-2026-transcript Gemini AI analysis and Multimodal Vision photo curation, and hydrates every single quoted receipt verbatim by `msg_id` from SQLite so nothing is ever fabricated.

## Operating Context

- Run locally on macOS via terminal command (`npm run dev`) opening a browser at `localhost:5173`.
- Requires macOS Full Disk Access for Terminal when reading real `chat.db` / `AddressBook`; includes a built-in Demo Chat mode for instant preview without FDA.
- Three parallel visual/audio prototypes share one local backend and Gemini cache so the user can compare them live on the exact same chat: `/editorial`, `/imessage`, and `/zine`, launched from the `/` chat picker.
- Audio uses pre-generated bundled Lyria (`lyria-3.5`) soundtracks (one per aesthetic) plus procedural Web Audio reveal SFX and a mute toggle.

## Capabilities and Constraints

- Apple Messages (iMessage) only; fixed to year 2026 (no timeframe picker).
- Auto-resolves sender handles via macOS Contacts with inline nickname overrides for unresolved numbers; message text sent to Gemini untouched (no text redaction).
- Full-bleed widescreen desktop slides with auto-advancing Stories pacing (top progress bars, dynamic durations ~7–12s, click/Space pause, arrow/edge navigation) and selective 2-beat suspense reveals on 3–4 hero punchlines.
- Adaptive deck: 4 fixed anchors (Season Opener, Macro Chaos, Unified Cast Mugshot Grid, Final Diagnosis & Season Poster) + ~6–8 strongest dynamic slides chosen from a ~17-candidate pool.
- A/B AI pipeline eval (`single-pass` vs `writers-room` two-pass) runnable via CLI against the user's own chat.
- Subtle per-slide 9:16 Share button + Finale Export Gallery with blur/hide toggles on sensitive receipts, one-click Cmd+V Copy Image, individual PNG download, Download All `.zip`, individual 9:16 Roast Cards for every cast member, and a collapsible "Receipts & Stats" raw forensics drawer.

## Brand Commitments

- **Comedic Voice:** Tabloid Headlines + Deadpan Forensic Receipts — dramatic Bravo/TMZ headlines up top, ice-cold specific receipts and dry burns underneath. Zero cringe AI slang ("bestie", "giving", emoji spam).
- **Guardrails:** Hard-skip genuine trauma (grief/deaths, medical/mental-health emergencies, layoffs, family crises); zero mercy on dating disasters, bad takes, flaking, spending, travel chaos, and petty drama.
- **Three Pinned Visual Worlds:**
  1. `/editorial` — Spotify Wrapped Editorial (bold color-blocked slides shifting palette per slide, oversized kinetic display typography, grain/stickers).
  2. `/imessage` — Unhinged iMessage Native (crisp Apple/iMessage bubbles, tapbacks, and SF-style polish breaking the fourth wall with absurd oversized stats and animations).
  3. `/zine` — Nostalgic Zine / Scrapbook (textured paper, collage cutouts, Polaroid frames, highlighter scribbles, rubber-stamp awards).

## Evidence on Hand

- Synthetic Demo Group Chat ("The Delusion Council") authored at full production fidelity in `src/shared/demoData.ts` (clearly labeled as Demo Mode) with generated demo receipt photography in `public/demo/`.
- Pre-generated Lyria audio soundtracks in `public/audio/`.
- Live user iMessage data read locally at runtime from `~/Library/Messages/chat.db` when authorized.

## Product Principles

1. **Receipts over generic stats:** Every roast is anchored to exact verbatim SQLite messages, timestamps, tapback counts, or real photos.
2. **Earned comedy, never forced slots:** Only show the dynamic slides where the group chat actually has undeniable material.
3. **Desktop cinema, mobile shareout:** Watch full-bleed on Mac with sound; drop crisp 1080x1920 9:16 cards straight into iMessage with Cmd+V.
4. **Zero hallucination, zero trauma:** Hydrate quotes deterministically from `chat.db` by `msg_id`, and skip genuine personal tragedies.
