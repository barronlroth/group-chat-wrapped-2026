import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { DatabaseSync } from 'node:sqlite';
import type { ChatListItem, ChatParticipant, TapbackSummary, TapbackType } from '../src/shared/types.js';
import {
  computeInitialsFromNames,
  formatFallbackHandle,
  getNicknameOverrides,
  lookupContact,
} from './contacts.js';
import {
  TARGET_YEAR,
  formatDisplayTime,
  formatLocalIso,
  hasCachedWrappedForChat,
  type LoadedChatData,
  type RawAttachment,
  type RawMessage,
  type RawTapback,
} from './imessage.js';

const execFileAsync = promisify(execFile);

export const WA_CHAT_PREFIX = 'wa:';
/**
 * Offset added to wacli `messages.rowid` so WhatsApp photo attachment IDs
 * remain positive safe integers that never collide with iMessage `attachment.ROWID`.
 */
export const WA_ATTACHMENT_OFFSET = 1_000_000_000;

const CACHE_DIR = path.resolve(process.cwd(), '.cache');
const MEDIA_CACHE_DIR = path.join(CACHE_DIR, 'media');

export function isWhatsAppChatId(chatId: string): boolean {
  return chatId.startsWith(WA_CHAT_PREFIX);
}

export function toWhatsAppChatId(chatJid: string): string {
  return chatJid.startsWith(WA_CHAT_PREFIX) ? chatJid : `${WA_CHAT_PREFIX}${chatJid}`;
}

export function fromWhatsAppChatId(chatId: string): string {
  return chatId.startsWith(WA_CHAT_PREFIX) ? chatId.slice(WA_CHAT_PREFIX.length) : chatId;
}

export function isWhatsAppAttachmentId(attachmentId: number): boolean {
  return Number.isInteger(attachmentId) && attachmentId >= WA_ATTACHMENT_OFFSET;
}

export function getWacliStoreDir(): string {
  if (process.env.WACLI_STORE_DIR?.trim()) {
    return path.resolve(process.env.WACLI_STORE_DIR.trim());
  }
  const homeStore = path.join(os.homedir(), '.wacli');
  if (fs.existsSync(homeStore)) return homeStore;

  const xdgState = process.env.XDG_STATE_HOME || path.join(os.homedir(), '.local', 'state');
  const linuxStore = path.join(xdgState, 'wacli');
  if (fs.existsSync(linuxStore)) return linuxStore;

  return homeStore;
}

export function getWacliDbPath(): string {
  if (process.env.WACLI_DB_PATH?.trim()) {
    return path.resolve(process.env.WACLI_DB_PATH.trim());
  }
  return path.join(getWacliStoreDir(), 'wacli.db');
}

