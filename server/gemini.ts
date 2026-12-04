import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { GoogleGenAI } from '@google/genai';
import type {
  CastMember,
  HydratedPhotoReceipt,
  HydratedReceipt,
  PipelineMode,
  SlideKind,
  SuspenseConfig,
  WrappedPayload,
  WrappedSlide,
} from '../src/shared/types.js';
import {
  ensureWebSafeAttachment,
  safeCacheKey,
  TARGET_YEAR,
  type LoadedChatData,
  type RawMessage,
} from './imessage.js';
import { ensureWhatsAppAttachment, isWhatsAppAttachmentId } from './whatsapp.js';
import type { ForensicComputationResult, PhotoCandidate } from './forensics.js';
import { resolveHandle } from './contacts.js';

const CACHE_DIR = path.resolve(process.cwd(), '.cache');
const WRAPPED_CACHE_DIR = path.join(CACHE_DIR, 'wrapped');

const MODEL_NEON = 'gemini-4-neon';
const MODEL_HYDROGEN = 'gemini-4-hydrogen';

const CAST_ACCENT_HUES = [14, 332, 215, 158, 42, 274, 188, 355, 86, 245];

const DYNAMIC_SLIDE_KINDS = [
  'the-incident',
  'aged-like-milk',
  'delusion-index',
  'room-killer-monologue',
  'link-spammer',
  'dirty-deleter',
  'tapback-politics',
  'secret-one-on-one',
  'three-am-demon',
  'one-word-merchant',
  'yap-vs-ghost',
  'left-on-crickets',
  'zero-context',
  'wildest-stories',
  'top-photos',
  'running-gags',
  'chat-eras',
] as const;

type DynamicSlideKind = (typeof DYNAMIC_SLIDE_KINDS)[number];

export interface GeminiKeyResolution {
  key: string | null;
  source: string;
}

let cachedKeyResolution: GeminiKeyResolution | null = null;

function unwrapKeychainSecret(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  // Go zalando/go-keyring (used by gemini-api CLI) stores secrets prefixed with "go-keyring-base64:"
  if (trimmed.startsWith('go-keyring-base64:')) {
    const b64 = trimmed.slice('go-keyring-base64:'.length).trim();
    const decoded = Buffer.from(b64, 'base64').toString('utf8').trim();
    if (decoded) return decoded;
  }
  return trimmed;
}

function parseEnvFileKey(filePath: string): { key: string; envName: string } | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const content = fs.readFileSync(filePath, 'utf8');
    const found: Record<string, string> = {};

    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const cleaned = line.startsWith('export ') ? line.slice('export '.length).trim() : line;
      const eqIdx = cleaned.indexOf('=');
      if (eqIdx <= 0) continue;

      const name = cleaned.slice(0, eqIdx).trim();
      if (name !== 'GEMINI_API_KEY' && name !== 'GOOGLE_API_KEY') continue;

      let value = cleaned.slice(eqIdx + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
        (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
      ) {
        value = value.slice(1, -1).trim();
      } else {
        const commentIdx = value.indexOf(' #');
        if (commentIdx >= 0) {
          value = value.slice(0, commentIdx).trim();
        }
      }

      if (value) {
        found[name] = value;
      }
    }

    if (found.GEMINI_API_KEY) {
      return { key: found.GEMINI_API_KEY, envName: 'GEMINI_API_KEY' };
    }
    if (found.GOOGLE_API_KEY) {
      return { key: found.GOOGLE_API_KEY, envName: 'GOOGLE_API_KEY' };
    }
  } catch {
    // Ignore unreadable .env files
  }
  return null;
}

export function saveLocalApiKey(rawKey: string): GeminiKeyResolution {
  const cleaned = rawKey.trim();
  if (!cleaned) {
    throw new Error('API key cannot be empty.');
  }
  if (/[\r\n]/.test(cleaned)) {
    throw new Error('API key must be a single line.');
  }

  const envLocalPath = path.resolve(process.cwd(), '.env.local');
  const escapedLine = `GEMINI_API_KEY=${cleaned}`;

  let nextContent = `# Local Gemini API key (gitignored)\n${escapedLine}\n`;
  if (fs.existsSync(envLocalPath)) {
    const existing = fs.readFileSync(envLocalPath, 'utf8');
    const lines = existing.split(/\r?\n/);
    let replaced = false;
    const updated = lines.map((line) => {
      if (/^\s*(?:export\s+)?GEMINI_API_KEY\s*=/.test(line)) {
        replaced = true;
        return escapedLine;
      }
      return line;
    });
    if (!replaced) {
      while (updated.length > 0 && updated[updated.length - 1] === '') {
        updated.pop();
      }
      updated.push(escapedLine);
    }
    nextContent = `${updated.join('\n')}\n`;
  }

  fs.writeFileSync(envLocalPath, nextContent, { encoding: 'utf8', mode: 0o600 });
  cachedKeyResolution = null;
  return resolveGeminiApiKey(true);
}

export function resolveGeminiApiKey(forceRefresh = false): GeminiKeyResolution {
  if (cachedKeyResolution?.key && !forceRefresh) return cachedKeyResolution;

  // 1. Environment variable (GEMINI_API_KEY / GOOGLE_API_KEY)
  const envGeminiKey = process.env.GEMINI_API_KEY?.trim();
  if (envGeminiKey) {
    cachedKeyResolution = { key: envGeminiKey, source: 'env:GEMINI_API_KEY' };
    return cachedKeyResolution;
  }
  const envGoogleKey = process.env.GOOGLE_API_KEY?.trim();
  if (envGoogleKey) {
    cachedKeyResolution = { key: envGoogleKey, source: 'env:GOOGLE_API_KEY' };
    return cachedKeyResolution;
  }

  // 2. Project root .env.local or .env (gitignored local key)
  for (const envFile of ['.env.local', '.env'] as const) {
    const parsed = parseEnvFileKey(path.resolve(process.cwd(), envFile));
    if (parsed?.key) {
      cachedKeyResolution = { key: parsed.key, source: envFile };
      return cachedKeyResolution;
    }
  }

  // 3. macOS Keychain (`gemini-api` CLI)
  const keychainLookups: Array<{ args: string[]; label: string }> = [
    { args: ['find-generic-password', '-s', 'gemini-api', '-a', 'api-key', '-w'], label: 'keychain:gemini-api' },
    { args: ['find-generic-password', '-s', 'gemini-api', '-w'], label: 'keychain:gemini-api' },
    { args: ['find-generic-password', '-s', 'GEMINI_API_KEY', '-w'], label: 'keychain:GEMINI_API_KEY' },
  ];

  for (const lookup of keychainLookups) {
    try {
      const out = execFileSync('security', lookup.args, {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      });
      const unwrapped = unwrapKeychainSecret(out);
      if (unwrapped) {
        cachedKeyResolution = { key: unwrapped, source: lookup.label };
        return cachedKeyResolution;
      }
    } catch {
      // Not present in keychain under this service/account
    }
  }

  // 4. ~/.config/gemini-api/config.yaml (`gemini-api` CLI)
  const cfgPath = path.join(os.homedir(), '.config', 'gemini-api', 'config.yaml');
  try {
    if (fs.existsSync(cfgPath)) {
      const yaml = fs.readFileSync(cfgPath, 'utf8');
      const match = yaml.match(/^\s*(?:api_key|gemini_api_key|key)\s*:\s*["']?([^\s"'\n#]+)["']?/m);
      if (match?.[1]?.trim()) {
        cachedKeyResolution = { key: match[1].trim(), source: 'config.yaml' };
        return cachedKeyResolution;
      }
    }
  } catch {
    // Ignore unreadable config
  }

  cachedKeyResolution = { key: null, source: 'none' };
  return cachedKeyResolution;
}

export function getGeminiKeyStatus(forceRefresh = false): { hasKey: boolean; source: string } {
  const res = resolveGeminiApiKey(forceRefresh);
  return { hasKey: Boolean(res.key), source: res.source };
}

function createGenAIClient(): GoogleGenAI {
  const { key } = resolveGeminiApiKey();
  if (!key) {
    throw new Error(
      'No Gemini API key found. Paste your key in the app UI (saves to .env.local), export GEMINI_API_KEY, or configure the gemini-api CLI.',
    );
  }
  return new GoogleGenAI({ apiKey: key });
}

function extractInteractionText(interaction: unknown): string {
  if (!interaction || typeof interaction !== 'object') return '';
  const obj = interaction as Record<string, unknown>;
  if (typeof obj.output_text === 'string' && obj.output_text.trim()) {
    return obj.output_text.trim();
  }
  if (Array.isArray(obj.outputs)) {
    const parts: string[] = [];
    for (const out of obj.outputs) {
      if (out && typeof out === 'object' && (out as Record<string, unknown>).type === 'text') {
        const text = (out as Record<string, unknown>).text;
        if (typeof text === 'string') parts.push(text);
      }
    }
    if (parts.length > 0) return parts.join('\n').trim();
  }
  if (Array.isArray(obj.steps)) {
    for (let i = obj.steps.length - 1; i >= 0; i--) {
      const step = obj.steps[i] as Record<string, unknown> | undefined;
      if (step && Array.isArray(step.outputs)) {
        const parts = step.outputs
          .filter((o: unknown) => o && typeof o === 'object' && (o as Record<string, unknown>).type === 'text')
          .map((o: unknown) => String((o as Record<string, unknown>).text ?? ''));
        if (parts.length > 0) return parts.join('\n').trim();
      }
    }
  }
  return '';
}

function parseJsonResponse<T>(rawText: string, label: string): T {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error(`Gemini returned empty output for ${label}.`);
  }
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    // Strip accidental markdown fences if any
    const stripped = trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    return JSON.parse(stripped) as T;
  }
}

function formatMessageLine(msg: RawMessage): string {
  const d = msg.date;
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;

  const tags: string[] = [];
  if (msg.isRetracted) tags.push('UNSENT');
  if (msg.isEdited) tags.push('EDITED');
  if (msg.isAudioMessage) tags.push('VOICE NOTE');
  if (msg.attachments.length > 0) tags.push(`IMAGE#${msg.attachments[0].attachmentId}`);
  if (msg.totalTapbacks > 0) {
    const tbStr = msg.tapbackSummaries
      .map((t) => `${t.emoji || t.type}x${t.count}`)
      .join(',');
    tags.push(`rx:${tbStr}`);
  }

  const body = msg.text ? msg.text.replace(/\s+/g, ' ').trim() : '(no text)';
  const suffix = tags.length > 0 ? ` {${tags.join(' | ')}}` : '';
  return `[${msg.msgId} | ${stamp}] ${msg.senderName}: ${body}${suffix}`;
}

