import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import type { ChatListItem, ChatParticipant, ChatSource, TapbackSummary, TapbackType } from '../src/shared/types.js';
import { resolveChatParticipants } from './contacts.js';

export const TARGET_YEAR = 2026;
const COCOA_EPOCH_MS = Date.UTC(2001, 0, 1, 0, 0, 0, 0);
const CACHE_DIR = path.resolve(process.cwd(), '.cache');
const MEDIA_CACHE_DIR = path.join(CACHE_DIR, 'media');
const WRAPPED_CACHE_DIR = path.join(CACHE_DIR, 'wrapped');

export function getChatDbPath(): string {
  return process.env.IMESSAGE_DB_PATH || path.join(os.homedir(), 'Library', 'Messages', 'chat.db');
}

export function getAttachmentsRoot(): string {
  return (
    process.env.IMESSAGE_ATTACHMENTS_ROOT ||
    path.join(os.homedir(), 'Library', 'Messages', 'Attachments')
  );
}

export interface FullDiskAccessCheck {
  ok: boolean;
  chatDbPath: string;
  error?: string;
}

export function checkFullDiskAccess(): FullDiskAccessCheck {
  const chatDbPath = getChatDbPath();
  if (!fs.existsSync(chatDbPath)) {
    return {
      ok: false,
      chatDbPath,
      error: `Messages database not found at ${chatDbPath}. Ensure Apple Messages is configured on this Mac.`,
    };
  }

  let db: DatabaseSync | null = null;
  try {
    db = new DatabaseSync(chatDbPath, { readOnly: true });
    db.prepare('SELECT 1 FROM chat LIMIT 1').get();
    return { ok: true, chatDbPath };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    const isPermissionError =
      /EPERM|EACCES|unable to open database|authorization denied|not permitted|permission/i.test(
        rawMsg,
      );
    return {
      ok: false,
      chatDbPath,
      error: isPermissionError
        ? 'Full Disk Access required: open macOS System Settings -> Privacy & Security -> Full Disk Access, enable your Terminal app (or IDE), then restart this server.'
        : `Failed to open ${chatDbPath}: ${rawMsg}`,
    };
  } finally {
    try {
      db?.close();
    } catch {
      // ignore
    }
  }
}

