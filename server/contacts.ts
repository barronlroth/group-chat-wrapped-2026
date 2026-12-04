import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';

const CACHE_DIR = path.resolve(process.cwd(), '.cache');
const NICKNAMES_PATH = path.join(CACHE_DIR, 'nicknames.json');
const AVATAR_CACHE_DIR = path.join(CACHE_DIR, 'avatars');
const ADDRESSBOOK_ROOT = path.join(os.homedir(), 'Library', 'Application Support', 'AddressBook');

export interface ContactRecord {
  firstName: string;
  lastName: string;
  fullName: string;
  nickname: string;
  organization: string;
  avatarData?: Buffer;
}

export interface ContactsIndex {
  hasAccess: boolean;
  byPhone: Map<string, ContactRecord>;
  byEmail: Map<string, ContactRecord>;
  loadedAt: number;
}

export interface ResolvedHandle {
  handleId: string;
  displayName: string;
  firstName?: string;
  fullName?: string;
  isResolved: boolean;
  hasAvatar: boolean;
}

let cachedIndex: ContactsIndex | null = null;
const INDEX_TTL_MS = 5 * 60 * 1000;

export function normalizePhoneKey(input: string): string | null {
  const digits = input.replace(/\D/g, '');
  if (digits.length < 7) return null;
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function normalizeEmailKey(input: string): string | null {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed.includes('@')) return null;
  return trimmed;
}