/**
 * Formats the full 2026 transcript untouched (`[msg_id | YYYY-MM-DD HH:MM] Name: text`).
 * Only trims low-signal filler if a colossal chat exceeds 2.4M chars (~650k tokens).
 */
export function buildTranscriptText(
  chat: LoadedChatData,
  forensics: ForensicComputationResult,
): string {
  const MAX_CHARS = 2_400_000;
  const allLines = chat.messages.map(formatMessageLine);
  const joined = allLines.join('\n');
  if (joined.length <= MAX_CHARS) {
    return joined;
  }

  // Only reached on mega-chats (>~35,000 messages): keep all reacted, spike-day, link, and sampled context lines
  const priorityIds = new Set<number>(forensics.candidates.mostReactedMsgIds);
  for (const sd of forensics.candidates.spikeDays) {
    for (const id of sd.highlightMsgIds) priorityIds.add(id);
  }
  const kept: string[] = [];
  let chars = 0;
  const stride = Math.ceil(joined.length / MAX_CHARS);
  for (let i = 0; i < chat.messages.length; i++) {
    const m = chat.messages[i];
    if (priorityIds.has(m.msgId) || m.totalTapbacks >= 2 || m.attachments.length > 0 || i % stride === 0) {
      const line = allLines[i];
      if (chars + line.length + 1 > MAX_CHARS) break;
      kept.push(line);
      chars += line.length + 1;
    }
  }
  return kept.join('\n');
}

export const VOICE_AND_GUARDRAILS = `
EDITORIAL VOICE & HARD RULES:
1. COMEDIC VOICE — "Tabloid Headlines + Deadpan Forensic Receipts":
   - Headlines: Punchy, dramatic Bravo / TMZ / New York Post front-page headlines in ALL CAPS (3–8 words).
   - Verdicts & Burns: Ice-cold, hyper-specific, deadpan prosecutorial humor anchored in exact dates, numbers, and verbatim receipts from this chat.
   - BANNED AI SLANG & TECH JARGON: NEVER use "bestie", "giving", "slay", "ate", "main character energy", "unhinged era", "chef's kiss", "not X doing Y", "rent-free", "delulu", or emoji spam. ALSO NEVER use technical/stats/internal jargon in user-facing copy: NO "z-score", "standard deviation", "SQLite", "chat.db", "date_retracted", "TF-IDF", "Gemini", or "Gemini Vision". Use plain, punchy human phrasing (e.g., "7.3× busier than a normal day", "unsent messages", "your Messages history"). Write like a sharp late-night comedy writer or Vanity Fair profiler, NOT a social media bot or data scientist.
2. TRAUMA GUARDRAILS (NON-NEGOTIABLE — HARD SKIP):
   - NEVER joke about, quote, or build a slide around grief/deaths, funerals, serious medical/mental-health emergencies, hospitalizations, layoffs/firings, divorces/family crises, or genuine personal distress.
   - If a high-volume spike day was caused by tragedy or bad news, HARD-SKIP that spike day and pick the funniest non-traumatic spike day instead!
   - ZERO MERCY on: dating disasters, bad takes, flaking, unbooked trips, impulse purchases, travel chaos, ignored Reels, late-night oversharing, sports meltdowns, and petty group-chat politics.
3. ZERO HALLUCINATION:
   - Every msgId you cite MUST come verbatim from the bracketed [msgId | ...] IDs in the transcript/dossier. Never invent a msgId or fabricate a quote.
   - Do NOT reuse the same msgId across multiple dynamic slides unless unavoidable.
   - Respect member names EXACTLY as spelled in the ForensicDossier.
`.trim();

// ---------------------------------------------------------------------------
// Multimodal Vision Photo Curation (gemini-4-hydrogen)
// ---------------------------------------------------------------------------

export interface CuratedPhotoDecision {
  attachmentId: number;
  caption: string;
  keep: boolean;
  funnyScore: number;
}

const VISION_SCHEMA = {
  type: 'object',
  properties: {
    photos: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          attachmentId: { type: 'integer' },
          keep: { type: 'boolean' },
          funnyScore: { type: 'number' },
          caption: { type: 'string' },
        },
        required: ['attachmentId', 'keep', 'funnyScore', 'caption'],
      },
    },
  },
  required: ['photos'],
};

export async function analyzeTopPhotos(
  ai: GoogleGenAI,
  photoCandidates: PhotoCandidate[],
): Promise<HydratedPhotoReceipt[]> {
  if (photoCandidates.length === 0) return [];

  const prepared: Array<{
    candidate: PhotoCandidate;
    base64: string;
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif';
  }> = [];

  for (const cand of photoCandidates.slice(0, 10)) {
    const converted = isWhatsAppAttachmentId(cand.attachmentId)
      ? ensureWhatsAppAttachment(cand.attachmentId, 1024)
      : ensureWebSafeAttachment(cand.attachmentId, cand.filename, cand.mimeType, 1024);
    if (!converted) continue;
    try {
      const buf = fs.readFileSync(converted.filePath);
      if (buf.byteLength === 0 || buf.byteLength > 8 * 1024 * 1024) continue;
      const mime =
        converted.contentType === 'image/png'
          ? 'image/png'
          : converted.contentType === 'image/webp'
            ? 'image/webp'
            : converted.contentType === 'image/gif'
              ? 'image/gif'
              : 'image/jpeg';
      prepared.push({
        candidate: cand,
        base64: buf.toString('base64'),
        mimeType: mime,
      });
    } catch {
      // Skip unreadable attachment
    }
  }

  if (prepared.length === 0) return [];

  const inputBlocks: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; data: string; mime_type: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' }
  > = [
    {
      type: 'text',
      text: `You are curating the "Hall of Receipts: Photographic Evidence" slide for a 2026 Group Chat Wrapped.
Inspect these ${prepared.length} top-reacted photos from the group chat.

RULES:
- REJECT (keep: false) boring utility screenshots: Venmo/Zelle transfers, flight confirmations, boarding passes, calendar grids, dull receipts, or anything involving medical/traumatic/private sensitive info — UNLESS the receipt/screenshot is genuinely comedic gold.
- KEEP (keep: true) only the 2 to 3 funniest, most chaotic, most iconic candid photos or absurd screenshots.
- For every kept photo, write a savage, deadpan 1-sentence forensic caption (no AI slang like "bestie"/"giving", no emoji spam) describing what we are witnessing and why it belongs in evidence.
- Return an entry for each attachmentId.`,
    },
  ];

  for (const item of prepared) {
    const c = item.candidate;
    const replyLine = c.topReply
      ? `Top reply (${c.topReply.senderName}): "${c.topReply.text}"`
      : 'No immediate text reply';
    inputBlocks.push({
      type: 'text',
      text: `--- PHOTO attachmentId=${c.attachmentId} | msgId=${c.msgId} | Sender: ${c.senderName} | Time: ${c.displayTime} | Tapbacks: ${c.totalTapbacks} | Accompanying text: "${c.captionText || '(none)'}" | ${replyLine} ---`,
    });
    inputBlocks.push({
      type: 'image',
      data: item.base64,
      mime_type: item.mimeType,
    });
  }

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_HYDROGEN,
      input: [
        {
          type: 'user_input',
          content: inputBlocks,
        },
      ],
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: VISION_SCHEMA,
      },
    });

    const parsed = parseJsonResponse<{ photos: CuratedPhotoDecision[] }>(
      extractInteractionText(interaction),
      'analyzeTopPhotos',
    );
    const byAttId = new Map(prepared.map((p) => [p.candidate.attachmentId, p.candidate]));

    const winners = (parsed.photos ?? [])
      .filter((p) => p.keep && byAttId.has(p.attachmentId))
      .sort((a, b) => b.funnyScore - a.funnyScore)
      .slice(0, 3);

    return winners.map((w, idx) => {
      const c = byAttId.get(w.attachmentId)!;
      return {
        id: `photo-${c.attachmentId}-${idx + 1}`,
        attachmentId: c.attachmentId,
        msgId: c.msgId,
        senderId: c.senderId,
        senderName: c.senderName,
        displayTime: c.displayTime,
        imageUrl: `/api/media/${c.attachmentId}`,
        caption: w.caption.trim(),
        tapbacks: c.tapbacks,
        totalTapbacks: c.totalTapbacks,
        topReply: c.topReply
          ? {
              senderName: c.topReply.senderName,
              text: c.topReply.text,
              displayTime: c.topReply.displayTime,
            }
          : undefined,
      };
    });
  } catch (err) {
    console.warn('[gemini] analyzeTopPhotos failed, skipping photo curation:', err instanceof Error ? err.message : err);
    return [];
  }
}

// ---------------------------------------------------------------------------
// JSON Schemas for Pass 1 (Scout) & Final Deck Blueprint
// ---------------------------------------------------------------------------

const PASS1_SCOUT_SCHEMA = {
  type: 'object',
  properties: {
    traumaSkipDates: {
      type: 'array',
      items: { type: 'string' },
    },
    traumaSkipNotes: {
      type: 'array',
      items: { type: 'string' },
    },
    candidateScores: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          kind: { type: 'string', enum: [...DYNAMIC_SLIDE_KINDS] },
          score: { type: 'number' },
          rationale: { type: 'string' },
        },
        required: ['kind', 'score', 'rationale'],
      },
    },
    bestSpikeEpisode: {
      type: 'object',
      properties: {
        date: { type: 'string' },
        topicSummary: { type: 'string' },
        receiptMsgIds: { type: 'array', items: { type: 'integer' } },
      },
      required: ['date', 'topicSummary', 'receiptMsgIds'],
    },
    agedLikeMilkPairs: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          beforeMsgId: { type: 'integer' },
          afterMsgId: { type: 'integer' },
          whyFunny: { type: 'string' },
        },
        required: ['label', 'beforeMsgId', 'afterMsgId', 'whyFunny'],
      },
    },
    delusionPlans: {
      type: 'object',
      properties: {
        plannedCount: { type: 'integer' },
        executedCount: { type: 'integer' },
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              planName: { type: 'string' },
              timesMentioned: { type: 'integer' },
              outcome: { type: 'string' },
              receiptMsgId: { type: 'integer' },
            },
            required: ['planName', 'timesMentioned', 'outcome'],
          },
        },
      },
      required: ['plannedCount', 'executedCount', 'items'],
    },
    zeroContextBangers: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          msgId: { type: 'integer' },
          whyUnhinged: { type: 'string' },
        },
        required: ['msgId', 'whyUnhinged'],
      },
    },
    runningGags: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          phrase: { type: 'string' },
          count: { type: 'integer' },
          topOffender: { type: 'string' },
          sharePct: { type: 'number' },
          context: { type: 'string' },
        },
        required: ['phrase', 'count', 'topOffender', 'sharePct', 'context'],
      },
    },
    chatEras: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          range: { type: 'string' },
          startMonth: { type: 'integer' },
          endMonth: { type: 'integer' },
          title: { type: 'string' },
          summary: { type: 'string' },
          catchphrase: { type: 'string' },
        },
        required: ['range', 'startMonth', 'endMonth', 'title', 'summary', 'catchphrase'],
      },
    },
    castNotes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          memberName: { type: 'string' },
          comedyAngle: { type: 'string' },
          signatureMsgIds: { type: 'array', items: { type: 'integer' } },
        },
        required: ['memberName', 'comedyAngle', 'signatureMsgIds'],
      },
    },
    bestReceiptPicks: {
      type: 'object',
      properties: {
        roomKillerMsgId: { type: 'integer' },
        monologueMsgIds: { type: 'array', items: { type: 'integer' } },
        linkSpammerMsgId: { type: 'integer' },
        threeAmMsgIds: { type: 'array', items: { type: 'integer' } },
        secretPairMsgIds: { type: 'array', items: { type: 'integer' } },
        ghostComebackMsgId: { type: 'integer' },
        cricketsMsgIds: { type: 'array', items: { type: 'integer' } },
      },
    },
  },
  required: [
    'traumaSkipDates',
    'candidateScores',
    'bestSpikeEpisode',
    'agedLikeMilkPairs',
    'delusionPlans',
    'zeroContextBangers',
    'runningGags',
    'chatEras',
    'castNotes',
  ],
};

