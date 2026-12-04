#!/usr/bin/env tsx
/**
 * Zero-API-Key Agent Workflow CLI for Group Chat Unwrapped 2026.
 *
 * Allows Antigravity (or any multimodal coding agent) to generate a complete,
 * SQLite-hydrated 2026 Group Chat Unwrapped deck directly inside its own
 * session with ZERO Gemini API key required:
 *
 *   1. npm run agent:list                    — List 2026 iMessage + WhatsApp group chats
 *   2. npm run agent:prepare -- <chatId|name> — Export dossier, transcript, schema, & top photos
 *   3. (Agent reads files + inspects photos, writes .cache/agent/<key>/draft.json)
 *   4. npm run agent:hydrate -- <chatId|name> — Hydrate verbatim receipts from SQLite into .cache/wrapped/
 */

import fs from 'node:fs';
import path from 'node:path';
import type { ChatListItem, HydratedPhotoReceipt } from '../src/shared/types.js';
import {
  checkFullDiskAccess,
  ensureWebSafeAttachment,
  listGroupChats2026,
  loadChatData2026,
  safeCacheKey,
  type LoadedChatData,
} from '../server/imessage.js';
import {
  checkWhatsAppAccess,
  ensureWhatsAppAttachment,
  isWhatsAppAttachmentId,
  isWhatsAppChatId,
  listWhatsAppGroupChats2026,
  loadWhatsAppChatData2026,
} from '../server/whatsapp.js';
import { computeForensics } from '../server/forensics.js';
import {
  assembleWrappedPayload,
  buildCompactCandidatesSummary,
  buildTranscriptText,
  DECK_BLUEPRINT_SCHEMA,
  VOICE_AND_GUARDRAILS,
  writeCachedWrapped,
  type DeckBlueprint,
} from '../server/gemini.js';

const CACHE_DIR = path.resolve(process.cwd(), '.cache');
const AGENT_WORK_ROOT = path.join(CACHE_DIR, 'agent');

function listAllChats(): ChatListItem[] {
  const combined: ChatListItem[] = [];
  const fda = checkFullDiskAccess();
  if (fda.ok) {
    try {
      combined.push(...listGroupChats2026());
    } catch {
      // ignore
    }
  }
  const wa = checkWhatsAppAccess();
  if (wa.ok) {
    try {
      combined.push(...listWhatsAppGroupChats2026());
    } catch {
      // ignore
    }
  }
  combined.sort((a, b) => b.messageCount2026 - a.messageCount2026);
  return combined;
}

function resolveTargetChat(query: string): ChatListItem {
  const chats = listAllChats();
  if (chats.length === 0) {
    throw new Error(
      'No 2026 group chats found. Grant macOS Full Disk Access for iMessage (chat.db) or sync WhatsApp via wacli (~/.wacli/wacli.db).',
    );
  }

  const trimmed = query.trim();
  const exact = chats.find((c) => c.chatId === trimmed);
  if (exact) return exact;

  const lower = trimmed.toLowerCase();
  const nameMatches = chats.filter((c) => c.displayName.toLowerCase().includes(lower));
  if (nameMatches.length > 0) {
    // Prefer highest 2026 message volume if multiple chats share a name
    return nameMatches[0];
  }

  throw new Error(
    `No 2026 group chat matching "${query}". Run "npm run agent:list" to see available chatId values.`,
  );
}

function loadChatById(chatId: string): LoadedChatData {
  return isWhatsAppChatId(chatId) ? loadWhatsAppChatData2026(chatId) : loadChatData2026(chatId);
}

function cmdList(): void {
  const fda = checkFullDiskAccess();
  const wa = checkWhatsAppAccess();
  const chats = listAllChats();

  console.log(
    JSON.stringify(
      {
        sources: {
          imessage: { ok: fda.ok, dbPath: fda.chatDbPath, error: fda.ok ? undefined : fda.error },
          whatsapp: {
            ok: wa.ok,
            dbPath: wa.dbPath,
            cliInstalled: wa.cliInstalled,
            error: wa.ok ? undefined : wa.error,
          },
        },
        count: chats.length,
        chats: chats.map((c) => ({
          chatId: c.chatId,
          source: c.source ?? 'imessage',
          displayName: c.displayName,
          messageCount2026: c.messageCount2026,
          participantCount: c.participants.length,
          lastMessageAt: c.lastMessageAt,
          hasCachedWrapped: c.hasCachedWrapped,
        })),
      },
      null,
      2,
    ),
  );
}