export function findWacliBinary(): string | null {
  const candidates = [
    process.env.WACLI_BIN?.trim(),
    '/opt/homebrew/bin/wacli',
    '/usr/local/bin/wacli',
  ].filter((p): p is string => Boolean(p));

  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin;
  }

  try {
    const resolved = execFileSync('which', ['wacli'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (resolved && fs.existsSync(resolved)) return resolved;
  } catch {
    // not on PATH
  }
  return null;
}

export interface WhatsAppAccessCheck {
  ok: boolean;
  dbPath: string;
  cliInstalled: boolean;
  groupCount2026: number;
  error?: string;
}

function getYear2026UnixBounds(): {
  startSec: number;
  endSec: number;
  startMs: number;
  endMs: number;
} {
  const startMs = new Date(TARGET_YEAR, 0, 1, 0, 0, 0, 0).getTime();
  const endMs = new Date(TARGET_YEAR, 11, 31, 23, 59, 59, 999).getTime();
  return {
    startSec: Math.floor(startMs / 1000),
    endSec: Math.ceil(endMs / 1000),
    startMs,
    endMs,
  };
}

function unixToDate(raw: number | bigint | null | undefined): Date | null {
  if (raw === null || raw === undefined) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return null;
  const ms = n > 1e12 ? n : n * 1000;
  return new Date(ms);
}

export function checkWhatsAppAccess(): WhatsAppAccessCheck {
  const dbPath = getWacliDbPath();
  const cliInstalled = Boolean(findWacliBinary());

  if (!fs.existsSync(dbPath)) {
    return {
      ok: false,
      dbPath,
      cliInstalled,
      groupCount2026: 0,
      error: cliInstalled
        ? `wacli is installed, but no synced store was found at ${dbPath}. Run "wacli auth" and "wacli sync --once" to populate local WhatsApp history.`
        : `WhatsApp store not found at ${dbPath}. Install wacli (brew install steipete/tap/wacli), run "wacli auth", then "wacli sync --once".`,
    };
  }

  let db: DatabaseSync | null = null;
  try {
    db = new DatabaseSync(dbPath, { readOnly: true });
    const bounds = getYear2026UnixBounds();
    const row = db
      .prepare(
        `
        SELECT COUNT(*) AS n
        FROM (
          SELECT m.chat_jid
          FROM messages m
          INNER JOIN chats ch ON ch.jid = m.chat_jid
          WHERE ch.kind = 'group'
            AND (
              (m.ts >= ? AND m.ts <= ?)
              OR (m.ts >= ? AND m.ts <= ?)
            )
            AND (m.reaction_to_id IS NULL OR m.reaction_to_id = '')
            AND COALESCE(m.deleted_for_me, 0) = 0
          GROUP BY m.chat_jid
        )
        `,
      )
      .get(bounds.startSec, bounds.endSec, bounds.startMs, bounds.endMs) as { n: number } | undefined;

    return {
      ok: true,
      dbPath,
      cliInstalled,
      groupCount2026: Number(row?.n ?? 0),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      dbPath,
      cliInstalled,
      groupCount2026: 0,
      error: `Failed to read ${dbPath}: ${msg}`,
    };
  } finally {
    try {
      db?.close();
    } catch {
      // ignore
    }
  }
}

function openWacliDbReadOnly(): DatabaseSync {
  const dbPath = getWacliDbPath();
  return new DatabaseSync(dbPath, { readOnly: true });
}

interface WaContactInfo {
  jid: string;
  phone: string | null;
  alias: string | null;
  fullName: string | null;
  firstName: string | null;
  systemName: string | null;
  pushName: string | null;
  businessName: string | null;
}

function loadWacliContactsMap(db: DatabaseSync): Map<string, WaContactInfo> {
  const map = new Map<string, WaContactInfo>();
  try {
    const rows = db
      .prepare(
        `
        SELECT
          c.jid AS jid,
          c.phone AS phone,
          a.alias AS alias,
          c.full_name AS fullName,
          c.first_name AS firstName,
          c.system_name AS systemName,
          c.push_name AS pushName,
          c.business_name AS businessName
        FROM contacts c
        LEFT JOIN contact_aliases a ON a.jid = c.jid
        `,
      )
      .all() as unknown as WaContactInfo[];

    for (const r of rows) {
      if (r.jid) map.set(r.jid, r);
    }
  } catch {
    // Fallback if schema differs slightly
  }
  return map;
}

function extractPhoneHandle(jid: string, contact?: WaContactInfo): string {
  if (contact?.phone?.trim()) {
    const digits = contact.phone.replace(/\D/g, '');
    if (digits.length >= 7) return `+${digits}`;
  }
  if (/@(s\.whatsapp\.net|c\.us)$/i.test(jid)) {
    const local = jid.split('@')[0].split(':')[0];
    const digits = local.replace(/\D/g, '');
    if (digits.length >= 7) return `+${digits}`;
  }
  return jid;
}

function cleanDisplayCandidate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Ignore bare JIDs or pure numeric phone strings when looking for a human name
  if (/@(s\.whatsapp\.net|g\.us|lid|c\.us)$/i.test(trimmed)) return null;
  if (/^\+?\d[\d\s()-]{6,}$/.test(trimmed)) return null;
  return trimmed;
}

function firstWordName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts[0] || name.trim();
}

interface ResolvedWaMember {
  handleId: string;
  displayName: string;
  fullName?: string;
  initials: string;
  isResolved: boolean;
  avatarHandle?: string;
  hasAvatar: boolean;
}