const SLIDE_COPY_PROPS = {
  headline: { type: 'string' },
  subhead: { type: 'string' },
  verdict: { type: 'string' },
  suspenseSetupLine: { type: 'string' },
  suspenseSetupSubline: { type: 'string' },
};

export const DECK_BLUEPRINT_SCHEMA = {
  type: 'object',
  properties: {
    opener: {
      type: 'object',
      properties: {
        headline: { type: 'string' },
        subhead: { type: 'string' },
        seasonSubtitle: { type: 'string' },
        verdict: { type: 'string' },
      },
      required: ['headline', 'subhead', 'seasonSubtitle', 'verdict'],
    },
    macroChaos: {
      type: 'object',
      properties: {
        headline: { type: 'string' },
        subhead: { type: 'string' },
        verdict: { type: 'string' },
      },
      required: ['headline', 'subhead', 'verdict'],
    },
    castHeadline: { type: 'string' },
    castSubhead: { type: 'string' },
    castVerdict: { type: 'string' },
    cast: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          memberName: { type: 'string' },
          archetypeTitle: { type: 'string' },
          tagline: { type: 'string' },
          fullRoast: { type: 'string' },
          signatureStatLabel: { type: 'string' },
          signatureStatValue: { type: 'string' },
          signatureMsgId: { type: 'integer' },
        },
        required: [
          'memberName',
          'archetypeTitle',
          'tagline',
          'fullRoast',
          'signatureStatLabel',
          'signatureStatValue',
        ],
      },
    },
    diagnosis: {
      type: 'object',
      properties: {
        headline: { type: 'string' },
        subhead: { type: 'string' },
        verdict: { type: 'string' },
        diagnosisTitle: { type: 'string' },
        leakSurvivalPct: { type: 'integer' },
        seasonRating: { type: 'string' },
        mvpName: { type: 'string' },
        mvpReason: { type: 'string' },
        biggestMenaceName: { type: 'string' },
        biggestMenaceReason: { type: 'string' },
        prediction2027: { type: 'string' },
        posterStats: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              value: { type: 'string' },
            },
            required: ['label', 'value'],
          },
        },
      },
      required: [
        'headline',
        'subhead',
        'verdict',
        'diagnosisTitle',
        'leakSurvivalPct',
        'seasonRating',
        'mvpName',
        'mvpReason',
        'biggestMenaceName',
        'biggestMenaceReason',
        'prediction2027',
        'posterStats',
      ],
    },
    selectedDynamicSlides: {
      type: 'array',
      items: { type: 'string', enum: [...DYNAMIC_SLIDE_KINDS] },
    },
    theIncident: {
      type: 'object',
      properties: {
        ...SLIDE_COPY_PROPS,
        spikeDate: { type: 'string' },
        episodeTitle: { type: 'string' },
        summary: { type: 'string' },
        receiptMsgIds: { type: 'array', items: { type: 'integer' } },
      },
      required: ['headline', 'subhead', 'verdict', 'spikeDate', 'episodeTitle', 'summary', 'receiptMsgIds'],
    },
    agedLikeMilk: {
      type: 'object',
      properties: {
        ...SLIDE_COPY_PROPS,
        pairs: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              beforeMsgId: { type: 'integer' },
              afterMsgId: { type: 'integer' },
              burn: { type: 'string' },
            },
            required: ['label', 'beforeMsgId', 'afterMsgId', 'burn'],
          },
        },
      },
      required: ['headline', 'subhead', 'verdict', 'pairs'],
    },
    delusionIndex: {
      type: 'object',
      properties: {
        ...SLIDE_COPY_PROPS,
        plannedCount: { type: 'integer' },
        executedCount: { type: 'integer' },
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              planName: { type: 'string' },
              timesMentioned: { type: 'integer' },
              outcome: { type: 'string' },
              receiptMsgId: { type: 'integer' },
            },
            required: ['planName', 'timesMentioned', 'outcome'],
          },
        },
      },
      required: ['headline', 'subhead', 'verdict', 'plannedCount', 'executedCount', 'items'],
    },
    roomKillerMonologue: {
      type: 'object',
      properties: {
        ...SLIDE_COPY_PROPS,
        roomKillerReceiptMsgId: { type: 'integer' },
        monologueReceiptMsgIds: { type: 'array', items: { type: 'integer' } },
      },
      required: ['headline', 'subhead', 'verdict'],
    },
    tapbackPolitics: {
      type: 'object',
      properties: { ...SLIDE_COPY_PROPS },
      required: ['headline', 'subhead', 'verdict'],
    },
    secretOneOnOne: {
      type: 'object',
      properties: {
        ...SLIDE_COPY_PROPS,
        receiptMsgIds: { type: 'array', items: { type: 'integer' } },
      },
      required: ['headline', 'subhead', 'verdict'],
    },
    zeroContext: {
      type: 'object',
      properties: {
        ...SLIDE_COPY_PROPS,
        exhibits: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              msgId: { type: 'integer' },
              exhibitLabel: { type: 'string' },
              forensicNote: { type: 'string' },
            },
            required: ['msgId', 'exhibitLabel', 'forensicNote'],
          },
        },
      },
      required: ['headline', 'subhead', 'verdict', 'exhibits'],
    },
    wildestStories: {
      type: 'object',
      properties: {
        ...SLIDE_COPY_PROPS,
        stories: {
          type: 'array',
          description:
            'Top 2 to 3 funniest or most insane REAL-LIFE stories that actually happened to members of this group chat in 2026 (NOT news, Twitter posts, or podcasts). Ranked #1 (Story of the Year) to #3.',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              dateLabel: { type: 'string' },
              protagonist: { type: 'string' },
              recap: { type: 'string' },
              receiptMsgIds: {
                type: 'array',
                items: { type: 'integer' },
                description: '2 to 4 sequential verbatim msgIds showing the bombshell/setup and the group immediate reaction',
              },
            },
            required: ['title', 'dateLabel', 'protagonist', 'recap', 'receiptMsgIds'],
          },
        },
      },
      required: ['headline', 'subhead', 'verdict', 'stories'],
    },
    topPhotos: {
      type: 'object',
      properties: { ...SLIDE_COPY_PROPS },
      required: ['headline', 'subhead', 'verdict'],
    },
    chatEras: {
      type: 'object',
      properties: {
        ...SLIDE_COPY_PROPS,
        eras: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              range: { type: 'string' },
              startMonth: { type: 'integer' },
              endMonth: { type: 'integer' },
              title: { type: 'string' },
              summary: { type: 'string' },
              catchphrase: { type: 'string' },
            },
            required: ['range', 'startMonth', 'endMonth', 'title', 'summary', 'catchphrase'],
          },
        },
      },
      required: ['headline', 'subhead', 'verdict', 'eras'],
    },
    runningGags: {
      type: 'object',
      properties: {
        ...SLIDE_COPY_PROPS,
        gags: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              phrase: { type: 'string' },
              count: { type: 'integer' },
              topOffender: { type: 'string' },
              sharePct: { type: 'number' },
              context: { type: 'string' },
            },
            required: ['phrase', 'count', 'topOffender', 'sharePct', 'context'],
          },
        },
      },
      required: ['headline', 'subhead', 'verdict', 'gags'],
    },
    threeAmDemon: {
      type: 'object',
      properties: {
        ...SLIDE_COPY_PROPS,
        receiptMsgIds: { type: 'array', items: { type: 'integer' } },
      },
      required: ['headline', 'subhead', 'verdict'],
    },
    linkSpammer: {
      type: 'object',
      properties: {
        ...SLIDE_COPY_PROPS,
        receiptMsgId: { type: 'integer' },
      },
      required: ['headline', 'subhead', 'verdict'],
    },
    dirtyDeleter: {
      type: 'object',
      properties: { ...SLIDE_COPY_PROPS },
      required: ['headline', 'subhead', 'verdict'],
    },
    oneWordMerchant: {
      type: 'object',
      properties: { ...SLIDE_COPY_PROPS },
      required: ['headline', 'subhead', 'verdict'],
    },
    yapVsGhost: {
      type: 'object',
      properties: {
        ...SLIDE_COPY_PROPS,
        comebackMsgId: { type: 'integer' },
      },
      required: ['headline', 'subhead', 'verdict'],
    },
    leftOnCrickets: {
      type: 'object',
      properties: {
        ...SLIDE_COPY_PROPS,
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              msgId: { type: 'integer' },
              note: { type: 'string' },
            },
            required: ['msgId', 'note'],
          },
        },
      },
      required: ['headline', 'subhead', 'verdict', 'items'],
    },
  },
  required: [
    'opener',
    'macroChaos',
    'castHeadline',
    'castSubhead',
    'castVerdict',
    'cast',
    'diagnosis',
    'selectedDynamicSlides',
  ],
};

interface SlideCopyInput {
  headline: string;
  subhead?: string;
  verdict: string;
  suspenseSetupLine?: string;
  suspenseSetupSubline?: string;
}