function cmdPrepare(query: string): void {
  const target = resolveTargetChat(query);
  const chat = loadChatById(target.chatId);
  if (chat.messages.length === 0) {
    throw new Error(`No 2026 messages found in "${chat.chatName}" (${chat.chatId}).`);
  }

  const forensics = computeForensics(chat);
  const safeKey = safeCacheKey(chat.chatId);
  const workDir = path.join(AGENT_WORK_ROOT, safeKey);
  const photosDir = path.join(workDir, 'photos');
  fs.mkdirSync(photosDir, { recursive: true });

  // 1. Export compact forensic dossier & deterministic candidates
  const dossierPath = path.join(workDir, 'dossier.json');
  fs.writeFileSync(dossierPath, buildCompactCandidatesSummary(forensics), 'utf8');

  // 2. Export compact numbered 2026 transcript ([msgId] date | Sender: text [reactions])
  const transcriptText = buildTranscriptText(chat, forensics);
  const transcriptPath = path.join(workDir, 'transcript.txt');
  fs.writeFileSync(transcriptPath, transcriptText, 'utf8');
  const transcriptLines = transcriptText.split('\n').length;

  // 3. Prepare up to 10 top-reacted photo candidates as web-safe JPEGs for direct multimodal inspection
  const preparedPhotos: Array<{
    attachmentId: number;
    msgId: number;
    senderName: string;
    displayTime: string;
    totalTapbacks: number;
    filePath: string;
    topReply?: { senderName: string; text: string; displayTime: string };
  }> = [];

  for (const [idx, cand] of forensics.candidates.topPhotos.slice(0, 10).entries()) {
    const converted = isWhatsAppAttachmentId(cand.attachmentId)
      ? ensureWhatsAppAttachment(cand.attachmentId, 1024)
      : ensureWebSafeAttachment(cand.attachmentId, cand.filename, cand.mimeType, 1024);
    if (!converted || !fs.existsSync(converted.filePath)) continue;

    const ext = converted.contentType === 'image/png' ? '.png' : '.jpg';
    const destPath = path.join(
      photosDir,
      `photo-${String(idx + 1).padStart(2, '0')}-${cand.attachmentId}${ext}`,
    );
    fs.copyFileSync(converted.filePath, destPath);
    preparedPhotos.push({
      attachmentId: cand.attachmentId,
      msgId: cand.msgId,
      senderName: cand.senderName,
      displayTime: cand.displayTime,
      totalTapbacks: cand.totalTapbacks,
      filePath: destPath,
      topReply: cand.topReply,
    });
  }

  const photosManifestPath = path.join(workDir, 'photos-manifest.json');
  fs.writeFileSync(photosManifestPath, JSON.stringify(preparedPhotos, null, 2), 'utf8');

  // 4. Write the exact DeckBlueprint JSON schema + optional curatedPhotos extension + voice guidelines
  const draftSchemaPath = path.join(workDir, 'draft-schema.json');
  const extendedSchema = {
    ...DECK_BLUEPRINT_SCHEMA,
    properties: {
      ...DECK_BLUEPRINT_SCHEMA.properties,
      curatedPhotos: {
        type: 'array',
        description:
          'Optional (3-5 items): Select the funniest/most iconic candid photos you visually inspected in photos-manifest.json (skip dull screenshots/memes). Omit or leave empty if no photos are worth showing.',
        items: {
          type: 'object',
          properties: {
            attachmentId: { type: 'integer' },
            caption: {
              type: 'string',
              description: 'Deadpan 1-sentence forensic caption describing what is visually funny in the photo.',
            },
          },
          required: ['attachmentId', 'caption'],
        },
      },
    },
  };
  fs.writeFileSync(draftSchemaPath, JSON.stringify(extendedSchema, null, 2), 'utf8');

  const guidelinesPath = path.join(workDir, 'editorial-guidelines.md');
  fs.writeFileSync(
    guidelinesPath,
    `# Editorial Guidelines for "${chat.chatName}" (${chat.source ?? 'imessage'})\n\n${VOICE_AND_GUARDRAILS}\n\n## Exact Member Names (use exact spelling in cast[])\n${forensics.dossier.members.map((m) => `- ${m.name} (${m.messageCount} msgs, ${m.sharePct}%)`).join('\n')}\n`,
    'utf8',
  );

  const draftOutputPath = path.join(workDir, 'draft.json');

  console.log(
    JSON.stringify(
      {
        ok: true,
        chatId: chat.chatId,
        chatName: chat.chatName,
        source: chat.source ?? 'imessage',
        messages2026: chat.messages.length,
        activeDays: forensics.dossier.activeDays,
        memberCount: forensics.dossier.members.length,
        transcriptLines,
        transcriptBytes: Buffer.byteLength(transcriptText, 'utf8'),
        photoCandidateCount: preparedPhotos.length,
        files: {
          workDir,
          dossierPath,
          transcriptPath,
          photosManifestPath,
          draftSchemaPath,
          guidelinesPath,
          draftOutputPath,
        },
        nextCommand: `npm run agent:hydrate -- ${JSON.stringify(chat.chatId)}`,
      },
      null,
      2,
    ),
  );
}