export function openChatDbReadOnly(): DatabaseSync {
  const chatDbPath = getChatDbPath();
  try {
    // readBigInts: true is critical because macOS Cocoa nanosecond timestamps (~7.9e17 in 2026)
    // exceed JS Number.MAX_SAFE_INTEGER (~9e15), which causes node:sqlite to throw ERR_OUT_OF_RANGE.
    return new DatabaseSync(chatDbPath, { readOnly: true, readBigInts: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Cannot open iMessage database (${chatDbPath}) read-only. Grant Full Disk Access to your Terminal in System Settings -> Privacy & Security -> Full Disk Access. (${msg})`,
    );
  }
}

/**
 * Converts a macOS Cocoa timestamp (nanoseconds since 2001-01-01 UTC, or legacy seconds)
 * into a JS Date, preserving full precision for 64-bit BigInt nanosecond timestamps.
 */
export function cocoaToDate(raw: number | bigint | null | undefined): Date | null {
  if (raw === null || raw === undefined) return null;

  if (typeof raw === 'bigint') {
    if (raw === 0n) return null;
    const abs = raw < 0n ? -raw : raw;
    let msSinceCocoa: number;
    if (abs >= 1_000_000_000_000n) {
      // Nanoseconds (macOS High Sierra+) -> exact milliseconds via BigInt division
      msSinceCocoa = Number(raw / 1_000_000n);
    } else if (abs >= 10_000_000_000n) {
      // Microseconds
      msSinceCocoa = Number(raw / 1_000n);
    } else {
      // Legacy seconds
      msSinceCocoa = Number(raw) * 1000;
    }
    return new Date(COCOA_EPOCH_MS + msSinceCocoa);
  }

  const n = Number(raw);
  if (!Number.isFinite(n) || n === 0) return null;

  const abs = Math.abs(n);
  let msSinceCocoa: number;
  if (abs >= 1e12) {
    msSinceCocoa = n / 1e6;
  } else if (abs >= 1e10) {
    msSinceCocoa = n / 1e3;
  } else {
    msSinceCocoa = n * 1000;
  }
  return new Date(COCOA_EPOCH_MS + msSinceCocoa);
}

function getYear2026Bounds(): {
  startMs: number;
  endMs: number;
  startCocoaNs: bigint;
  endCocoaNs: bigint;
  startCocoaSec: bigint;
  endCocoaSec: bigint;
} {
  const startMs = new Date(TARGET_YEAR, 0, 1, 0, 0, 0, 0).getTime();
  const endMs = new Date(TARGET_YEAR, 11, 31, 23, 59, 59, 999).getTime();
  const startSec = BigInt(Math.floor((startMs - COCOA_EPOCH_MS) / 1000));
  const endSec = BigInt(Math.ceil((endMs - COCOA_EPOCH_MS) / 1000));
  return {
    startMs,
    endMs,
    startCocoaNs: startSec * 1_000_000_000n,
    endCocoaNs: endSec * 1_000_000_000n,
    startCocoaSec: startSec,
    endCocoaSec: endSec,
  };
}

/**
 * Decodes macOS iMessage `attributedBody` binary typedstream blobs (NSArchiver / streamtyped)
 * to extract the UTF-8 NSString / NSMutableString content whenever `message.text` is NULL.
 */
export function extractTextFromAttributedBody(
  blob: Uint8Array | Buffer | null | undefined,
): string | null {
  if (!blob || blob.byteLength === 0) return null;
  const buf = Buffer.isBuffer(blob) ? blob : Buffer.from(blob);

  const cleanExtracted = (str: string): string | null => {
    const cleaned = str
      .replace(/\uFFFC/g, '') // Inline attachment object replacement char
      .replace(/\u0000/g, '')
      .trim();
    return cleaned.length > 0 ? cleaned : null;
  };

  // Strategy 1: Standard NSArchiver / typedstream NSString or NSMutableString marker
  const markers = [Buffer.from('NSString'), Buffer.from('NSMutableString')];
  for (const marker of markers) {
    let searchStart = 0;
    while (searchStart < buf.length) {
      const idx = buf.indexOf(marker, searchStart);
      if (idx === -1) break;
      searchStart = idx + marker.length;

      // After marker, typedstream typically has 5 bytes like `0x01 0x94 0x84 0x01 0x2b` (or `0x01 0x95 ... 0x2b`)
      const windowEnd = Math.min(buf.length - 2, searchStart + 36);
      for (let i = searchStart; i < windowEnd; i++) {
        if (buf[i] === 0x2b /* '+' */ && i > searchStart && buf[i - 1] === 0x01) {
          const lenPos = i + 1;
          if (lenPos >= buf.length) continue;

          const tag = buf[lenPos];
          let strLen = 0;
          let strStart = lenPos + 1;

          if (tag < 0x80) {
            strLen = tag;
            strStart = lenPos + 1;
          } else if (tag === 0x81 && lenPos + 3 <= buf.length) {
            strLen = buf.readUInt16LE(lenPos + 1);
            strStart = lenPos + 3;
          } else if ((tag === 0x82 || tag === 0x83) && lenPos + 5 <= buf.length) {
            strLen = buf.readUInt32LE(lenPos + 1);
            strStart = lenPos + 5;
          } else {
            continue;
          }

          if (strLen > 0 && strStart + strLen <= buf.length) {
            const decoded = buf.subarray(strStart, strStart + strLen).toString('utf8');
            const cleaned = cleanExtracted(decoded);
            if (cleaned) return cleaned;
          }
        }
      }
    }
  }

  // Strategy 2: Scan for `\x01+` followed by length-prefixed UTF-8 before `\x86\x84`
  const plusSeq = Buffer.from([0x01, 0x2b]);
  let pos = 0;
  while (pos < buf.length) {
    const idx = buf.indexOf(plusSeq, pos);
    if (idx === -1) break;
    pos = idx + 2;
    if (pos >= buf.length) break;

    const tag = buf[pos];
    let strLen = 0;
    let strStart = pos + 1;
    if (tag < 0x80) {
      strLen = tag;
    } else if (tag === 0x81 && pos + 3 <= buf.length) {
      strLen = buf.readUInt16LE(pos + 1);
      strStart = pos + 3;
    } else if ((tag === 0x82 || tag === 0x83) && pos + 5 <= buf.length) {
      strLen = buf.readUInt32LE(pos + 1);
      strStart = pos + 5;
    } else {
      continue;
    }

    if (strLen > 0 && strStart + strLen <= buf.length) {
      const slice = buf.subarray(strStart, strStart + strLen);
      // Verify it isn't mostly binary control chars
      let controlCount = 0;
      for (const b of slice) {
        if (b < 0x20 && b !== 0x09 && b !== 0x0a && b !== 0x0d) controlCount++;
      }
      if (controlCount / slice.length < 0.1) {
        const cleaned = cleanExtracted(slice.toString('utf8'));
        if (cleaned) return cleaned;
      }
    }
  }

  // Strategy 3: Fallback scan between `0x01 0x2b` and `0x86 0x84` (end-of-object in streamtyped)
  const startIdx = buf.indexOf(plusSeq);
  const endMarker = Buffer.from([0x86, 0x84]);
  if (startIdx !== -1) {
    const endIdx = buf.indexOf(endMarker, startIdx + 3);
    if (endIdx > startIdx + 3) {
      // Skip 1-byte length prefix
      const candidate = buf.subarray(startIdx + 3, endIdx).toString('utf8');
      const cleaned = cleanExtracted(candidate);
      if (cleaned) return cleaned;
    }
  }

  return null;
}

export function stripGuidPrefix(guid: string | null | undefined): string | null {
  if (!guid) return null;
  const trimmed = guid.trim();
  if (!trimmed) return null;
  // macOS formats associated_message_guid as `p:0/<UUID>`, `p:1/<UUID>`, or `bp:<UUID>`
  return trimmed.replace(/^p:\d+\//, '').replace(/^bp:/, '');
}

export function mapTapbackType(associatedMessageType: number): {
  action: 'add' | 'remove' | 'none';
  type?: TapbackType;
} {
  switch (associatedMessageType) {
    case 2000:
      return { action: 'add', type: 'love' };
    case 2001:
      return { action: 'add', type: 'like' };
    case 2002:
      return { action: 'add', type: 'dislike' };
    case 2003:
      return { action: 'add', type: 'laugh' };
    case 2004:
      return { action: 'add', type: 'emphasize' };
    case 2005:
      return { action: 'add', type: 'question' };
    case 2006:
      return { action: 'add', type: 'custom' };
    case 3000:
      return { action: 'remove', type: 'love' };
    case 3001:
      return { action: 'remove', type: 'like' };
    case 3002:
      return { action: 'remove', type: 'dislike' };
    case 3003:
      return { action: 'remove', type: 'laugh' };
    case 3004:
      return { action: 'remove', type: 'emphasize' };
    case 3005:
      return { action: 'remove', type: 'question' };
    case 3006:
      return { action: 'remove', type: 'custom' };
    default:
      return { action: 'none' };
  }
}

export function formatDisplayTime(date: Date): string {
  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const month = monthNames[date.getMonth()];
  const day = date.getDate();
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${month} ${day} · ${hours}:${minutes} ${ampm}`;
}

export function formatShortTime(date: Date): string {
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${ampm}`;
}

export function formatLocalIso(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const tzOffsetMin = -date.getTimezoneOffset();
  const sign = tzOffsetMin >= 0 ? '+' : '-';
  const absMin = Math.abs(tzOffsetMin);
  const tzH = pad(Math.floor(absMin / 60));
  const tzM = pad(absMin % 60);
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}${sign}${tzH}:${tzM}`
  );
}

function getTableColumns(db: DatabaseSync, table: string): Set<string> {
  const rows = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  return new Set(rows.map((r) => r.name));
}

export function safeCacheKey(chatId: string): string {
  return chatId.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export function hasCachedWrappedForChat(chatId: string): boolean {
  const key = safeCacheKey(chatId);
  return (
    fs.existsSync(path.join(WRAPPED_CACHE_DIR, `${key}-writers-room.json`)) ||
    fs.existsSync(path.join(WRAPPED_CACHE_DIR, `${key}-single-pass.json`))
  );
}

export function invalidateWrappedCache(chatId: string): void {
  const key = safeCacheKey(chatId);
  for (const mode of ['writers-room', 'single-pass']) {
    const file = path.join(WRAPPED_CACHE_DIR, `${key}-${mode}.json`);
    try {
      if (fs.existsSync(file)) fs.unlinkSync(file);
    } catch {
      // ignore
    }
  }
}

export interface RawTapback {
  type: TapbackType;
  emoji?: string;
  senderId: string;
  senderName: string;
  timestampMs: number;
}

export interface RawAttachment {
  attachmentId: number;
  filename: string;
  mimeType: string;
  transferName: string | null;
}

export interface RawMessage {
  msgId: number;
  guid: string;
  senderId: string;
  senderName: string;
  isFromMe: boolean;
  date: Date;
  timestamp: string;
  timestampMs: number;
  displayTime: string;
  text: string;
  isRetracted: boolean;
  isEdited: boolean;
  threadOriginatorGuid: string | null;
  isAudioMessage: boolean;
  tapbacks: RawTapback[];
  tapbackSummaries: TapbackSummary[];
  totalTapbacks: number;
  attachments: RawAttachment[];
}

export interface LoadedChatData {
  chatId: string;
  chatRowId: number;
  chatName: string;
  source?: ChatSource;
  participants: ChatParticipant[];
  messages: RawMessage[];
  messageById: Map<number, RawMessage>;
  messageByGuid: Map<string, RawMessage>;
}

/**
 * Lists all 2026 macOS iMessage group chats (`chat.style = 43` OR >= 3 participants including self),
 * sorted descending by 2026 message volume.
 */
export function listGroupChats2026(): ChatListItem[] {
  const db = openChatDbReadOnly();
  try {
    const bounds = getYear2026Bounds();
    const msgCols = getTableColumns(db, 'message');
    const hasAssocType = msgCols.has('associated_message_type');
    const hasItemType = msgCols.has('item_type');

    const assocFilter = hasAssocType
      ? 'AND (m.associated_message_type IS NULL OR m.associated_message_type = 0)'
      : '';
    const itemFilter = hasItemType ? 'AND (m.item_type IS NULL OR m.item_type = 0)' : '';

    // Find candidate group chats with 2026 message volume
    const chatRows = db
      .prepare(
        `
        SELECT
          c.ROWID AS chatRowId,
          c.guid AS chatGuid,
          c.chat_identifier AS chatIdentifier,
          c.display_name AS displayName,
          c.style AS style,
          COUNT(m.ROWID) AS msgCount2026,
          MAX(m.date) AS lastDate,
          (SELECT COUNT(DISTINCT chj.handle_id) FROM chat_handle_join chj WHERE chj.chat_id = c.ROWID) AS otherParticipantCount
        FROM chat c
        INNER JOIN chat_message_join cmj ON cmj.chat_id = c.ROWID
        INNER JOIN message m ON m.ROWID = cmj.message_id
        WHERE (
          (m.date >= ? AND m.date <= ?)
          OR (m.date >= ? AND m.date <= ?)
        )
        ${assocFilter}
        ${itemFilter}
        GROUP BY c.ROWID
        HAVING c.style = 43 OR otherParticipantCount >= 2
        ORDER BY msgCount2026 DESC
        `,
      )
      .all(
        bounds.startCocoaNs,
        bounds.endCocoaNs,
        bounds.startCocoaSec,
        bounds.endCocoaSec,
      ) as Array<{
      chatRowId: number;
      chatGuid: string | null;
      chatIdentifier: string | null;
      displayName: string | null;
      style: number | null;
      msgCount2026: number;
      lastDate: number | bigint | null;
      otherParticipantCount: number;
    }>;

    const handleStmt = db.prepare(
      `
      SELECT DISTINCT h.id AS handleId
      FROM chat_handle_join chj
      INNER JOIN handle h ON h.ROWID = chj.handle_id
      WHERE chj.chat_id = ?
      ORDER BY h.id ASC
      `,
    );

    const items: ChatListItem[] = [];
    for (const row of chatRows) {
      const chatId = String(row.chatRowId);
      const handleRows = handleStmt.all(row.chatRowId) as Array<{ handleId: string }>;
      const otherHandleIds = handleRows.map((h) => h.handleId).filter(Boolean);
      const allHandleIds = ['me', ...otherHandleIds];
      const resolvedMap = resolveChatParticipants(allHandleIds, chatId);

      const participants: ChatParticipant[] = allHandleIds.map((hid) => {
        const res = resolvedMap.get(hid)!;
        return {
          handleId: hid,
          displayName: res.displayName,
          isResolved: res.isResolved,
          isMe: hid === 'me',
          avatarUrl: res.hasAvatar ? `/api/avatar/${encodeURIComponent(hid)}` : undefined,
        };
      });

      const explicitName = (row.displayName ?? '').trim();
      let displayName = explicitName;
      if (!displayName) {
        const otherNames = participants
          .filter((p) => !p.isMe)
          .map((p) => p.displayName);
        if (otherNames.length <= 4) {
          displayName = otherNames.join(', ') || row.chatIdentifier || `Group Chat #${chatId}`;
        } else {
          displayName = `${otherNames.slice(0, 3).join(', ')} +${otherNames.length - 3}`;
        }
      }

      const lastDate = cocoaToDate(row.lastDate);
      items.push({
        chatId,
        displayName,
        source: 'imessage',
        messageCount2026: Number(row.msgCount2026),
        lastMessageAt: lastDate ? formatLocalIso(lastDate) : `${TARGET_YEAR}-01-01T00:00:00Z`,
        participants,
        hasCachedWrapped: hasCachedWrappedForChat(chatId),
      });
    }

    return items;
  } finally {
    db.close();
  }
}

/**
 * Loads all 2026 messages, tapbacks, participants, and image attachments for a specific chatId.
 */
export function loadChatData2026(chatId: string): LoadedChatData {
  const db = openChatDbReadOnly();
  try {
    const bounds = getYear2026Bounds();
    const numericId = Number(chatId);
    const chatRow = (
      Number.isInteger(numericId) && String(numericId) === chatId
        ? db
            .prepare(
              'SELECT ROWID AS chatRowId, guid, chat_identifier, display_name, style FROM chat WHERE ROWID = ?',
            )
            .get(numericId)
        : db
            .prepare(
              'SELECT ROWID AS chatRowId, guid, chat_identifier, display_name, style FROM chat WHERE guid = ? OR chat_identifier = ?',
            )
            .get(chatId, chatId)
    ) as
      | {
          chatRowId: number;
          guid: string | null;
          chat_identifier: string | null;
          display_name: string | null;
          style: number | null;
        }
      | undefined;

    if (!chatRow) {
      throw new Error(`Chat "${chatId}" not found in iMessage database.`);
    }

    const canonicalChatId = String(chatRow.chatRowId);
    const msgCols = getTableColumns(db, 'message');
    const attCols = getTableColumns(db, 'attachment');

    // Collect participants from chat_handle_join AND actual 2026 message senders
    const joinedHandles = (
      db
        .prepare(
          `
          SELECT DISTINCT h.id AS handleId
          FROM chat_handle_join chj
          INNER JOIN handle h ON h.ROWID = chj.handle_id
          WHERE chj.chat_id = ?
          `,
        )
        .all(chatRow.chatRowId) as Array<{ handleId: string }>
    )
      .map((r) => r.handleId)
      .filter(Boolean);

    const handleSet = new Set<string>(['me', ...joinedHandles]);

    const selectExpr = (col: string, alias = col) =>
      msgCols.has(col) ? `m.${col} AS ${alias}` : `NULL AS ${alias}`;

    const rows = db
      .prepare(
        `
        SELECT
          m.ROWID AS msgId,
          m.guid AS guid,
          m.text AS text,
          ${selectExpr('attributedBody')},
          m.date AS date,
          m.is_from_me AS isFromMe,
          h.id AS handleId,
          ${selectExpr('associated_message_type', 'associatedMessageType')},
          ${selectExpr('associated_message_guid', 'associatedMessageGuid')},
          ${selectExpr('associated_message_emoji', 'associatedMessageEmoji')},
          ${selectExpr('date_retracted', 'dateRetracted')},
          ${selectExpr('date_edited', 'dateEdited')},
          ${selectExpr('thread_originator_guid', 'threadOriginatorGuid')},
          ${selectExpr('is_audio_message', 'isAudioMessage')},
          ${selectExpr('item_type', 'itemType')}
        FROM chat_message_join cmj
        INNER JOIN message m ON m.ROWID = cmj.message_id
        LEFT JOIN handle h ON h.ROWID = m.handle_id
        WHERE cmj.chat_id = ?
          AND (
            (m.date >= ? AND m.date <= ?)
            OR (m.date >= ? AND m.date <= ?)
          )
        ORDER BY m.date ASC, m.ROWID ASC
        `,
      )
      .all(
        chatRow.chatRowId,
        bounds.startCocoaNs,
        bounds.endCocoaNs,
        bounds.startCocoaSec,
        bounds.endCocoaSec,
      ) as Array<{
      msgId: number;
      guid: string | null;
      text: string | null;
      attributedBody: Uint8Array | null;
      date: number | bigint | null;
      isFromMe: number | null;
      handleId: string | null;
      associatedMessageType: number | null;
      associatedMessageGuid: string | null;
      associatedMessageEmoji: string | null;
      dateRetracted: number | bigint | null;
      dateEdited: number | bigint | null;
      threadOriginatorGuid: string | null;
      isAudioMessage: number | null;
      itemType: number | null;
    }>;

    for (const r of rows) {
      if (!r.isFromMe && r.handleId) {
        handleSet.add(r.handleId);
      }
    }

    const allHandleIds = Array.from(handleSet);
    const resolvedMap = resolveChatParticipants(allHandleIds, canonicalChatId);

    const participants: ChatParticipant[] = allHandleIds.map((hid) => {
      const res = resolvedMap.get(hid)!;
      return {
        handleId: hid,
        displayName: res.displayName,
        isResolved: res.isResolved,
        isMe: hid === 'me',
        avatarUrl: res.hasAvatar ? `/api/avatar/${encodeURIComponent(hid)}` : undefined,
      };
    });

    const explicitName = (chatRow.display_name ?? '').trim();
    const otherNames = participants.filter((p) => !p.isMe).map((p) => p.displayName);
    const chatName =
      explicitName ||
      (otherNames.length <= 4
        ? otherNames.join(', ')
        : `${otherNames.slice(0, 3).join(', ')} +${otherNames.length - 3}`) ||
      chatRow.chat_identifier ||
      `Group Chat #${canonicalChatId}`;

    // Query image attachments for this chat's 2026 messages
    const attByMsgId = new Map<number, RawAttachment[]>();
    if (attCols.has('filename')) {
      const transferExpr = attCols.has('transfer_name') ? 'a.transfer_name' : 'NULL';
      const mimeExpr = attCols.has('mime_type') ? 'a.mime_type' : 'NULL';
      const attRows = db
        .prepare(
          `
          SELECT
            maj.message_id AS msgId,
            a.ROWID AS attachmentId,
            a.filename AS filename,
            ${mimeExpr} AS mimeType,
            ${transferExpr} AS transferName
          FROM chat_message_join cmj
          INNER JOIN message m ON m.ROWID = cmj.message_id
          INNER JOIN message_attachment_join maj ON maj.message_id = m.ROWID
          INNER JOIN attachment a ON a.ROWID = maj.attachment_id
          WHERE cmj.chat_id = ?
            AND (
              (m.date >= ? AND m.date <= ?)
              OR (m.date >= ? AND m.date <= ?)
            )
            AND a.filename IS NOT NULL
            AND (
              ${mimeExpr} LIKE 'image/%'
              OR LOWER(a.filename) LIKE '%.jpg'
              OR LOWER(a.filename) LIKE '%.jpeg'
              OR LOWER(a.filename) LIKE '%.png'
              OR LOWER(a.filename) LIKE '%.heic'
              OR LOWER(a.filename) LIKE '%.heif'
              OR LOWER(a.filename) LIKE '%.webp'
            )
          `,
        )
        .all(
          chatRow.chatRowId,
          bounds.startCocoaNs,
          bounds.endCocoaNs,
          bounds.startCocoaSec,
          bounds.endCocoaSec,
        ) as Array<{
        msgId: number;
        attachmentId: number;
        filename: string;
        mimeType: string | null;
        transferName: string | null;
      }>;

      for (const a of attRows) {
        const list = attByMsgId.get(Number(a.msgId)) ?? [];
        list.push({
          attachmentId: Number(a.attachmentId),
          filename: a.filename,
          mimeType: a.mimeType || guessMimeFromPath(a.filename),
          transferName: a.transferName,
        });
        attByMsgId.set(Number(a.msgId), list);
      }
    }

    const messages: RawMessage[] = [];
    const messageById = new Map<number, RawMessage>();
    const messageByGuid = new Map<string, RawMessage>();

    interface PendingTapback {
      action: 'add' | 'remove';
      type: TapbackType;
      emoji?: string;
      targetGuid: string;
      senderId: string;
      senderName: string;
      timestampMs: number;
    }
    const pendingTapbacks: PendingTapback[] = [];

    for (const r of rows) {
      const date = cocoaToDate(r.date);
      if (!date) continue;
      const ms = date.getTime();
      if (ms < bounds.startMs || ms > bounds.endMs) continue;

      const isFromMe = Number(r.isFromMe) === 1;
      const senderId = isFromMe ? 'me' : r.handleId || 'unknown';
      const senderName = resolvedMap.get(senderId)?.displayName || (isFromMe ? 'You' : senderId);

      const assocType = Number(r.associatedMessageType ?? 0);
      if (assocType >= 2000 && assocType <= 3006) {
        const mapped = mapTapbackType(assocType);
        const targetGuid = stripGuidPrefix(r.associatedMessageGuid);
        if (mapped.action !== 'none' && mapped.type && targetGuid) {
          pendingTapbacks.push({
            action: mapped.action,
            type: mapped.type,
            emoji:
              mapped.type === 'custom'
                ? (r.associatedMessageEmoji ?? '').trim() || undefined
                : undefined,
            targetGuid,
            senderId,
            senderName,
            timestampMs: ms,
          });
        }
        continue;
      }

      // Skip system / group rename / member join-leave events (item_type !== 0)
      if (r.itemType !== null && Number(r.itemType) !== 0) {
        continue;
      }

      const rawText = (r.text ?? '').replace(/\uFFFC/g, '').trim();
      const decodedText = rawText || extractTextFromAttributedBody(r.attributedBody) || '';
      const isRetracted = Boolean(
        r.dateRetracted && r.dateRetracted !== 0 && r.dateRetracted !== 0n,
      );
      const isEdited = Boolean(r.dateEdited && r.dateEdited !== 0 && r.dateEdited !== 0n);
      const isAudioMessage = Number(r.isAudioMessage ?? 0) === 1;
      const attachments = attByMsgId.get(Number(r.msgId)) ?? [];

      // Skip completely empty ghost rows that have no text, no attachment, not audio, not retracted
      if (!decodedText && attachments.length === 0 && !isAudioMessage && !isRetracted) {
        continue;
      }

      const msg: RawMessage = {
        msgId: Number(r.msgId),
        guid: r.guid || `rowid-${r.msgId}`,
        senderId,
        senderName,
        isFromMe,
        date,
        timestamp: formatLocalIso(date),
        timestampMs: ms,
        displayTime: formatDisplayTime(date),
        text: decodedText,
        isRetracted,
        isEdited,
        threadOriginatorGuid: stripGuidPrefix(r.threadOriginatorGuid),
        isAudioMessage,
        tapbacks: [],
        tapbackSummaries: [],
        totalTapbacks: 0,
        attachments,
      };

      messages.push(msg);
      messageById.set(msg.msgId, msg);
      if (r.guid) {
        messageByGuid.set(r.guid, msg);
      }
    }

    // Guarantee strict chronological ordering even if a database mixes legacy-second & nanosecond timestamps
    messages.sort((a, b) => a.timestampMs - b.timestampMs || a.msgId - b.msgId);
    pendingTapbacks.sort((a, b) => a.timestampMs - b.timestampMs);

    // Apply tapbacks chronologically (respecting removals 3000-3006)
    const activeTapbacksByTarget = new Map<string, Map<string, RawTapback>>();
    for (const tb of pendingTapbacks) {
      const target = messageByGuid.get(tb.targetGuid);
      if (!target) continue;

      let map = activeTapbacksByTarget.get(tb.targetGuid);
      if (!map) {
        map = new Map<string, RawTapback>();
        activeTapbacksByTarget.set(tb.targetGuid, map);
      }

      const dedupeKey =
        tb.type === 'custom'
          ? `${tb.senderId}:custom:${tb.emoji ?? ''}`
          : `${tb.senderId}:${tb.type}`;

      if (tb.action === 'remove') {
        map.delete(dedupeKey);
      } else {
        map.set(dedupeKey, {
          type: tb.type,
          emoji: tb.emoji,
          senderId: tb.senderId,
          senderName: tb.senderName,
          timestampMs: tb.timestampMs,
        });
      }
    }

    for (const [guid, tbMap] of activeTapbacksByTarget.entries()) {
      const msg = messageByGuid.get(guid);
      if (!msg) continue;
      const list = Array.from(tbMap.values());
      msg.tapbacks = list;
      msg.totalTapbacks = list.length;

      // Summarize by type (and emoji for custom)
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
      chatRowId: Number(chatRow.chatRowId),
      chatName,
      source: 'imessage',
      participants,
      messages,
      messageById,
      messageByGuid,
    };
  } finally {
    db.close();
  }
}

function guessMimeFromPath(filePath: string): string {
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
    case '.heif':
      return 'image/heif';
    default:
      return 'application/octet-stream';
  }
}

export function resolveSafeAttachmentPath(rawFilename: string): string | null {
  if (!rawFilename) return null;
  const expanded = rawFilename.startsWith('~/')
    ? path.join(os.homedir(), rawFilename.slice(2))
    : rawFilename;
  const resolved = path.resolve(expanded);
  const allowedRoot = path.resolve(getAttachmentsRoot());

  // Prevent path traversal outside ~/Library/Messages/Attachments
  if (!resolved.startsWith(allowedRoot + path.sep) && resolved !== allowedRoot) {
    return null;
  }
  if (!fs.existsSync(resolved)) return null;
  return resolved;
}

/**
 * Ensures an attachment is available as a web/vision-friendly JPEG (converting HEIC/HEIF/TIFF
 * via macOS `sips` into `.cache/media/`).
 */
export function ensureWebSafeAttachment(
  attachmentId: number,
  rawFilename: string,
  mimeType?: string | null,
  maxDimension?: number,
): { filePath: string; contentType: string } | null {
  const safeSrc = resolveSafeAttachmentPath(rawFilename);
  if (!safeSrc) return null;

  const ext = path.extname(safeSrc).toLowerCase();
  const mime = (mimeType || guessMimeFromPath(safeSrc)).toLowerCase();
  const needsConvert =
    ext === '.heic' ||
    ext === '.heif' ||
    ext === '.tif' ||
    ext === '.tiff' ||
    mime === 'image/heic' ||
    mime === 'image/heif' ||
    mime === 'image/tiff' ||
    Boolean(maxDimension);

  if (!needsConvert) {
    return { filePath: safeSrc, contentType: mime || 'image/jpeg' };
  }

  fs.mkdirSync(MEDIA_CACHE_DIR, { recursive: true });
  const suffix = maxDimension ? `-${maxDimension}` : '';
  const cachedOut = path.join(MEDIA_CACHE_DIR, `${attachmentId}${suffix}.jpg`);

  if (fs.existsSync(cachedOut) && fs.statSync(cachedOut).size > 0) {
    return { filePath: cachedOut, contentType: 'image/jpeg' };
  }

  try {
    const args = ['-s', 'format', 'jpeg', '-s', 'formatOptions', '84'];
    if (maxDimension) {
      args.push('-Z', String(maxDimension));
    }
    args.push(safeSrc, '--out', cachedOut);
    execFileSync('sips', args, { stdio: 'ignore' });
    if (fs.existsSync(cachedOut) && fs.statSync(cachedOut).size > 0) {
      return { filePath: cachedOut, contentType: 'image/jpeg' };
    }
  } catch {
    // If sips fails on a normal jpg/png, serve original directly
    if (ext === '.jpg' || ext === '.jpeg' || ext === '.png' || ext === '.webp' || ext === '.gif') {
      return { filePath: safeSrc, contentType: mime || 'image/jpeg' };
    }
  }

  return null;
}

export function getAttachmentFileById(
  attachmentId: number,
): { filePath: string; contentType: string } | null {
  if (!Number.isInteger(attachmentId) || attachmentId <= 0) return null;

  const db = openChatDbReadOnly();
  try {
    const attCols = getTableColumns(db, 'attachment');
    const mimeExpr = attCols.has('mime_type') ? 'mime_type' : 'NULL AS mime_type';
    const row = db
      .prepare(`SELECT filename, ${mimeExpr} FROM attachment WHERE ROWID = ?`)
      .get(attachmentId) as { filename: string | null; mime_type: string | null } | undefined;

    if (!row?.filename) return null;
    return ensureWebSafeAttachment(attachmentId, row.filename, row.mime_type);
  } finally {
    db.close();
  }
}