export interface DeckBlueprint {
  opener: { headline: string; subhead: string; seasonSubtitle: string; verdict: string };
  macroChaos: { headline: string; subhead: string; verdict: string };
  castHeadline: string;
  castSubhead: string;
  castVerdict: string;
  cast: Array<{
    memberName: string;
    archetypeTitle: string;
    tagline: string;
    fullRoast: string;
    signatureStatLabel: string;
    signatureStatValue: string;
    signatureMsgId?: number;
  }>;
  diagnosis: {
    headline: string;
    subhead: string;
    verdict: string;
    diagnosisTitle: string;
    leakSurvivalPct: number;
    seasonRating: string;
    mvpName: string;
    mvpReason: string;
    biggestMenaceName: string;
    biggestMenaceReason: string;
    prediction2027: string;
    posterStats: Array<{ label: string; value: string }>;
  };
  selectedDynamicSlides: DynamicSlideKind[];
  theIncident?: SlideCopyInput & {
    spikeDate: string;
    episodeTitle: string;
    summary: string;
    receiptMsgIds: number[];
  };
  agedLikeMilk?: SlideCopyInput & {
    pairs: Array<{ label: string; beforeMsgId: number; afterMsgId: number; burn: string }>;
  };
  delusionIndex?: SlideCopyInput & {
    plannedCount: number;
    executedCount: number;
    items: Array<{
      planName: string;
      timesMentioned: number;
      outcome: string;
      receiptMsgId?: number;
    }>;
  };
  roomKillerMonologue?: SlideCopyInput & {
    roomKillerReceiptMsgId?: number;
    monologueReceiptMsgIds?: number[];
  };
  tapbackPolitics?: SlideCopyInput;
  secretOneOnOne?: SlideCopyInput & { receiptMsgIds?: number[] };
  zeroContext?: SlideCopyInput & {
    exhibits: Array<{ msgId: number; exhibitLabel: string; forensicNote: string }>;
  };
  wildestStories?: SlideCopyInput & {
    stories: Array<{
      title: string;
      dateLabel: string;
      protagonist: string;
      recap: string;
      receiptMsgIds: number[];
    }>;
  };
  topPhotos?: SlideCopyInput;
  chatEras?: SlideCopyInput & {
    eras: Array<{
      range: string;
      startMonth: number;
      endMonth: number;
      title: string;
      summary: string;
      catchphrase: string;
    }>;
  };
  runningGags?: SlideCopyInput & {
    gags: Array<{
      phrase: string;
      count: number;
      topOffender: string;
      sharePct: number;
      context: string;
    }>;
  };
  threeAmDemon?: SlideCopyInput & { receiptMsgIds?: number[] };
  linkSpammer?: SlideCopyInput & { receiptMsgId?: number };
  dirtyDeleter?: SlideCopyInput;
  oneWordMerchant?: SlideCopyInput;
  yapVsGhost?: SlideCopyInput & { comebackMsgId?: number };
  leftOnCrickets?: SlideCopyInput & {
    items: Array<{ msgId: number; note: string }>;
  };
}

interface Pass1ScoutOutput {
  traumaSkipDates: string[];
  traumaSkipNotes?: string[];
  candidateScores: Array<{ kind: DynamicSlideKind; score: number; rationale: string }>;
  bestSpikeEpisode: { date: string; topicSummary: string; receiptMsgIds: number[] };
  agedLikeMilkPairs: Array<{ label: string; beforeMsgId: number; afterMsgId: number; whyFunny: string }>;
  delusionPlans: {
    plannedCount: number;
    executedCount: number;
    items: Array<{ planName: string; timesMentioned: number; outcome: string; receiptMsgId?: number }>;
  };
  zeroContextBangers: Array<{ msgId: number; whyUnhinged: string }>;
  runningGags: Array<{ phrase: string; count: number; topOffender: string; sharePct: number; context: string }>;
  chatEras: Array<{ range: string; startMonth: number; endMonth: number; title: string; summary: string; catchphrase: string }>;
  castNotes: Array<{ memberName: string; comedyAngle: string; signatureMsgIds: number[] }>;
  bestReceiptPicks?: {
    roomKillerMsgId?: number;
    monologueMsgIds?: number[];
    linkSpammerMsgId?: number;
    threeAmMsgIds?: number[];
    secretPairMsgIds?: number[];
    ghostComebackMsgId?: number;
    cricketsMsgIds?: number[];
  };
}

// ---------------------------------------------------------------------------
// Deterministic Hydration (100% verbatim from SQLite, zero LLM quote fabrication)
// ---------------------------------------------------------------------------

export interface HydrationTelemetry {
  citedMsgIds: number;
  validMsgIds: number;
  droppedMsgIds: number;
  uniqueMsgIdsUsed: number;
}

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase() || '??';
}

function hydrateReceipt(
  msgId: number | undefined,
  prefix: string,
  chat: LoadedChatData,
  telemetry: HydrationTelemetry,
): HydratedReceipt | undefined {
  if (typeof msgId !== 'number' || !Number.isFinite(msgId)) return undefined;
  telemetry.citedMsgIds++;
  const raw = chat.messageById.get(msgId);
  if (!raw || !raw.text.trim()) {
    telemetry.droppedMsgIds++;
    return undefined;
  }
  telemetry.validMsgIds++;
  return {
    id: `${prefix}-${raw.msgId}`,
    msgId: raw.msgId,
    senderId: raw.senderId,
    senderName: raw.senderName,
    timestamp: raw.timestamp,
    displayTime: raw.displayTime,
    text: raw.text,
    tapbacks: raw.tapbackSummaries,
    totalTapbacks: raw.totalTapbacks,
    isFromMe: raw.isFromMe,
  };
}

function hydrateReceiptList(
  msgIds: number[] | undefined,
  fallbackIds: number[],
  prefix: string,
  maxCount: number,
  chat: LoadedChatData,
  telemetry: HydrationTelemetry,
): HydratedReceipt[] {
  const out: HydratedReceipt[] = [];
  const seen = new Set<number>();

  for (const id of msgIds ?? []) {
    if (seen.has(id)) continue;
    const h = hydrateReceipt(id, prefix, chat, telemetry);
    if (h) {
      seen.add(h.msgId);
      out.push(h);
      if (out.length >= maxCount) return out;
    }
  }

  if (out.length === 0) {
    for (const id of fallbackIds) {
      if (seen.has(id)) continue;
      const raw = chat.messageById.get(id);
      if (raw && raw.text.trim()) {
        seen.add(raw.msgId);
        out.push({
          id: `${prefix}-fb-${raw.msgId}`,
          msgId: raw.msgId,
          senderId: raw.senderId,
          senderName: raw.senderName,
          timestamp: raw.timestamp,
          displayTime: raw.displayTime,
          text: raw.text,
          tapbacks: raw.tapbackSummaries,
          totalTapbacks: raw.totalTapbacks,
          isFromMe: raw.isFromMe,
        });
        if (out.length >= maxCount) break;
      }
    }
  }
  return out;
}

function buildSuspense(copy: SlideCopyInput, suspenseBudget: { remaining: number }): SuspenseConfig | undefined {
  if (suspenseBudget.remaining <= 0) return undefined;
  const line = copy.suspenseSetupLine?.trim();
  if (!line) return undefined;
  suspenseBudget.remaining--;
  return {
    setupLine: line,
    setupSubline: copy.suspenseSetupSubline?.trim() || undefined,
    revealDelayMs: 2000,
  };
}

function sumMonths(monthlyCounts: { month: string; count: number }[], startMonth: number, endMonth: number): number {
  const s = Math.max(1, Math.min(12, Math.round(startMonth)));
  const e = Math.max(s, Math.min(12, Math.round(endMonth)));
  let total = 0;
  for (let m = s; m <= e; m++) {
    total += monthlyCounts[m - 1]?.count ?? 0;
  }
  return total;
}