interface AgentDraftInput extends DeckBlueprint {
  curatedPhotos?: Array<{
    attachmentId: number;
    caption: string;
  }>;
}

function validateAgentDraft(parsed: unknown, schemaPath: string): AgentDraftInput {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`Invalid draft.json: expected a JSON object matching ${schemaPath}.`);
  }

  const obj = parsed as Record<string, unknown>;
  const missing: string[] = [];

  const requireString = (container: unknown, fieldPath: string, key: string) => {
    if (!container || typeof container !== 'object' || Array.isArray(container)) {
      missing.push(fieldPath);
      return;
    }
    const val = (container as Record<string, unknown>)[key];
    if (typeof val !== 'string' || !val.trim()) {
      missing.push(fieldPath);
    }
  };

  for (const key of ['headline', 'subhead', 'seasonSubtitle', 'verdict']) {
    requireString(obj.opener, `opener.${key}`, key);
  }
  for (const key of ['headline', 'subhead', 'verdict']) {
    requireString(obj.macroChaos, `macroChaos.${key}`, key);
  }
  for (const key of ['castHeadline', 'castSubhead', 'castVerdict']) {
    requireString(obj, key, key);
  }
  if (!Array.isArray(obj.cast)) {
    missing.push('cast (array)');
  }
  for (const key of [
    'headline',
    'subhead',
    'verdict',
    'diagnosisTitle',
    'seasonRating',
    'mvpName',
    'mvpReason',
    'biggestMenaceName',
    'biggestMenaceReason',
    'prediction2027',
  ]) {
    requireString(obj.diagnosis, `diagnosis.${key}`, key);
  }
  if (
    !obj.diagnosis ||
    typeof obj.diagnosis !== 'object' ||
    Array.isArray(obj.diagnosis) ||
    typeof (obj.diagnosis as Record<string, unknown>).leakSurvivalPct !== 'number' ||
    !Number.isFinite((obj.diagnosis as Record<string, unknown>).leakSurvivalPct)
  ) {
    missing.push('diagnosis.leakSurvivalPct (number)');
  }
  if (
    !obj.diagnosis ||
    typeof obj.diagnosis !== 'object' ||
    Array.isArray(obj.diagnosis) ||
    !Array.isArray((obj.diagnosis as Record<string, unknown>).posterStats)
  ) {
    missing.push('diagnosis.posterStats (array)');
  }
  if (!Array.isArray(obj.selectedDynamicSlides)) {
    missing.push('selectedDynamicSlides (array)');
  }

  if (missing.length > 0) {
    throw new Error(
      `Invalid draft.json: missing or empty required field(s): ${missing.join(', ')}. Check ${schemaPath}.`,
    );
  }

  return parsed as AgentDraftInput;
}