function resolveWhatsAppMembers(
  jids: string[],
  chatId: string,
  waContacts: Map<string, WaContactInfo>,
  fallbackSenderNames: Map<string, string>,
): Map<string, ResolvedWaMember> {
  const overrides = getNicknameOverrides(chatId);
  const resolved = new Map<string, ResolvedWaMember>();

  for (const jid of jids) {
    if (jid === 'me') {
      const meContact = lookupContact('me');
      resolved.set('me', {
        handleId: 'me',
        displayName: overrides['me']?.trim() || 'You',
        fullName: meContact?.fullName || 'You',
        initials: computeInitialsFromNames(meContact?.firstName, meContact?.lastName, 'You'),
        isResolved: true,
        avatarHandle: 'me',
        hasAvatar: Boolean(meContact?.avatarData),
      });
      continue;
    }

    const wa = waContacts.get(jid);
    const phoneHandle = extractPhoneHandle(jid, wa);
    const macContact = lookupContact(phoneHandle) ?? lookupContact(jid);
    const override = overrides[jid]?.trim() || overrides[phoneHandle]?.trim();

    if (override) {
      resolved.set(jid, {
        handleId: jid,
        displayName: override,
        fullName: override,
        initials: computeInitialsFromNames(macContact?.firstName, macContact?.lastName, override),
        isResolved: true,
        avatarHandle: phoneHandle,
        hasAvatar: Boolean(macContact?.avatarData),
      });
      continue;
    }

    // Priority: wacli alias -> macOS Contact -> wacli full/first/system/push/business -> message sender_name -> formatted phone
    const waAlias = cleanDisplayCandidate(wa?.alias);
    const waFull =
      cleanDisplayCandidate(wa?.fullName) ||
      cleanDisplayCandidate(wa?.systemName) ||
      cleanDisplayCandidate(wa?.pushName) ||
      cleanDisplayCandidate(wa?.businessName) ||
      cleanDisplayCandidate(fallbackSenderNames.get(jid));
    const waFirst = cleanDisplayCandidate(wa?.firstName);

    if (waAlias) {
      resolved.set(jid, {
        handleId: jid,
        displayName: waAlias,
        fullName: waAlias,
        initials: computeInitialsFromNames(undefined, undefined, waAlias),
        isResolved: true,
        avatarHandle: phoneHandle,
        hasAvatar: Boolean(macContact?.avatarData),
      });
      continue;
    }

    if (macContact) {
      const preferred = macContact.firstName || macContact.fullName;
      resolved.set(jid, {
        handleId: jid,
        displayName: preferred,
        fullName: macContact.fullName,
        initials: computeInitialsFromNames(
          macContact.firstName,
          macContact.lastName,
          macContact.fullName,
        ),
        isResolved: true,
        avatarHandle: phoneHandle,
        hasAvatar: Boolean(macContact.avatarData),
      });
      continue;
    }

    if (waFirst || waFull) {
      const fullName = waFull || waFirst!;
      const preferred = waFirst || firstWordName(fullName);
      resolved.set(jid, {
        handleId: jid,
        displayName: preferred,
        fullName,
        initials: computeInitialsFromNames(undefined, undefined, fullName),
        isResolved: true,
        avatarHandle: phoneHandle,
        hasAvatar: false,
      });
      continue;
    }

    const fallback = formatFallbackHandle(phoneHandle);
    resolved.set(jid, {
      handleId: jid,
      displayName: fallback,
      initials: computeInitialsFromNames(undefined, undefined, fallback),
      isResolved: false,
      avatarHandle: phoneHandle,
      hasAvatar: false,
    });
  }

  // Disambiguate colliding first names with full names
  const nameCounts = new Map<string, number>();
  for (const item of resolved.values()) {
    const key = item.displayName.toLowerCase();
    nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1);
  }
  for (const [jid, item] of resolved.entries()) {
    if (overrides[jid]?.trim()) continue;
    if ((nameCounts.get(item.displayName.toLowerCase()) ?? 0) > 1 && item.fullName) {
      item.displayName = item.fullName;
    }
  }

  return resolved;
}

/**
 * Maps WhatsApp emoji reactions into our canonical TapbackType taxonomy
 * so forensics (laughs/100, lopsided hearts, reaction politics) work natively.
 */