export function assembleWrappedPayload(
  chat: LoadedChatData,
  forensics: ForensicComputationResult,
  blueprint: DeckBlueprint,
  curatedPhotos: HydratedPhotoReceipt[],
  pipelineUsed: PipelineMode,
  modelUsed: string,
): { payload: WrappedPayload; telemetry: HydrationTelemetry } {
  const { dossier, candidates } = forensics;
  const telemetry: HydrationTelemetry = {
    citedMsgIds: 0,
    validMsgIds: 0,
    droppedMsgIds: 0,
    uniqueMsgIdsUsed: 0,
  };

  // Build CastMember[] aligned deterministically with dossier.members
  const participantById = new Map(chat.participants.map((p) => [p.handleId, p]));
  const aiCastByLower = new Map(
    (blueprint.cast ?? []).map((c) => [c.memberName.trim().toLowerCase(), c]),
  );

  const cast: CastMember[] = dossier.members.map((mf, idx) => {
    const aiCast = aiCastByLower.get(mf.name.toLowerCase());
    const participant = participantById.get(mf.id);

    // Fallback signature receipt: most-reacted text message from this member
    let sigReceipt = hydrateReceipt(aiCast?.signatureMsgId, `rcpt-cast-${idx}`, chat, telemetry);
    if (!sigReceipt) {
      const bestMsg = chat.messages
        .filter((m) => m.senderId === mf.id && m.text.trim().length >= 8)
        .sort((a, b) => b.totalTapbacks - a.totalTapbacks || b.text.length - a.text.length)[0];
      if (bestMsg) {
        sigReceipt = {
          id: `rcpt-cast-fb-${bestMsg.msgId}`,
          msgId: bestMsg.msgId,
          senderId: bestMsg.senderId,
          senderName: bestMsg.senderName,
          timestamp: bestMsg.timestamp,
          displayTime: bestMsg.displayTime,
          text: bestMsg.text,
          tapbacks: bestMsg.tapbackSummaries,
          totalTapbacks: bestMsg.totalTapbacks,
          isFromMe: bestMsg.isFromMe,
        };
      }
    }

    return {
      id: mf.id,
      name: mf.name,
      initials: (() => {
        const res = resolveHandle(mf.id, chat.chatId);
        return res.initials || makeInitials(mf.name);
      })(),
      avatarUrl: participant?.avatarUrl,
      accentHue: CAST_ACCENT_HUES[idx % CAST_ACCENT_HUES.length],
      messageCount: mf.messageCount,
      sharePct: mf.sharePct,
      archetypeTitle: aiCast?.archetypeTitle?.trim() || 'Co-Defendant',
      tagline:
        aiCast?.tagline?.trim() ||
        `Sent ${mf.messageCount.toLocaleString()} messages (${mf.sharePct}% of the chat).`,
      fullRoast:
        aiCast?.fullRoast?.trim() ||
        `Accounted for ${mf.sharePct}% of all 2026 traffic with ${mf.laughsPer100} Laughs per 100 messages.`,
      signatureStatLabel: aiCast?.signatureStatLabel?.trim() || 'Messages Sent',
      signatureStatValue: aiCast?.signatureStatValue?.trim() || mf.messageCount.toLocaleString(),
      signatureReceipt: sigReceipt,
    };
  });

  // Assemble fixed opener + macro-chaos
  const slides: WrappedSlide[] = [
    {
      id: 'slide-opener',
      kind: 'opener',
      durationSec: 7,
      headline: blueprint.opener.headline.trim() || chat.chatName.toUpperCase(),
      subhead: blueprint.opener.subhead.trim() || 'Season 2026 — Unredacted Case File',
      verdict: blueprint.opener.verdict.trim(),
      chatName: chat.chatName,
      seasonSubtitle: blueprint.opener.seasonSubtitle.trim() || '2026 Forensic Season Finale',
      castCount: cast.length,
      totalMessages: dossier.totalMessages,
      activeDays: dossier.activeDays,
    },
    {
      id: 'slide-macro',
      kind: 'macro-chaos',
      durationSec: 8,
      headline: blueprint.macroChaos.headline.trim(),
      subhead: blueprint.macroChaos.subhead.trim(),
      verdict: blueprint.macroChaos.verdict.trim(),
      totalMessages: dossier.totalMessages,
      peakHourLabel: dossier.peakHourLabel,
      peakDayOfWeek: dossier.peakDayOfWeek,
      longestStreakDays: dossier.longestStreakDays,
      busiestMonth: candidates.busiestMonthFull,
      monthlyCounts: dossier.monthlyCounts,
    },
  ];

  // Hydrate selected dynamic slides (cap suspense to 4 reveals max)
  const suspenseBudget = { remaining: 4 };
  const chosenKinds = Array.from(new Set(blueprint.selectedDynamicSlides ?? [])).slice(0, 8);
  const addedDynamicKinds = new Set<SlideKind>();

  for (const kind of chosenKinds) {
    if (addedDynamicKinds.has(kind)) continue;

    switch (kind) {
      case 'the-incident': {
        const b = blueprint.theIncident;
        if (!b || candidates.spikeDays.length === 0) break;
        const spike =
          candidates.spikeDays.find((s) => s.date === b.spikeDate) || candidates.spikeDays[0];
        const receipts = hydrateReceiptList(
          b.receiptMsgIds,
          spike.highlightMsgIds,
          'rcpt-inc',
          3,
          chat,
          telemetry,
        );
        if (receipts.length === 0) break;
        slides.push({
          id: 'slide-incident',
          kind: 'the-incident',
          durationSec: 10,
          headline: b.headline,
          subhead: b.subhead || `${spike.count} messages in one day — ${spike.multiplier}× normal volume`,
          verdict: b.verdict,
          suspense: buildSuspense(b, suspenseBudget),
          dateLabel: spike.fullDateLabel,
          episodeTitle: b.episodeTitle,
          messageCount: spike.count,
          spikeMultiplier: spike.multiplier,
          summary: b.summary,
          receipts,
        });
        addedDynamicKinds.add(kind);
        break;
      }

      case 'aged-like-milk': {
        const b = blueprint.agedLikeMilk;
        if (!b?.pairs?.length) break;
        const hydratedPairs = [];
        for (let i = 0; i < b.pairs.length && hydratedPairs.length < 2; i++) {
          const p = b.pairs[i];
          const before = hydrateReceipt(p.beforeMsgId, `rcpt-milk-${i}a`, chat, telemetry);
          const after = hydrateReceipt(p.afterMsgId, `rcpt-milk-${i}b`, chat, telemetry);
          if (!before || !after || before.msgId === after.msgId) continue;
          const daysApart = Math.max(
            0,
            Math.round(
              Math.abs(new Date(after.timestamp).getTime() - new Date(before.timestamp).getTime()) /
                86_400_000,
            ),
          );
          hydratedPairs.push({
            id: `milk-${i + 1}`,
            label: p.label,
            daysApart,
            before,
            after,
            burn: p.burn,
          });
        }
        if (hydratedPairs.length === 0) break;
        slides.push({
          id: 'slide-aged',
          kind: 'aged-like-milk',
          durationSec: 11,
          headline: b.headline,
          subhead: b.subhead,
          verdict: b.verdict,
          suspense: buildSuspense(b, suspenseBudget),
          pairs: hydratedPairs,
        });
        addedDynamicKinds.add(kind);
        break;
      }

      case 'delusion-index': {
        const b = blueprint.delusionIndex;
        if (!b?.items?.length) break;
        slides.push({
          id: 'slide-delusion',
          kind: 'delusion-index',
          durationSec: 10,
          headline: b.headline,
          subhead: b.subhead,
          verdict: b.verdict,
          suspense: buildSuspense(b, suspenseBudget),
          plannedCount: Math.max(b.plannedCount, b.items.length),
          executedCount: Math.max(0, b.executedCount),
          items: b.items.slice(0, 4).map((it, idx) => ({
            planName: it.planName,
            timesMentioned: Math.max(1, it.timesMentioned),
            outcome: it.outcome,
            receipt: hydrateReceipt(it.receiptMsgId, `rcpt-del-${idx}`, chat, telemetry),
          })),
        });
        addedDynamicKinds.add(kind);
        break;
      }

      case 'room-killer-monologue': {
        const b = blueprint.roomKillerMonologue;
        if (!b || !candidates.topRoomKiller || !candidates.longestMonologue) break;
        const rkFallback = candidates.topRoomKiller.topKillMsgId
          ? [candidates.topRoomKiller.topKillMsgId]
          : [];
        const rkReceipt = hydrateReceiptList(
          b.roomKillerReceiptMsgId ? [b.roomKillerReceiptMsgId] : [],
          rkFallback,
          'rcpt-rk',
          1,
          chat,
          telemetry,
        )[0];
        const monoFallbacks = [
          candidates.longestMonologue.msgIds[0],
          candidates.longestMonologue.msgIds[candidates.longestMonologue.msgIds.length - 1],
        ].filter((v): v is number => typeof v === 'number');
        const monoReceipts = hydrateReceiptList(
          b.monologueReceiptMsgIds,
          monoFallbacks,
          'rcpt-mono',
          2,
          chat,
          telemetry,
        );
        slides.push({
          id: 'slide-room-killer',
          kind: 'room-killer-monologue',
          durationSec: 10,
          headline: b.headline,
          subhead: b.subhead,
          verdict: b.verdict,
          suspense: buildSuspense(b, suspenseBudget),
          roomKiller: {
            name: candidates.topRoomKiller.name,
            killCount: candidates.topRoomKiller.killCount,
            killRatePct: candidates.topRoomKiller.killRatePct,
            receipt: rkReceipt,
          },
          monologue: {
            name: candidates.longestMonologue.senderName,
            consecutiveCount: candidates.longestMonologue.consecutiveCount,
            durationMins: candidates.longestMonologue.durationMins,
            receipts: monoReceipts,
          },
        });
        addedDynamicKinds.add(kind);
        break;
      }

      case 'tapback-politics': {
        const b = blueprint.tapbackPolitics;
        if (!b || dossier.members.length < 2) break;
        const eligible = dossier.members.filter((m) => m.messageCount >= 15);
        const pool = eligible.length >= 2 ? eligible : dossier.members;
        const comedian = [...pool].sort((a, b2) => b2.laughsPer100 - a.laughsPer100)[0];
        const voidScreamer = [...pool].sort((a, b2) => a.reactionRatePct - b2.reactionRatePct)[0];
        const hater = [...dossier.members].sort(
          (a, b2) => b2.dislikesAndQuestionsGiven - a.dislikesAndQuestionsGiven,
        )[0];
        const lopsided = candidates.lopsidedTapbackPair ?? {
          fromName: dossier.members[0].name,
          toName: dossier.members[1].name,
          given: dossier.tapbackPairs[0]?.total ?? 0,
          returned: 0,
          tapbackLabel: 'Tapbacks',
        };
        if (comedian.laughsReceived === 0 && lopsided.given === 0) break;
        slides.push({
          id: 'slide-tapback',
          kind: 'tapback-politics',
          durationSec: 9,
          headline: b.headline,
          subhead: b.subhead,
          verdict: b.verdict,
          suspense: buildSuspense(b, suspenseBudget),
          comedian: {
            name: comedian.name,
            laughsPer100: comedian.laughsPer100,
            totalLaughs: comedian.laughsReceived,
          },
          voidScreamer: {
            name: voidScreamer.name,
            reactionRatePct: voidScreamer.reactionRatePct,
            totalSent: voidScreamer.messageCount,
          },
          secretHater:
            hater && hater.dislikesAndQuestionsGiven >= 3
              ? { name: hater.name, dislikesAndQuestions: hater.dislikesAndQuestionsGiven }
              : undefined,
          lopsidedPair: lopsided,
        });
        addedDynamicKinds.add(kind);
        break;
      }

      case 'secret-one-on-one': {
        const b = blueprint.secretOneOnOne;
        if (!b || !candidates.topSecretPair) break;
        const receipts = hydrateReceiptList(
          b.receiptMsgIds,
          candidates.topSecretPair.rallyMsgIds,
          'rcpt-1on1',
          3,
          chat,
          telemetry,
        );
        slides.push({
          id: 'slide-secret-pair',
          kind: 'secret-one-on-one',
          durationSec: 9,
          headline: b.headline,
          subhead: b.subhead,
          verdict: b.verdict,
          suspense: buildSuspense(b, suspenseBudget),
          memberA: candidates.topSecretPair.memberA,
          memberB: candidates.topSecretPair.memberB,
          pairSharePct: candidates.topSecretPair.sharePct,
          longestRally: candidates.topSecretPair.longestRally,
          receipts,
        });
        addedDynamicKinds.add(kind);
        break;
      }

      case 'zero-context': {
        const b = blueprint.zeroContext;
        if (!b?.exhibits?.length) break;
        const hydrated = [];
        for (let i = 0; i < b.exhibits.length && hydrated.length < 3; i++) {
          const ex = b.exhibits[i];
          const r = hydrateReceipt(ex.msgId, `rcpt-zc-${i}`, chat, telemetry);
          if (!r) continue;
          hydrated.push({
            ...r,
            exhibitLabel: ex.exhibitLabel,
            forensicNote: ex.forensicNote,
          });
        }
        if (hydrated.length === 0) break;
        slides.push({
          id: 'slide-zero-context',
          kind: 'zero-context',
          durationSec: 10,
          headline: b.headline,
          subhead: b.subhead,
          verdict: b.verdict,
          suspense: buildSuspense(b, suspenseBudget),
          receipts: hydrated,
        });
        addedDynamicKinds.add(kind);
        break;
      }

      case 'wildest-stories': {
        const b = blueprint.wildestStories;
        if (!b?.stories?.length) break;
        const hydratedStories = [];
        for (let i = 0; i < b.stories.length && hydratedStories.length < 3; i++) {
          const st = b.stories[i];
          const receipts = (st.receiptMsgIds ?? [])
            .map((id) => hydrateReceipt(id, `rcpt-story-${i}-${id}`, chat, telemetry))
            .filter((r): r is HydratedReceipt => Boolean(r))
            .sort((a, b2) => {
              const aMs = chat.messageById.get(a.msgId)?.timestampMs ?? Date.parse(a.timestamp);
              const bMs = chat.messageById.get(b2.msgId)?.timestampMs ?? Date.parse(b2.timestamp);
              return aMs - bMs || a.msgId - b2.msgId;
            })
            .slice(0, 4);
          if (receipts.length === 0) continue;
          hydratedStories.push({
            id: `story-${i + 1}`,
            rank: hydratedStories.length + 1,
            title: st.title.trim(),
            dateLabel: st.dateLabel.trim(),
            protagonist: st.protagonist.trim(),
            recap: st.recap.trim(),
            receipts,
          });
        }
        if (hydratedStories.length === 0) break;
        slides.push({
          id: 'slide-wildest-stories',
          kind: 'wildest-stories',
          durationSec: 12,
          headline: b.headline,
          subhead: b.subhead,
          verdict: b.verdict,
          suspense: buildSuspense(b, suspenseBudget),
          stories: hydratedStories,
        });
        addedDynamicKinds.add(kind);
        break;
      }

      case 'top-photos': {
        if (curatedPhotos.length === 0) break;
        const b = blueprint.topPhotos;
        slides.push({
          id: 'slide-photos',
          kind: 'top-photos',
          durationSec: 11,
          headline: b?.headline || 'HALL OF RECEIPTS: PHOTOGRAPHIC EVIDENCE',
          subhead:
            b?.subhead ||
            `Top-reacted photos from ${dossier.year} (${dossier.totalAttachments} total attachments)`,
          verdict:
            b?.verdict ||
            'Photographic evidence that would require sworn testimony to explain to HR.',
          suspense: b ? buildSuspense(b, suspenseBudget) : undefined,
          photos: curatedPhotos,
        });
        addedDynamicKinds.add(kind);
        break;
      }

      case 'chat-eras': {
        const b = blueprint.chatEras;
        if (!b?.eras?.length) break;
        slides.push({
          id: 'slide-eras',
          kind: 'chat-eras',
          durationSec: 11,
          headline: b.headline,
          subhead: b.subhead,
          verdict: b.verdict,
          eras: b.eras.slice(0, 4).map((e) => ({
            range: e.range,
            title: e.title,
            summary: e.summary,
            catchphrase: e.catchphrase,
            messageVolume: sumMonths(dossier.monthlyCounts, e.startMonth, e.endMonth),
          })),
        });
        addedDynamicKinds.add(kind);
        break;
      }

      case 'running-gags': {
        const b = blueprint.runningGags;
        if (!b?.gags?.length) break;
        slides.push({
          id: 'slide-gags',
          kind: 'running-gags',
          durationSec: 9,
          headline: b.headline,
          subhead: b.subhead,
          verdict: b.verdict,
          gags: b.gags.slice(0, 4),
        });
        addedDynamicKinds.add(kind);
        break;
      }

      case 'three-am-demon': {
        const b = blueprint.threeAmDemon;
        if (!b || !candidates.topThreeAmDemon) break;
        const receipts = hydrateReceiptList(
          b.receiptMsgIds,
          candidates.topThreeAmDemon.sampleMsgIds,
          'rcpt-3am',
          2,
          chat,
          telemetry,
        );
        slides.push({
          id: 'slide-three-am',
          kind: 'three-am-demon',
          durationSec: 9,
          headline: b.headline,
          subhead: b.subhead,
          verdict: b.verdict,
          suspense: buildSuspense(b, suspenseBudget),
          culpritName: candidates.topThreeAmDemon.senderName,
          lateNightPct: candidates.topThreeAmDemon.lateNightPct,
          lateNightCount: candidates.topThreeAmDemon.lateNightCount,
          peakLateHour: candidates.topThreeAmDemon.peakLateHour,
          receipts,
        });
        addedDynamicKinds.add(kind);
        break;
      }

      case 'link-spammer': {
        const b = blueprint.linkSpammer;
        if (!b || !candidates.topLinkSpammer) break;
        const receipt = hydrateReceiptList(
          b.receiptMsgId ? [b.receiptMsgId] : [],
          candidates.topLinkSpammer.sampleIgnoredMsgIds,
          'rcpt-link',
          1,
          chat,
          telemetry,
        )[0];
        slides.push({
          id: 'slide-link-spammer',
          kind: 'link-spammer',
          durationSec: 9,
          headline: b.headline,
          subhead: b.subhead,
          verdict: b.verdict,
          suspense: buildSuspense(b, suspenseBudget),
          culpritName: candidates.topLinkSpammer.senderName,
          platformLabel: candidates.topLinkSpammer.topPlatformLabel,
          totalSent: candidates.topLinkSpammer.totalSent,
          ignoredCount: candidates.topLinkSpammer.ignoredCount,
          ignoreRatePct: candidates.topLinkSpammer.ignoreRatePct,
          domainBreakdown: candidates.topLinkSpammer.domainBreakdown,
          receipt,
        });
        addedDynamicKinds.add(kind);
        break;
      }

      case 'dirty-deleter': {
        const b = blueprint.dirtyDeleter;
        if (!b || (dossier.totalRetracted === 0 && dossier.totalEdited === 0)) break;
        const byRetracted = [...dossier.members].sort((a, b2) => b2.retractedCount - a.retractedCount);
        const byEdited = [...dossier.members].sort((a, b2) => b2.editedCount - a.editedCount);
        slides.push({
          id: 'slide-dirty-deleter',
          kind: 'dirty-deleter',
          durationSec: 8,
          headline: b.headline,
          subhead: b.subhead,
          verdict: b.verdict,
          suspense: buildSuspense(b, suspenseBudget),
          cowardName: byRetracted[0].name,
          retractedCount: byRetracted[0].retractedCount,
          editorName: byEdited[0].name,
          editedCount: byEdited[0].editedCount,
          totalRetracted: dossier.totalRetracted,
          leaderboard: byRetracted.map((m) => ({
            name: m.name,
            retracted: m.retractedCount,
            edited: m.editedCount,
          })),
        });
        addedDynamicKinds.add(kind);
        break;
      }

      case 'one-word-merchant': {
        const b = blueprint.oneWordMerchant;
        if (!b || dossier.members.length < 2) break;
        const merchant = [...dossier.members].sort((a, b2) => b2.oneWordPct - a.oneWordPct)[0];
        const essayist = [...dossier.members].sort((a, b2) => b2.avgWordsPerMsg - a.avgWordsPerMsg)[0];
        slides.push({
          id: 'slide-one-word',
          kind: 'one-word-merchant',
          durationSec: 8,
          headline: b.headline,
          subhead: b.subhead,
          verdict: b.verdict,
          suspense: buildSuspense(b, suspenseBudget),
          merchantName: merchant.name,
          oneWordPct: merchant.oneWordPct,
          topWords: merchant.topOneWords.slice(0, 4),
          essayWriterName: essayist.name,
          avgWordsPerMsg: essayist.avgWordsPerMsg,
        });
        addedDynamicKinds.add(kind);
        break;
      }

      case 'yap-vs-ghost': {
        const b = blueprint.yapVsGhost;
        if (!b || !candidates.topGhost || dossier.members.length < 2) break;
        const yapKing = dossier.members[0];
        const comebackReceipt = hydrateReceiptList(
          b.comebackMsgId ? [b.comebackMsgId] : [],
          candidates.topGhost.comebackMsgId ? [candidates.topGhost.comebackMsgId] : [],
          'rcpt-ghost',
          1,
          chat,
          telemetry,
        )[0];
        slides.push({
          id: 'slide-yap-ghost',
          kind: 'yap-vs-ghost',
          durationSec: 9,
          headline: b.headline,
          subhead: b.subhead,
          verdict: b.verdict,
          suspense: buildSuspense(b, suspenseBudget),
          yapKing: {
            name: yapKing.name,
            count: yapKing.messageCount,
            sharePct: yapKing.sharePct,
          },
          ghost: {
            name: candidates.topGhost.senderName,
            silentDays: candidates.topGhost.silentDays,
            comebackReceipt,
          },
        });
        addedDynamicKinds.add(kind);
        break;
      }

      case 'left-on-crickets': {
        const b = blueprint.leftOnCrickets;
        if (!b?.items?.length) break;
        const cricketMap = new Map(candidates.leftOnCrickets.map((c) => [c.msgId, c]));
        const hydrated = [];
        for (let i = 0; i < b.items.length && hydrated.length < 3; i++) {
          const item = b.items[i];
          const r = hydrateReceipt(item.msgId, `rcpt-crick-${i}`, chat, telemetry);
          if (!r) continue;
          const dur = cricketMap.get(item.msgId)?.silenceDuration || '6h+';
          hydrated.push({
            ...r,
            silenceDuration: dur,
            note: item.note,
          });
        }
        if (hydrated.length === 0) break;
        slides.push({
          id: 'slide-crickets',
          kind: 'left-on-crickets',
          durationSec: 9,
          headline: b.headline,
          subhead: b.subhead,
          verdict: b.verdict,
          suspense: buildSuspense(b, suspenseBudget),
          receipts: hydrated,
        });
        addedDynamicKinds.add(kind);
        break;
      }
    }
  }

  // If Vision curated great photos and the editor forgot to list 'top-photos', append it!
  if (curatedPhotos.length > 0 && !addedDynamicKinds.has('top-photos')) {
    slides.push({
      id: 'slide-photos',
      kind: 'top-photos',
      durationSec: 11,
      headline: blueprint.topPhotos?.headline || 'HALL OF RECEIPTS: PHOTOGRAPHIC EVIDENCE',
      subhead:
        blueprint.topPhotos?.subhead ||
        `Top-reacted photos from ${dossier.year}`,
      verdict:
        blueprint.topPhotos?.verdict ||
        'Real photographs archived permanently in ~/Library/Messages/Attachments.',
      photos: curatedPhotos,
    });
  }

  // Fixed closing anchors: cast-grid + diagnosis
  slides.push(
    {
      id: 'slide-cast',
      kind: 'cast-grid',
      durationSec: 12,
      headline: blueprint.castHeadline.trim() || 'SEASON 2026 CAST MUGSHOTS',
      subhead:
        blueprint.castSubhead.trim() ||
        'Click any defendant for the full case file & 9:16 roast card',
      verdict: blueprint.castVerdict.trim(),
      members: cast,
    },
    {
      id: 'slide-diagnosis',
      kind: 'diagnosis',
      durationSec: 11,
      headline: blueprint.diagnosis.headline.trim(),
      subhead: blueprint.diagnosis.subhead.trim() || 'Official 2026 Season Finale Diagnosis',
      verdict: blueprint.diagnosis.verdict.trim(),
      diagnosisTitle: blueprint.diagnosis.diagnosisTitle.trim(),
      leakSurvivalPct: Math.max(0, Math.min(100, Math.round(blueprint.diagnosis.leakSurvivalPct))),
      seasonRating: blueprint.diagnosis.seasonRating.trim(),
      mvp: {
        name: blueprint.diagnosis.mvpName.trim(),
        reason: blueprint.diagnosis.mvpReason.trim(),
      },
      biggestMenace: {
        name: blueprint.diagnosis.biggestMenaceName.trim(),
        reason: blueprint.diagnosis.biggestMenaceReason.trim(),
      },
      prediction2027: blueprint.diagnosis.prediction2027.trim(),
      posterStats: (blueprint.diagnosis.posterStats ?? []).slice(0, 4),
    },
  );

  // Count unique msgIds across all slides for eval telemetry
  const usedIds = new Set<number>();
  const collectReceipt = (r?: { msgId: number }) => {
    if (r) usedIds.add(r.msgId);
  };
  for (const s of slides) {
    if ('receipts' in s && Array.isArray(s.receipts)) {
      for (const r of s.receipts) collectReceipt(r);
    }
    if ('receipt' in s && s.receipt) collectReceipt(s.receipt);
    if (s.kind === 'aged-like-milk') {
      for (const p of s.pairs) {
        collectReceipt(p.before);
        collectReceipt(p.after);
      }
    }
    if (s.kind === 'delusion-index') {
      for (const it of s.items) collectReceipt(it.receipt);
    }
    if (s.kind === 'room-killer-monologue') {
      collectReceipt(s.roomKiller.receipt);
      for (const r of s.monologue.receipts) collectReceipt(r);
    }
    if (s.kind === 'yap-vs-ghost') {
      collectReceipt(s.ghost.comebackReceipt);
    }
    if (s.kind === 'cast-grid') {
      for (const m of s.members) collectReceipt(m.signatureReceipt);
    }
  }
  telemetry.uniqueMsgIdsUsed = usedIds.size;

  return {
    payload: {
      chatId: chat.chatId,
      chatName: chat.chatName,
      source: chat.source,
      isDemo: false,
      year: TARGET_YEAR,
      generatedAt: new Date().toISOString(),
      pipelineUsed,
      modelUsed,
      cast,
      slides,
      forensics: dossier,
    },
    telemetry,
  };
}