function cmdHydrate(query: string, customDraftPath?: string, modelLabel = 'antigravity-agent'): void {
  const target = resolveTargetChat(query);
  const chat = loadChatById(target.chatId);
  const forensics = computeForensics(chat);

  const safeKey = safeCacheKey(chat.chatId);
  const workDir = path.join(AGENT_WORK_ROOT, safeKey);
  const draftPath = customDraftPath
    ? path.resolve(customDraftPath)
    : path.join(workDir, 'draft.json');

  if (!fs.existsSync(draftPath)) {
    throw new Error(
      `Draft JSON not found at ${draftPath}. Write your DeckBlueprint JSON there first, then re-run agent:hydrate.`,
    );
  }

  let rawJson = fs.readFileSync(draftPath, 'utf8').trim();
  // Strip accidental markdown fences if present
  if (rawJson.startsWith('```')) {
    rawJson = rawJson.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }

  const parsed = validateAgentDraft(JSON.parse(rawJson), path.join(workDir, 'draft-schema.json'));

  // Hydrate agent-curated photos against deterministic PhotoCandidate metadata
  const candByAttachmentId = new Map(
    forensics.candidates.topPhotos.map((c) => [c.attachmentId, c]),
  );
  const curatedPhotos: HydratedPhotoReceipt[] = [];
  const seenAtt = new Set<number>();

  for (const item of parsed.curatedPhotos ?? []) {
    const id = Number(item.attachmentId);
    if (!Number.isInteger(id) || seenAtt.has(id)) continue;
    const cand = candByAttachmentId.get(id);
    if (!cand) continue;
    const converted = isWhatsAppAttachmentId(cand.attachmentId)
      ? ensureWhatsAppAttachment(cand.attachmentId, 1024)
      : ensureWebSafeAttachment(cand.attachmentId, cand.filename, cand.mimeType, 1024);
    if (!converted || !fs.existsSync(converted.filePath)) continue;
    seenAtt.add(id);
    curatedPhotos.push({
      id: `photo-${cand.attachmentId}`,
      attachmentId: cand.attachmentId,
      msgId: cand.msgId,
      senderId: cand.senderId,
      senderName: cand.senderName,
      displayTime: cand.displayTime,
      imageUrl: `/api/media/${cand.attachmentId}`,
      caption: (item.caption || '').trim() || `Photo from ${cand.senderName}`,
      tapbacks: cand.tapbacks,
      totalTapbacks: cand.totalTapbacks,
      topReply: cand.topReply,
    });
  }

  // Fallback: if agent selected top-photos without populating curatedPhotos, hydrate top 3 available
  if (
    curatedPhotos.length === 0 &&
    parsed.selectedDynamicSlides.includes('top-photos') &&
    forensics.candidates.topPhotos.length > 0
  ) {
    for (const cand of forensics.candidates.topPhotos.slice(0, 3)) {
      const converted = isWhatsAppAttachmentId(cand.attachmentId)
        ? ensureWhatsAppAttachment(cand.attachmentId, 1024)
        : ensureWebSafeAttachment(cand.attachmentId, cand.filename, cand.mimeType, 1024);
      if (!converted) continue;
      curatedPhotos.push({
        id: `photo-${cand.attachmentId}`,
        attachmentId: cand.attachmentId,
        msgId: cand.msgId,
        senderId: cand.senderId,
        senderName: cand.senderName,
        displayTime: cand.displayTime,
        imageUrl: `/api/media/${cand.attachmentId}`,
        caption: `Top-reacted photo from ${cand.senderName} (${cand.totalTapbacks} reactions).`,
        tapbacks: cand.tapbacks,
        totalTapbacks: cand.totalTapbacks,
        topReply: cand.topReply,
      });
    }
  }

  const { payload, telemetry } = assembleWrappedPayload(
    chat,
    forensics,
    parsed,
    curatedPhotos,
    'single-pass',
    modelLabel,
  );

  writeCachedWrapped(chat.chatId, 'single-pass', payload);

  const encodedChatId = encodeURIComponent(chat.chatId);
  console.log(
    JSON.stringify(
      {
        ok: true,
        chatId: payload.chatId,
        chatName: payload.chatName,
        source: payload.source ?? 'imessage',
        modelUsed: payload.modelUsed,
        slideCount: payload.slides.length,
        slideKinds: payload.slides.map((s) => s.kind),
        curatedPhotoCount: curatedPhotos.length,
        telemetry,
        viewerUrl: `http://localhost:4310/imessage?chat=${encodedChatId}`,
      },
      null,
      2,
    ),
  );
}

function main(): void {
  const [subcmd, arg1, arg2, arg3] = process.argv.slice(2);
  if (!subcmd || subcmd === '--help' || subcmd === '-h') {
    console.log(`Usage:
  npm run agent:list
  npm run agent:prepare -- <chatId|chatName>
  npm run agent:hydrate -- <chatId|chatName> [draftJsonPath] [modelLabel]`);
    process.exit(0);
  }

  if (subcmd === 'list') {
    cmdList();
    return;
  }
  if (subcmd === 'prepare') {
    if (!arg1) throw new Error('Missing <chatId|chatName>. Example: npm run agent:prepare -- "Vibe Coders"');
    cmdPrepare(arg1);
    return;
  }
  if (subcmd === 'hydrate') {
    if (!arg1) throw new Error('Missing <chatId|chatName>. Example: npm run agent:hydrate -- "Vibe Coders"');
    cmdHydrate(arg1, arg2, arg3);
    return;
  }

  throw new Error(`Unknown subcommand "${subcmd}". Use list, prepare, or hydrate.`);
}

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