function mapWhatsAppReactionEmoji(rawEmoji: string): { type: TapbackType; emoji?: string } {
  const e = rawEmoji.replace(/\uFE0F/g, '').trim();
  if (!e) return { type: 'custom', emoji: '✨' };

  if (/^(❤|♥|🧡|💛|💚|💙|💜|🖤|🤍|🤎|💗|💓|💕|💖|💘|💝|😍|🥰|😘)$/.test(e)) {
    return { type: 'love', emoji: rawEmoji.trim() };
  }
  if (/^(😂|🤣|😆|😹|💀|☠|😭)$/.test(e)) {
    return { type: 'laugh', emoji: rawEmoji.trim() };
  }
  if (/^(👍|👍🏻|👍🏼|👍🏽|👍🏾|👍🏿|🔥|💯|👏|👏🏻|👏🏼|👏🏽|👏🏾|👏🏿|🙌|✅)$/.test(e)) {
    return { type: 'like', emoji: rawEmoji.trim() };
  }
  if (/^(👎|👎🏻|👎🏼|👎🏽|👎🏾|👎🏿|🤮|🤢|😡|😠)$/.test(e)) {
    return { type: 'dislike', emoji: rawEmoji.trim() };
  }
  if (/^(‼|❗|❕|😮|😲|🤯|😱|⚡)$/.test(e)) {
    return { type: 'emphasize', emoji: rawEmoji.trim() };
  }
  if (/^(❓|❔|🤔|🤨|🧐)$/.test(e)) {
    return { type: 'question', emoji: rawEmoji.trim() };
  }

  return { type: 'custom', emoji: rawEmoji.trim() };
}

/**
 * Lists all 2026 WhatsApp group chats from ~/.wacli/wacli.db, sorted descending by 2026 message count.
 */
export function listWhatsAppGroupChats2026(): ChatListItem[] {
  const check = checkWhatsAppAccess();
  if (!check.ok) return [];

  const db = openWacliDbReadOnly();
  try {
    const bounds = getYear2026UnixBounds();
    const waContacts = loadWacliContactsMap(db);

    const chatRows = db
      .prepare(
        `
        SELECT
          ch.jid AS chatJid,
          COALESCE(NULLIF(TRIM(ch.name), ''), NULLIF(TRIM(g.name), ''), NULLIF(TRIM(MAX(m.chat_name)), '')) AS chatName,
          COUNT(m.rowid) AS msgCount2026,
          MAX(m.ts) AS lastTs
        FROM chats ch
        LEFT JOIN groups g ON g.jid = ch.jid
        INNER JOIN messages m ON m.chat_jid = ch.jid
        WHERE ch.kind = 'group'
          AND (
            (m.ts >= ? AND m.ts <= ?)
            OR (m.ts >= ? AND m.ts <= ?)
          )
          AND (m.reaction_to_id IS NULL OR m.reaction_to_id = '')
          AND COALESCE(m.deleted_for_me, 0) = 0
        GROUP BY ch.jid
        HAVING msgCount2026 > 0
        ORDER BY msgCount2026 DESC
        `,
      )
      .all(bounds.startSec, bounds.endSec, bounds.startMs, bounds.endMs) as Array<{
      chatJid: string;
      chatName: string | null;
      msgCount2026: number;
      lastTs: number | null;
    }>;

    const getSendersStmt = db.prepare(
      `
      SELECT
        sender_jid AS senderJid,
        MAX(NULLIF(TRIM(sender_name), '')) AS senderName,
        MAX(from_me) AS anyFromMe
      FROM messages
      WHERE chat_jid = ?
        AND (
          (ts >= ? AND ts <= ?)
          OR (ts >= ? AND ts <= ?)
        )
        AND COALESCE(deleted_for_me, 0) = 0
      GROUP BY sender_jid
      `,
    );

    const getGroupMembersStmt = db.prepare(
      `SELECT user_jid AS userJid FROM group_participants WHERE group_jid = ?`,
    );

    const results: ChatListItem[] = [];

    for (const row of chatRows) {
      const chatId = toWhatsAppChatId(row.chatJid);
      const senderRows = getSendersStmt.all(
        row.chatJid,
        bounds.startSec,
        bounds.endSec,
        bounds.startMs,
        bounds.endMs,
      ) as Array<{ senderJid: string | null; senderName: string | null; anyFromMe: number }>;

      const jidSet = new Set<string>(['me']);
      const fallbackNames = new Map<string, string>();

      for (const s of senderRows) {
        if (Number(s.anyFromMe) === 1) {
          jidSet.add('me');
          continue;
        }
        if (s.senderJid && !s.senderJid.endsWith('@g.us')) {
          jidSet.add(s.senderJid);
          if (s.senderName) fallbackNames.set(s.senderJid, s.senderName);
        }
      }

      // Include roster members from group_participants if roster is tiny
      if (jidSet.size < 3) {
        const roster = getGroupMembersStmt.all(row.chatJid) as Array<{ userJid: string }>;
        for (const r of roster) {
          if (r.userJid && !r.userJid.endsWith('@g.us')) {
            jidSet.add(r.userJid);
          }
        }
      }

      const resolvedMap = resolveWhatsAppMembers(
        Array.from(jidSet),
        chatId,
        waContacts,
        fallbackNames,
      );

      const participants: ChatParticipant[] = [];
      for (const jid of jidSet) {
        const res = resolvedMap.get(jid);
        if (!res) continue;
        participants.push({
          handleId: jid,
          displayName: res.displayName,
          isResolved: res.isResolved,
          isMe: jid === 'me',
          avatarUrl:
            res.hasAvatar && res.avatarHandle
              ? `/api/avatar/${encodeURIComponent(res.avatarHandle)}`
              : undefined,
        });
      }

      const otherNames = participants
        .filter((p) => !p.isMe)
        .map((p) => p.displayName)
        .slice(0, 4);
      const displayName =
        (row.chatName || '').trim() ||
        (otherNames.length > 0 ? otherNames.join(', ') : `WhatsApp Group (${row.chatJid.slice(0, 10)})`);

      const lastDate = unixToDate(row.lastTs);

      results.push({
        chatId,
        displayName,
        source: 'whatsapp',
        messageCount2026: Number(row.msgCount2026),
        lastMessageAt: lastDate ? lastDate.toISOString() : '',
        participants,
        hasCachedWrapped: hasCachedWrappedForChat(chatId),
      });
    }

    return results;
  } finally {
    db.close();
  }
}