export function buildCompactCandidatesSummary(forensics: ForensicComputationResult): string {
  const { dossier, candidates } = forensics;
  return JSON.stringify(
    {
      dossier: {
        ...dossier,
        // Omit 7x24 heatmap raw matrix and raw zScore from prompt so the model uses plain-English multipliers
        heatmap7x24: undefined,
        topSpikeDays: dossier.topSpikeDays.map(({ date, displayDate, count, multiplier }) => ({
          date,
          displayDate,
          count,
          multiplier,
        })),
      },
      candidates: {
        busiestMonthFull: candidates.busiestMonthFull,
        spikeDays: candidates.spikeDays.map(({ date, displayDate, count, multiplier, highlightMsgIds }) => ({
          date,
          displayDate,
          count,
          multiplier,
          highlightMsgIds,
        })),
        topRoomKiller: candidates.topRoomKiller,
        longestMonologue: candidates.longestMonologue
          ? {
              ...candidates.longestMonologue,
              msgIds: candidates.longestMonologue.msgIds.slice(0, 12),
            }
          : null,
        topLinkSpammer: candidates.topLinkSpammer,
        topGhost: candidates.topGhost,
        topThreeAmDemon: candidates.topThreeAmDemon,
        lopsidedTapbackPair: candidates.lopsidedTapbackPair,
        topSecretPair: candidates.topSecretPair,
        leftOnCrickets: candidates.leftOnCrickets.slice(0, 8),
        mostReactedMsgIds: candidates.mostReactedMsgIds.slice(0, 20),
        hasPhotos: candidates.topPhotos.length > 0,
      },
    },
    null,
    2,
  );
}