export function formatFallbackHandle(handleId: string): string {
  const trimmed = handleId.trim();
  if (!trimmed) return 'Unknown';
  if (trimmed === 'me') return 'You';
  if (trimmed.includes('@')) {
    const [local] = trimmed.split('@');
    return local || trimmed;
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 11 && digits.startsWith('1')) {
    return `(${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  return trimmed;
}

function discoverAddressBookDbs(): { dbPaths: string[]; hasAccess: boolean } {
  const dbPaths: string[] = [];
  let hasAccess = false;

  const customDb = process.env.ADDRESSBOOK_DB_PATH;
  if (customDb && fs.existsSync(customDb)) {
    return { dbPaths: [customDb], hasAccess: true };
  }

  try {
    const rootDb = path.join(ADDRESSBOOK_ROOT, 'AddressBook-v22.abcddb');
    if (fs.existsSync(rootDb)) {
      fs.accessSync(rootDb, fs.constants.R_OK);
      dbPaths.push(rootDb);
      hasAccess = true;
    }
  } catch {
    // Permission denied or missing
  }

  try {
    const sourcesDir = path.join(ADDRESSBOOK_ROOT, 'Sources');
    const sourceEntries = fs.readdirSync(sourcesDir, { withFileTypes: true });
    hasAccess = true;
    for (const entry of sourceEntries) {
      if (!entry.isDirectory()) continue;
      const candidate = path.join(sourcesDir, entry.name, 'AddressBook-v22.abcddb');
      try {
        if (fs.existsSync(candidate)) {
          fs.accessSync(candidate, fs.constants.R_OK);
          dbPaths.push(candidate);
        }
      } catch {
        // Ignore unreadable source db
      }
    }
  } catch {
    // AddressBook/Sources unreadable (missing Contacts/FDA permission)
  }

  return { dbPaths, hasAccess: hasAccess && dbPaths.length > 0 };
}

function readSingleAddressBook(
  dbPath: string,
  byPhone: Map<string, ContactRecord>,
  byEmail: Map<string, ContactRecord>,
): boolean {
  let db: DatabaseSync | null = null;
  try {
    db = new DatabaseSync(dbPath, { readOnly: true });

    const recordCols = new Set(
      (db.prepare('PRAGMA table_info(ZABCDRECORD)').all() as Array<{ name: string }>).map(
        (c) => c.name,
      ),
    );
    if (!recordCols.has('Z_PK')) return false;

    const thumbExpr = recordCols.has('ZTHUMBNAILIMAGEDATA')
      ? 'ZTHUMBNAILIMAGEDATA'
      : 'NULL AS ZTHUMBNAILIMAGEDATA';
    const imageExpr = recordCols.has('ZIMAGEDATA') ? 'ZIMAGEDATA' : 'NULL AS ZIMAGEDATA';
    const nickExpr = recordCols.has('ZNICKNAME') ? 'ZNICKNAME' : 'NULL AS ZNICKNAME';
    const orgExpr = recordCols.has('ZORGANIZATION') ? 'ZORGANIZATION' : 'NULL AS ZORGANIZATION';

    const recordsByPk = new Map<number, ContactRecord>();
    const rows = db
      .prepare(
        `SELECT Z_PK, ZFIRSTNAME, ZLASTNAME, ${nickExpr}, ${orgExpr}, ${thumbExpr}, ${imageExpr} FROM ZABCDRECORD`,
      )
      .all() as Array<{
      Z_PK: number;
      ZFIRSTNAME: string | null;
      ZLASTNAME: string | null;
      ZNICKNAME: string | null;
      ZORGANIZATION: string | null;
      ZTHUMBNAILIMAGEDATA: Uint8Array | null;
      ZIMAGEDATA: Uint8Array | null;
    }>;

    for (const r of rows) {
      const firstName = (r.ZFIRSTNAME ?? '').trim();
      const lastName = (r.ZLASTNAME ?? '').trim();
      const nickname = (r.ZNICKNAME ?? '').trim();
      const organization = (r.ZORGANIZATION ?? '').trim();
      const fullName = [firstName, lastName].filter(Boolean).join(' ') || nickname || organization;
      if (!fullName) continue;

      const rawImg = r.ZTHUMBNAILIMAGEDATA ?? r.ZIMAGEDATA;
      const avatarData = rawImg && rawImg.byteLength > 0 ? Buffer.from(rawImg) : undefined;

      recordsByPk.set(Number(r.Z_PK), {
        firstName: firstName || nickname || organization,
        lastName,
        fullName,
        nickname,
        organization,
        avatarData,
      });
    }

    const tables = new Set(
      (
        db
          .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
          .all() as Array<{ name: string }>
      ).map((t) => t.name),
    );

    if (tables.has('ZABCDPHONENUMBER')) {
      const phoneRows = db
        .prepare('SELECT ZOWNER, ZFULLNUMBER FROM ZABCDPHONENUMBER WHERE ZFULLNUMBER IS NOT NULL')
        .all() as Array<{ ZOWNER: number; ZFULLNUMBER: string }>;

      for (const p of phoneRows) {
        const rec = recordsByPk.get(Number(p.ZOWNER));
        if (!rec) continue;
        const key = normalizePhoneKey(String(p.ZFULLNUMBER));
        if (!key) continue;
        const existing = byPhone.get(key);
        if (!existing || (!existing.avatarData && rec.avatarData)) {
          byPhone.set(key, rec);
        }
      }
    }

    if (tables.has('ZABCDEMAILADDRESS')) {
      const emailCols = new Set(
        (db.prepare('PRAGMA table_info(ZABCDEMAILADDRESS)').all() as Array<{ name: string }>).map(
          (c) => c.name,
        ),
      );
      const emailExpr = emailCols.has('ZADDRESSNORMALIZED')
        ? 'COALESCE(ZADDRESSNORMALIZED, ZADDRESS)'
        : 'ZADDRESS';
      const emailRows = db
        .prepare(`SELECT ZOWNER, ${emailExpr} AS EMAIL FROM ZABCDEMAILADDRESS WHERE ${emailExpr} IS NOT NULL`)
        .all() as Array<{ ZOWNER: number; EMAIL: string }>;

      for (const e of emailRows) {
        const rec = recordsByPk.get(Number(e.ZOWNER));
        if (!rec) continue;
        const key = normalizeEmailKey(String(e.EMAIL));
        if (!key) continue;
        const existing = byEmail.get(key);
        if (!existing || (!existing.avatarData && rec.avatarData)) {
          byEmail.set(key, rec);
        }
      }
    }

    return true;
  } catch {
    return false;
  } finally {
    try {
      db?.close();
    } catch {
      // ignore close errors
    }
  }
}

export function loadContactsIndex(forceReload = false): ContactsIndex {
  if (!forceReload && cachedIndex && Date.now() - cachedIndex.loadedAt < INDEX_TTL_MS) {
    return cachedIndex;
  }

  const byPhone = new Map<string, ContactRecord>();
  const byEmail = new Map<string, ContactRecord>();
  const { dbPaths } = discoverAddressBookDbs();
  let readableCount = 0;

  for (const dbPath of dbPaths) {
    if (readSingleAddressBook(dbPath, byPhone, byEmail)) {
      readableCount++;
    }
  }

  cachedIndex = {
    hasAccess: readableCount > 0,
    byPhone,
    byEmail,
    loadedAt: Date.now(),
  };
  return cachedIndex;
}

export function checkContactsAccess(): boolean {
  const index = loadContactsIndex();
  return index.hasAccess;
}

function readAllNicknames(): Record<string, Record<string, string>> {
  try {
    if (!fs.existsSync(NICKNAMES_PATH)) return {};
    const raw = fs.readFileSync(NICKNAMES_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, Record<string, string>>;
    }
  } catch {
    // Ignore corrupt file
  }
  return {};
}

function writeAllNicknames(data: Record<string, Record<string, string>>): void {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.writeFileSync(NICKNAMES_PATH, JSON.stringify(data, null, 2), 'utf8');
}

export function getNicknameOverrides(chatId: string): Record<string, string> {
  const all = readAllNicknames();
  return { ...(all[chatId] ?? {}) };
}

export function setNicknameOverrides(
  chatId: string,
  updates: Record<string, string>,
): Record<string, string> {
  const all = readAllNicknames();
  const current = { ...(all[chatId] ?? {}) };

  for (const [handleId, rawName] of Object.entries(updates)) {
    const cleaned = typeof rawName === 'string' ? rawName.trim() : '';
    if (!cleaned) {
      delete current[handleId];
    } else {
      current[handleId] = cleaned;
    }
  }

  if (Object.keys(current).length === 0) {
    delete all[chatId];
  } else {
    all[chatId] = current;
  }

  writeAllNicknames(all);
  return current;
}

export function lookupContact(handleId: string): ContactRecord | undefined {
  if (!handleId || handleId === 'me') return undefined;
  const index = loadContactsIndex();
  const emailKey = normalizeEmailKey(handleId);
  if (emailKey) {
    const byMail = index.byEmail.get(emailKey);
    if (byMail) return byMail;
  }
  const phoneKey = normalizePhoneKey(handleId);
  if (phoneKey) {
    const byNum = index.byPhone.get(phoneKey);
    if (byNum) return byNum;
  }
  return undefined;
}

export function resolveHandle(handleId: string, chatId?: string): ResolvedHandle {
  const overrides = chatId ? getNicknameOverrides(chatId) : {};
  const override = overrides[handleId]?.trim();
  const contact = lookupContact(handleId);

  if (override) {
    return {
      handleId,
      displayName: override,
      firstName: override,
      fullName: override,
      isResolved: true,
      hasAvatar: Boolean(contact?.avatarData),
    };
  }

  if (handleId === 'me') {
    return {
      handleId: 'me',
      displayName: 'You',
      firstName: 'You',
      fullName: 'You',
      isResolved: true,
      hasAvatar: false,
    };
  }

  if (contact) {
    const preferred = contact.firstName || contact.fullName;
    return {
      handleId,
      displayName: preferred,
      firstName: preferred,
      fullName: contact.fullName,
      isResolved: true,
      hasAvatar: Boolean(contact.avatarData),
    };
  }

  return {
    handleId,
    displayName: formatFallbackHandle(handleId),
    isResolved: false,
    hasAvatar: false,
  };
}

/**
 * Resolves a list of participant handleIds for a chat and upgrades duplicate
 * first names to Full Name so every member in the chat is uniquely identifiable.
 */
export function resolveChatParticipants(
  handleIds: string[],
  chatId: string,
): Map<string, ResolvedHandle> {
  const overrides = getNicknameOverrides(chatId);
  const resolved = new Map<string, ResolvedHandle>();

  for (const h of handleIds) {
    resolved.set(h, resolveHandle(h, chatId));
  }

  const nameCounts = new Map<string, number>();
  for (const item of resolved.values()) {
    const key = item.displayName.toLowerCase();
    nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1);
  }

  for (const [h, item] of resolved.entries()) {
    if (overrides[h]?.trim()) continue;
    const count = nameCounts.get(item.displayName.toLowerCase()) ?? 0;
    if (count > 1 && item.fullName && item.fullName !== item.displayName) {
      item.displayName = item.fullName;
    }
  }

  return resolved;
}

function detectImageMime(buf: Buffer): string {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return 'image/png';
  }
  if (buf.length >= 4 && buf.toString('ascii', 0, 4) === 'GIF8') {
    return 'image/gif';
  }
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    return 'image/webp';
  }
  return 'application/octet-stream';
}

export function getAvatarForHandle(handleId: string): { buffer: Buffer; contentType: string } | null {
  const contact = lookupContact(handleId);
  if (!contact?.avatarData || contact.avatarData.byteLength === 0) {
    return null;
  }

  const raw = contact.avatarData;
  const mime = detectImageMime(raw);
  if (mime === 'image/jpeg' || mime === 'image/png' || mime === 'image/webp' || mime === 'image/gif') {
    return { buffer: raw, contentType: mime };
  }

  // macOS AddressBook sometimes stores TIFF/HEIC thumbnails; convert via sips
  try {
    fs.mkdirSync(AVATAR_CACHE_DIR, { recursive: true });
    const safeKey = handleId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
    const outPath = path.join(AVATAR_CACHE_DIR, `${safeKey}.jpg`);
    if (fs.existsSync(outPath)) {
      return { buffer: fs.readFileSync(outPath), contentType: 'image/jpeg' };
    }
    const tmpPath = path.join(AVATAR_CACHE_DIR, `${safeKey}.raw`);
    fs.writeFileSync(tmpPath, raw);
    try {
      execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '85', tmpPath, '--out', outPath], {
        stdio: 'ignore',
      });
    } finally {
      try {
        fs.unlinkSync(tmpPath);
      } catch {
        // ignore
      }
    }
    if (fs.existsSync(outPath)) {
      return { buffer: fs.readFileSync(outPath), contentType: 'image/jpeg' };
    }
  } catch {
    // Fall back to returning raw bytes if sips conversion fails
  }

  return null;
}