function guessMimeFromExt(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.png':
      return 'image/png';
    case '.gif':
      return 'image/gif';
    case '.webp':
      return 'image/webp';
    case '.heic':
      return 'image/heic';
    default:
      return 'image/jpeg';
  }
}

/**
 * Loads all 2026 messages, emoji reactions, edits, revokes, voice notes, and image metadata
 * for a single WhatsApp group chat (`wa:<jid>`) from `~/.wacli/wacli.db` read-only.
 */
export function loadWhatsAppChatData2026(chatId: string): LoadedChatData {
  const chatJid = fromWhatsAppChatId(chatId);
  const canonicalChatId = toWhatsAppChatId(chatJid);
  const db = openWacliDbReadOnly();

  try {
    const bounds = getYear2026UnixBounds();
    const waContacts = loadWacliContactsMap(db);

    const chatMeta = db
      .prepare(
        `
        SELECT
          ch.jid AS jid,
          COALESCE(NULLIF(TRIM(ch.name), ''), NULLIF(TRIM(g.name), '')) AS name
        FROM chats ch
        LEFT JOIN groups g ON g.jid = ch.jid
        WHERE ch.jid = ?
        LIMIT 1
        `,
      )
      .get(chatJid) as { jid: string; name: string | null } | undefined;

    if (!chatMeta) {
      throw new Error(`WhatsApp group chat "${chatJid}" not found in ${getWacliDbPath()}.`);
    }

    const rows = db
      .prepare(
        `
        SELECT
          rowid AS rowId,
          msg_id AS msgId,
          sender_jid AS senderJid,
          sender_name AS senderName,
          ts AS ts,
          from_me AS fromMe,
          text AS text,
          display_text AS displayText,
          quoted_msg_id AS quotedMsgId,
          reaction_to_id AS reactionToId,
          reaction_emoji AS reactionEmoji,
          media_type AS mediaType,
          media_caption AS mediaCaption,
          filename AS filename,
          mime_type AS mimeType,
          local_path AS localPath,
          revoked AS revoked,
          edited AS edited
        FROM messages
        WHERE chat_jid = ?
          AND (
            (ts >= ? AND ts <= ?)
            OR (ts >= ? AND ts <= ?)
          )
          AND COALESCE(deleted_for_me, 0) = 0
        ORDER BY ts ASC, rowid ASC
        `,
      )
      .all(chatJid, bounds.startSec, bounds.endSec, bounds.startMs, bounds.endMs) as Array<{
      rowId: number;
      msgId: string;
      senderJid: string | null;
      senderName: string | null;
      ts: number;
      fromMe: number;
      text: string | null;
      displayText: string | null;
      quotedMsgId: string | null;
      reactionToId: string | null;
      reactionEmoji: string | null;
      mediaType: string | null;
      mediaCaption: string | null;
      filename: string | null;
      mimeType: string | null;
      localPath: string | null;
      revoked: number | null;
      edited: number | null;
    }>;

    // Collect all sender JIDs + fallback sender names
    const jidSet = new Set<string>(['me']);
    const fallbackNames = new Map<string, string>();
    for (const r of rows) {
      if (Number(r.fromMe) === 1) {
        jidSet.add('me');
      } else if (r.senderJid && !r.senderJid.endsWith('@g.us')) {
        jidSet.add(r.senderJid);
        if (r.senderName?.trim()) fallbackNames.set(r.senderJid, r.senderName.trim());
      }
    }

    const resolvedMap = resolveWhatsAppMembers(
      Array.from(jidSet),
      canonicalChatId,
      waContacts,
      fallbackNames,
    );

    const participants: ChatParticipant[] = [];
    for (const jid of jidSet) {
      const res = resolvedMap.get(jid);
      if (!res) continue;
      participants.push({
        handleId: jid,
        displayName: res.displayName,
        isResolved: res.isResolved,
        isMe: jid === 'me',
        avatarUrl:
          res.hasAvatar && res.avatarHandle
            ? `/api/avatar/${encodeURIComponent(res.avatarHandle)}`
            : undefined,
      });
    }

    const otherNames = participants
      .filter((p) => !p.isMe)
      .map((p) => p.displayName)
      .slice(0, 4);
    const chatName =
      (chatMeta.name || '').trim() ||
      (otherNames.length > 0 ? otherNames.join(', ') : `WhatsApp Group`);

    const messages: RawMessage[] = [];
    const messageById = new Map<number, RawMessage>();
    const messageByGuid = new Map<string, RawMessage>();

    interface PendingReaction {
      targetMsgId: string;
      emoji: string;
      senderId: string;
      senderName: string;
      timestampMs: number;
    }
    const pendingReactions: PendingReaction[] = [];

    for (const r of rows) {
      const date = unixToDate(r.ts);
      if (!date) continue;
      const ms = date.getTime();
      if (ms < bounds.startMs || ms > bounds.endMs) continue;

      const isFromMe = Number(r.fromMe) === 1;
      if (!isFromMe && r.senderJid?.endsWith('@g.us')) {
        // Group system notification event
        continue;
      }

      const senderId = isFromMe ? 'me' : r.senderJid || 'unknown';
      const senderName = resolvedMap.get(senderId)?.displayName || (isFromMe ? 'You' : senderId);

      // Reaction row
      if (r.reactionToId && r.reactionToId.trim()) {
        pendingReactions.push({
          targetMsgId: r.reactionToId.trim(),
          emoji: (r.reactionEmoji ?? '').trim(),
          senderId,
          senderName,
          timestampMs: ms,
        });
        continue;
      }

      const mediaType = (r.mediaType ?? '').trim().toLowerCase();
      const isRetracted = Number(r.revoked ?? 0) === 1;
      const isEdited = Number(r.edited ?? 0) === 1;
      const isAudioMessage = mediaType === 'audio' || mediaType === 'ptt';

      const textCandidates = [r.text, r.mediaCaption, r.displayText]
        .map((s) => (s ?? '').trim())
        .filter((s) => s.length > 0 && !/^\[(image|video|audio|sticker|document|gif)\]$/i.test(s));
      const text = textCandidates[0] ?? '';

      const attachments: RawAttachment[] = [];
      if (mediaType === 'image') {
        const attachmentId = WA_ATTACHMENT_OFFSET + Number(r.rowId);
        attachments.push({
          attachmentId,
          filename: (r.localPath || '').trim() || `wacli://${chatJid}/${r.msgId}`,
          mimeType: (r.mimeType || '').trim() || guessMimeFromExt(r.filename || r.localPath || '.jpg'),
          transferName: r.filename || null,
        });
      }

      if (!text && attachments.length === 0 && !isAudioMessage && !isRetracted) {
        continue;
      }

      const msg: RawMessage = {
        msgId: Number(r.rowId),
        guid: r.msgId || `wa-rowid-${r.rowId}`,
        senderId,
        senderName,
        isFromMe,
        date,
        timestamp: formatLocalIso(date),
        timestampMs: ms,
        displayTime: formatDisplayTime(date),
        text,
        isRetracted,
        isEdited,
        threadOriginatorGuid: r.quotedMsgId?.trim() || null,
        isAudioMessage,
        tapbacks: [],
        tapbackSummaries: [],
        totalTapbacks: 0,
        attachments,
      };

      messages.push(msg);
      messageById.set(msg.msgId, msg);
      if (r.msgId) {
        messageByGuid.set(r.msgId, msg);
      }
    }

    messages.sort((a, b) => a.timestampMs - b.timestampMs || a.msgId - b.msgId);
    pendingReactions.sort((a, b) => a.timestampMs - b.timestampMs);

    // Apply reactions chronologically (one active reaction per sender per target message in WhatsApp)
    const activeByTarget = new Map<string, Map<string, RawTapback>>();
    for (const rx of pendingReactions) {
      if (!messageByGuid.has(rx.targetMsgId)) continue;
      let perSender = activeByTarget.get(rx.targetMsgId);
      if (!perSender) {
        perSender = new Map<string, RawTapback>();
        activeByTarget.set(rx.targetMsgId, perSender);
      }

      if (!rx.emoji) {
        perSender.delete(rx.senderId);
      } else {
        const mapped = mapWhatsAppReactionEmoji(rx.emoji);
        perSender.set(rx.senderId, {
          type: mapped.type,
          emoji: mapped.emoji,
          senderId: rx.senderId,
          senderName: rx.senderName,
          timestampMs: rx.timestampMs,
        });
      }
    }

    for (const [targetId, rxMap] of activeByTarget.entries()) {
      const msg = messageByGuid.get(targetId);
      if (!msg) continue;
      const list = Array.from(rxMap.values());
      msg.tapbacks = list;
      msg.totalTapbacks = list.length;

      const grouped = new Map<string, TapbackSummary>();
      for (const item of list) {
        const key = item.type === 'custom' ? `custom:${item.emoji ?? '✨'}` : item.type;
        const existing = grouped.get(key);
        if (existing) {
          existing.count++;
          existing.senders?.push(item.senderName);
        } else {
          grouped.set(key, {
            type: item.type,
            emoji: item.emoji,
            count: 1,
            senders: [item.senderName],
          });
        }
      }
      msg.tapbackSummaries = Array.from(grouped.values()).sort((a, b) => b.count - a.count);
    }

    return {
      chatId: canonicalChatId,
      chatRowId: 0,
      chatName,
      source: 'whatsapp',
      participants,
      messages,
      messageById,
      messageByGuid,
    };
  } finally {
    db.close();
  }
}