/**
 * Builds a verbatim SQLite receipt ledger for Pass 2 (Comedy Editor) containing every msgId
 * surfaced by Pass 1 or deterministic forensics, plus +/- 1 neighboring context message.
 */
function buildVerbatimLedgerForEditor(
  chat: LoadedChatData,
  forensics: ForensicComputationResult,
  scout: Pass1ScoutOutput,
): string {
  const targetIds = new Set<number>();
  const addId = (id?: number) => {
    if (typeof id === 'number' && chat.messageById.has(id)) targetIds.add(id);
  };

  for (const id of scout.bestSpikeEpisode?.receiptMsgIds ?? []) addId(id);
  for (const p of scout.agedLikeMilkPairs ?? []) {
    addId(p.beforeMsgId);
    addId(p.afterMsgId);
  }
  for (const it of scout.delusionPlans?.items ?? []) addId(it.receiptMsgId);
  for (const z of scout.zeroContextBangers ?? []) addId(z.msgId);
  for (const cn of scout.castNotes ?? []) {
    for (const id of cn.signatureMsgIds ?? []) addId(id);
  }
  addId(scout.bestReceiptPicks?.roomKillerMsgId);
  for (const id of scout.bestReceiptPicks?.monologueMsgIds ?? []) addId(id);
  addId(scout.bestReceiptPicks?.linkSpammerMsgId);
  for (const id of scout.bestReceiptPicks?.threeAmMsgIds ?? []) addId(id);
  for (const id of scout.bestReceiptPicks?.secretPairMsgIds ?? []) addId(id);
  addId(scout.bestReceiptPicks?.ghostComebackMsgId);
  for (const id of scout.bestReceiptPicks?.cricketsMsgIds ?? []) addId(id);

  // Also include deterministic candidate IDs
  for (const sd of forensics.candidates.spikeDays) {
    for (const id of sd.highlightMsgIds) addId(id);
  }
  addId(forensics.candidates.topRoomKiller?.topKillMsgId);
  for (const id of forensics.candidates.longestMonologue?.msgIds.slice(0, 8) ?? []) addId(id);
  for (const id of forensics.candidates.topLinkSpammer?.sampleIgnoredMsgIds.slice(0, 6) ?? [])
    addId(id);
  for (const id of forensics.candidates.topThreeAmDemon?.sampleMsgIds.slice(0, 6) ?? []) addId(id);
  for (const id of forensics.candidates.topSecretPair?.rallyMsgIds.slice(0, 6) ?? []) addId(id);
  addId(forensics.candidates.topGhost?.comebackMsgId);
  for (const c of forensics.candidates.leftOnCrickets.slice(0, 6)) addId(c.msgId);
  for (const id of forensics.candidates.mostReactedMsgIds.slice(0, 15)) addId(id);

  // Build index lookup to include +/- 1 neighbor context line
  const indexById = new Map<number, number>();
  chat.messages.forEach((m, i) => indexById.set(m.msgId, i));

  const expandedIndices = new Set<number>();
  for (const id of targetIds) {
    const idx = indexById.get(id);
    if (idx === undefined) continue;
    if (idx > 0) expandedIndices.add(idx - 1);
    expandedIndices.add(idx);
    if (idx + 1 < chat.messages.length) expandedIndices.add(idx + 1);
  }

  return Array.from(expandedIndices)
    .sort((a, b) => a - b)
    .map((idx) => formatMessageLine(chat.messages[idx]))
    .join('\n');
}

// ---------------------------------------------------------------------------
// Pipeline Runners (single-pass & writers-room)
// ---------------------------------------------------------------------------

export interface GenerationResult {
  payload: WrappedPayload;
  telemetry: HydrationTelemetry;
  latencyMs: number;
}

export async function generateWrappedWithGemini(
  chat: LoadedChatData,
  forensics: ForensicComputationResult,
  pipeline: PipelineMode = 'single-pass',
): Promise<GenerationResult> {
  const startedAt = Date.now();
  const ai = createGenAIClient();
  const transcript = buildTranscriptText(chat, forensics);
  const dossierJson = buildCompactCandidatesSummary(forensics);

  if (pipeline === 'single-pass') {
    const [curatedPhotos, interaction] = await Promise.all([
      analyzeTopPhotos(ai, forensics.candidates.topPhotos),
      ai.interactions.create({
        model: MODEL_NEON,
        system_instruction: `${VOICE_AND_GUARDRAILS}

You are the Head Writer & Forensic Editor for "Group Chat Wrapped 2026".
You will receive the complete 2026 ForensicDossier JSON and the full verbatim 2026 iMessage transcript.
Evaluate the 17 dynamic candidate slide modules and select ONLY the strongest 6 to 8 dynamic slides where this specific chat has undeniable, hilarious receipts. Never force a weak slide.
WILDEST STORIES PRIORITY RULE: ALWAYS include "wildest-stories" whenever the 2026 transcript contains 2 to 3 genuinely wild, funny, or insane REAL-LIFE stories that actually happened to members of this chat (travel disasters, night-out chaos, absurd encounters, dating/sports mishaps, weird coincidences, funny injuries/accidents, outrageous purchases) — even if the story was only 15 to 40 messages on an ordinary day! STRICT FILTER: ONLY real-life stories someone in the chat actually lived or told about themselves/friends (NEVER reacting to news headlines, Twitter posts, or podcasts, and NEVER genuine personal tragedy/trauma). For each story, write a crisp 2-sentence deadpan recap and cite 2 to 4 sequential verbatim msgIds (setup/bombshell -> twist -> immediate group reaction).
Put suspenseSetupLine + suspenseSetupSubline on 3 to 4 of your punchiest reveal slides (leave blank on the rest).
Populate the matching JSON fields for every slide in selectedDynamicSlides, plus opener, macroChaos, cast (every member in dossier.members), and diagnosis.`,
        input: `GROUP CHAT: "${chat.chatName}" (Year 2026)

=== DETERMINISTIC FORENSIC DOSSIER & CANDIDATES ===
${dossierJson}

=== FULL 2026 VERBATIM TRANSCRIPT ===
${transcript}`,
        generation_config: {
          thinking_level: 'medium',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: DECK_BLUEPRINT_SCHEMA,
        },
        // Store the interaction server-side so users can ask follow-up questions
        // via previous_interaction_id without re-uploading the full 2026 transcript!
        store: true,
      }),
    ]);

    const blueprint = parseJsonResponse<DeckBlueprint>(
      extractInteractionText(interaction),
      'single-pass',
    );
    const { payload, telemetry } = assembleWrappedPayload(
      chat,
      forensics,
      blueprint,
      curatedPhotos,
      'single-pass',
      `${MODEL_NEON} (single-pass) + ${MODEL_HYDROGEN} (vision)`,
    );
    if (interaction.id) {
      payload.interactionId = interaction.id;
    }
    return { payload, telemetry, latencyMs: Date.now() - startedAt };
  }

  // Pipeline 2: "writers-room" (Pass 1 Scout on gemini-4-hydrogen -> Pass 2 Comedy Editor on gemini-4-neon)
  const [curatedPhotos, pass1Interaction] = await Promise.all([
    analyzeTopPhotos(ai, forensics.candidates.topPhotos),
    ai.interactions.create({
      model: MODEL_HYDROGEN,
      system_instruction: `${VOICE_AND_GUARDRAILS}

You are PASS 1 (THE FORENSIC SCOUT) in a two-pass Comedy Writers' Room.
Your job is to read the ENTIRE 2026 transcript and ForensicDossier, mine raw verbatim msgId receipts, identify any trauma-tainted dates/threads to strictly exclude, and score all 16 dynamic candidate modules (0–10) based on how undeniable and funny the real evidence is in this chat.
Mine:
- bestSpikeEpisode: best non-traumatic spike day & its 2–4 funniest msgIds.
- agedLikeMilkPairs: 2–3 pairs of earlier bold declarations vs later hilariously contradictory msgIds (with exact msgIds).
- delusionPlans: trips, dinners, projects, or promises talked about repeatedly that never happened (or flopped).
- zeroContextBangers: 3–5 standalone absurd/unhinged lines that sound insane without context.
- runningGags: recurring jokes/phrases backed by dossier signatureWords & transcript.
- chatEras: 3–4 chronological eras across 2026 with month ranges (1..12).
- castNotes: every member's funniest recurring flaw + 2–3 candidate signature msgIds.
- bestReceiptPicks: best msgIds for room killer, monologue, link spammer, 3am demon, secret 1-on-1, ghost comeback, and left on crickets.`,
      input: `GROUP CHAT: "${chat.chatName}" (Year 2026)

=== DETERMINISTIC FORENSIC DOSSIER & CANDIDATES ===
${dossierJson}

=== FULL 2026 VERBATIM TRANSCRIPT ===
${transcript}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: PASS1_SCOUT_SCHEMA,
      },
      store: false,
    }),
  ]);

  const scout = parseJsonResponse<Pass1ScoutOutput>(
    extractInteractionText(pass1Interaction),
    'writers-room:pass1',
  );

  const verbatimLedger = buildVerbatimLedgerForEditor(chat, forensics, scout);
  const photosContext =
    curatedPhotos.length > 0
      ? JSON.stringify(
          curatedPhotos.map((p) => ({
            attachmentId: p.attachmentId,
            senderName: p.senderName,
            displayTime: p.displayTime,
            totalTapbacks: p.totalTapbacks,
            caption: p.caption,
            topReply: p.topReply,
          })),
          null,
          2,
        )
      : 'No curated photos available (do NOT select top-photos).';

  const pass2Interaction = await ai.interactions.create({
    model: MODEL_NEON,
    system_instruction: `${VOICE_AND_GUARDRAILS}

You are PASS 2 (THE RUTHLESS COMEDY EDITOR) in a two-pass Writers' Room.
Your Scout already read the entire 2026 transcript and mined candidate receipts. Now YOU make the final editorial cut:
1. Ruthlessly KILL weak or repetitive modules. Pick ONLY the 6 to 8 strongest, most laugh-out-loud dynamic slides in selectedDynamicSlides.
2. DEDUPLICATE quotes: never reuse the same msgId across two different dynamic slides.
3. Add 2-beat suspense (suspenseSetupLine + suspenseSetupSubline) to the 3 or 4 biggest punchline reveals ONLY (leave empty on other slides).
4. Write devastating Tabloid Headlines (ALL CAPS, 3–8 words) + Deadpan Forensic verdicts and cast roasts. Every roast must cite real facts from the ForensicDossier and real msgIds from the Verbatim Receipt Ledger.
5. Respect traumaSkipDates from the Scout — never touch them.
6. Ensure every member in dossier.members appears in the cast array with exact spelling.`,
    input: `GROUP CHAT: "${chat.chatName}" (Year 2026)

=== DETERMINISTIC FORENSIC DOSSIER ===
${dossierJson}

=== PASS 1 SCOUT REPORT ===
${JSON.stringify(scout, null, 2)}

=== CURATED VISION PHOTOS ===
${photosContext}

=== VERBATIM SQLITE RECEIPT LEDGER (ONLY CITE msgIds FROM HERE) ===
${verbatimLedger}`,
    generation_config: {
      thinking_level: 'medium',
    },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: DECK_BLUEPRINT_SCHEMA,
    },
    store: false,
  });

  const blueprint = parseJsonResponse<DeckBlueprint>(
    extractInteractionText(pass2Interaction),
    'writers-room:pass2',
  );

  const { payload, telemetry } = assembleWrappedPayload(
    chat,
    forensics,
    blueprint,
    curatedPhotos,
    'writers-room',
    `${MODEL_HYDROGEN} (scout+vision) -> ${MODEL_NEON} (editor)`,
  );

  return { payload, telemetry, latencyMs: Date.now() - startedAt };
}

// ---------------------------------------------------------------------------
// Cache Helpers (.cache/wrapped/<chatId>-<pipeline>.json)
// ---------------------------------------------------------------------------

export function getWrappedCachePath(chatId: string, pipeline: PipelineMode): string {
  return path.join(WRAPPED_CACHE_DIR, `${safeCacheKey(chatId)}-${pipeline}.json`);
}

export function readCachedWrapped(chatId: string, pipeline: PipelineMode): WrappedPayload | null {
  const file = getWrappedCachePath(chatId, pipeline);
  try {
    if (!fs.existsSync(file)) return null;
    const raw = fs.readFileSync(file, 'utf8');
    return JSON.parse(raw) as WrappedPayload;
  } catch {
    return null;
  }
}

export function writeCachedWrapped(
  chatId: string,
  pipeline: PipelineMode,
  payload: WrappedPayload,
): void {
  fs.mkdirSync(WRAPPED_CACHE_DIR, { recursive: true });
  const file = getWrappedCachePath(chatId, pipeline);
  fs.writeFileSync(file, JSON.stringify(payload, null, 2), 'utf8');
}

// ---------------------------------------------------------------------------
// Stateful Follow-up Q&A Session (Gemini 4 Neon + previous_interaction_id)
// ---------------------------------------------------------------------------

const ASK_SESSION_CACHE_DIR = path.join(CACHE_DIR, 'sessions');

const ASK_CHAT_SYSTEM_INSTRUCTION = `
You are the sharp, deadpan forensic analyst who has already read every single 2026 message and stat from this Apple Messages group chat.
The user is now asking you follow-up questions to pull receipts, check claims, explore inside jokes, or dig deeper into specific people, dates, or topics.

RULES:
- Ground every answer in the actual 2026 transcript and stats already loaded in this session.
- Quote verbatim messages with exact sender name and date/time whenever relevant (never fabricate or embellish quotes).
- Keep answers crisp, readable, well-structured (bullet points or short paragraphs), and funny where earned.
- Plain English ONLY: never use technical/internal jargon like "z-score", "SQLite", "chat.db", "date_retracted", "TF-IDF", or "Gemini Vision".
- Never joke about genuine personal trauma (grief, medical emergencies, layoffs, family crises).
`.trim();

function readStoredSessionId(chatId: string): string | null {
  const singleCached = readCachedWrapped(chatId, 'single-pass');
  if (singleCached?.interactionId) return singleCached.interactionId;
  const sessionFile = path.join(ASK_SESSION_CACHE_DIR, `${safeCacheKey(chatId)}.json`);
  try {
    if (fs.existsSync(sessionFile)) {
      const parsed = JSON.parse(fs.readFileSync(sessionFile, 'utf8')) as {
        interactionId?: string;
      };
      if (parsed.interactionId) return parsed.interactionId;
    }
  } catch {
    // Ignore corrupt session file
  }
  return null;
}

function saveStoredSessionId(chatId: string, interactionId: string): void {
  fs.mkdirSync(ASK_SESSION_CACHE_DIR, { recursive: true });
  const sessionFile = path.join(ASK_SESSION_CACHE_DIR, `${safeCacheKey(chatId)}.json`);
  fs.writeFileSync(
    sessionFile,
    JSON.stringify({ chatId, interactionId, updatedAt: new Date().toISOString() }, null, 2),
    'utf8',
  );
}

export interface AskChatResult {
  answer: string;
  interactionId: string;
  model: string;
  reusedSession: boolean;
}

export async function askChatWithNeon(
  chatId: string,
  question: string,
  previousInteractionId?: string,
  chatLoader?: () => { chat: LoadedChatData; forensics: ForensicComputationResult },
): Promise<AskChatResult> {
  const ai = createGenAIClient();
  const prevId = previousInteractionId?.trim() || readStoredSessionId(chatId);

  if (prevId) {
    const turn = await ai.interactions.create({
      model: MODEL_NEON,
      previous_interaction_id: prevId,
      system_instruction: ASK_CHAT_SYSTEM_INSTRUCTION,
      input: question,
      generation_config: {
        thinking_level: 'medium',
      },
      store: true,
    });
    const answer = extractInteractionText(turn).trim();
    const nextId = turn.id || prevId;
    saveStoredSessionId(chatId, nextId);
    return {
      answer,
      interactionId: nextId,
      model: MODEL_NEON,
      reusedSession: true,
    };
  }

  // No stored single-pass session yet — ingest the full 2026 transcript once into a stored Neon session!
  if (!chatLoader) {
    throw new Error('No stored Gemini session exists yet for this chat.');
  }
  const { chat, forensics } = chatLoader();
  const transcript = buildTranscriptText(chat, forensics);
  const dossierJson = buildCompactCandidatesSummary(forensics);

  const turn = await ai.interactions.create({
    model: MODEL_NEON,
    system_instruction: ASK_CHAT_SYSTEM_INSTRUCTION,
    input: `GROUP CHAT: "${chat.chatName}" (Year 2026)

=== FORENSIC STATS ===
${dossierJson}

=== FULL 2026 VERBATIM TRANSCRIPT ===
${transcript}

=== USER QUESTION ===
${question}`,
    generation_config: {
      thinking_level: 'medium',
    },
    store: true,
  });

  const answer = extractInteractionText(turn).trim();
  const nextId = turn.id || '';
  if (nextId) {
    saveStoredSessionId(chatId, nextId);
    const singleCached = readCachedWrapped(chatId, 'single-pass');
    if (singleCached && !singleCached.interactionId) {
      singleCached.interactionId = nextId;
      writeCachedWrapped(chatId, 'single-pass', singleCached);
    }
  }
  return {
    answer,
    interactionId: nextId,
    model: MODEL_NEON,
    reusedSession: false,
  };
}