function convertMediaToWebSafeJpeg(
  srcPath: string,
  cacheKey: string,
  mimeType?: string | null,
  maxDimension?: number,
): { filePath: string; contentType: string } | null {
  if (!fs.existsSync(srcPath) || fs.statSync(srcPath).size === 0) return null;

  const ext = path.extname(srcPath).toLowerCase();
  const mime = (mimeType || guessMimeFromExt(srcPath)).toLowerCase();
  const needsConvert =
    ext === '.heic' ||
    ext === '.heif' ||
    ext === '.tif' ||
    ext === '.tiff' ||
    mime === 'image/heic' ||
    mime === 'image/heif' ||
    Boolean(maxDimension);

  if (!needsConvert) {
    return { filePath: srcPath, contentType: mime || 'image/jpeg' };
  }

  fs.mkdirSync(MEDIA_CACHE_DIR, { recursive: true });
  const suffix = maxDimension ? `-${maxDimension}` : '';
  const cachedOut = path.join(MEDIA_CACHE_DIR, `${cacheKey}${suffix}.jpg`);
  if (fs.existsSync(cachedOut) && fs.statSync(cachedOut).size > 0) {
    return { filePath: cachedOut, contentType: 'image/jpeg' };
  }

  try {
    const args = ['-s', 'format', 'jpeg', '-s', 'formatOptions', '84'];
    if (maxDimension) {
      args.push('-Z', String(maxDimension));
    }
    args.push(srcPath, '--out', cachedOut);
    execFileSync('sips', args, { stdio: 'ignore' });
    if (fs.existsSync(cachedOut) && fs.statSync(cachedOut).size > 0) {
      return { filePath: cachedOut, contentType: 'image/jpeg' };
    }
  } catch {
    if (ext === '.jpg' || ext === '.jpeg' || ext === '.png' || ext === '.webp' || ext === '.gif') {
      return { filePath: srcPath, contentType: mime || 'image/jpeg' };
    }
  }

  return null;
}

/**
 * Resolves a WhatsApp image attachment by synthetic `attachmentId` (`WA_ATTACHMENT_OFFSET + rowid`).
 * Uses already-downloaded `local_path` or `.cache/media/wa-<rowid>.*`, and falls back to on-demand
 * `wacli media download --chat <jid> --id <msg_id>` if the image hasn't been fetched yet.
 */
export function ensureWhatsAppAttachment(
  attachmentId: number,
  maxDimension?: number,
): { filePath: string; contentType: string } | null {
  if (!isWhatsAppAttachmentId(attachmentId)) return null;
  const rowId = attachmentId - WA_ATTACHMENT_OFFSET;
  if (rowId <= 0) return null;

  const cacheKey = `wa-${rowId}`;
  fs.mkdirSync(MEDIA_CACHE_DIR, { recursive: true });

  // Fast path: check cached full-res download or resized jpeg first
  const sizedCache = maxDimension ? path.join(MEDIA_CACHE_DIR, `${cacheKey}-${maxDimension}.jpg`) : null;
  if (sizedCache && fs.existsSync(sizedCache) && fs.statSync(sizedCache).size > 0) {
    return { filePath: sizedCache, contentType: 'image/jpeg' };
  }

  const db = openWacliDbReadOnly();
  let row:
    | {
        chat_jid: string;
        msg_id: string;
        local_path: string | null;
        mime_type: string | null;
      }
    | undefined;
  try {
    row = db
      .prepare(
        `SELECT chat_jid, msg_id, local_path, mime_type FROM messages WHERE rowid = ? LIMIT 1`,
      )
      .get(rowId) as
      | {
          chat_jid: string;
          msg_id: string;
          local_path: string | null;
          mime_type: string | null;
        }
      | undefined;
  } finally {
    db.close();
  }

  if (!row) return null;

  // 1. Already downloaded inside wacli store?
  if (row.local_path && fs.existsSync(row.local_path) && fs.statSync(row.local_path).size > 0) {
    return convertMediaToWebSafeJpeg(row.local_path, cacheKey, row.mime_type, maxDimension);
  }

  // 2. Previously downloaded into our local .cache/media/ folder?
  const extFromMime =
    row.mime_type?.includes('png')
      ? '.png'
      : row.mime_type?.includes('webp')
        ? '.webp'
        : row.mime_type?.includes('gif')
          ? '.gif'
          : '.jpg';
  const localCacheOriginal = path.join(MEDIA_CACHE_DIR, `${cacheKey}-orig${extFromMime}`);
  if (fs.existsSync(localCacheOriginal) && fs.statSync(localCacheOriginal).size > 0) {
    return convertMediaToWebSafeJpeg(localCacheOriginal, cacheKey, row.mime_type, maxDimension);
  }

  // 3. On-demand download via wacli CLI (if installed)
  const wacliBin = findWacliBinary();
  if (!wacliBin) return null;

  try {
    execFileSync(
      wacliBin,
      [
        'media',
        'download',
        '--chat',
        row.chat_jid,
        '--id',
        row.msg_id,
        '--output',
        localCacheOriginal,
        '--timeout',
        '15s',
      ],
      { stdio: 'ignore', timeout: 18_000 },
    );

    if (fs.existsSync(localCacheOriginal) && fs.statSync(localCacheOriginal).size > 0) {
      return convertMediaToWebSafeJpeg(localCacheOriginal, cacheKey, row.mime_type, maxDimension);
    }
  } catch {
    // Gracefully skip expired/unavailable WhatsApp CDN media or lock contention
  }

  return null;
}

export function getWhatsAppAttachmentFileById(
  attachmentId: number,
): { filePath: string; contentType: string } | null {
  return ensureWhatsAppAttachment(attachmentId);
}

/**
 * Triggers a quick one-shot `wacli sync --once` so the user can refresh local WhatsApp history.
 */
export async function syncWhatsAppOnce(): Promise<{ ok: boolean; output: string }> {
  const wacliBin = findWacliBinary();
  if (!wacliBin) {
    throw new Error('wacli CLI is not installed. Run "brew install steipete/tap/wacli" first.');
  }

  const { stdout, stderr } = await execFileAsync(
    wacliBin,
    ['sync', '--once', '--idle-exit', '4s', '--timeout', '45s'],
    { timeout: 55_000 },
  );
  return {
    ok: true,
    output: (stdout || stderr || 'Sync completed.').trim(),
  };
}
