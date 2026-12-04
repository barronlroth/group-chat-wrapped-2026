import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { DEMO_WRAPPED } from '../src/shared/demoData.js';
import type { PipelineMode, WrappedPayload } from '../src/shared/types.js';
import { getAvatarForHandle } from './contacts.js';
import { getAttachmentFileById, safeCacheKey } from './imessage.js';
import { getWhatsAppAttachmentFileById, isWhatsAppAttachmentId } from './whatsapp.js';
import { readCachedWrapped } from './gemini.js';

const execFileAsync = promisify(execFile);

const CACHE_DIR = path.resolve(process.cwd(), '.cache');
const SHARE_EXPORT_ROOT = path.join(CACHE_DIR, 'share');
const DIST_DIR = path.resolve(process.cwd(), 'dist');

export interface StaticBundleResult {
  chatId: string;
  chatName: string;
  outDir: string;
  avatarCount: number;
  photoCount: number;
  indexBytes: number;
}

export interface SpacefastCliStatus {
  installed: boolean;
  loggedIn: boolean;
  accountSummary?: string;
}

export interface SpacefastPublishResult {
  spaceId: string;
  liveUrl: string;
  shareUrl: string;
  expiresAt: string | null;
  isPrivate: true;
  avatarCount: number;
  photoCount: number;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function extFromContentType(contentType: string): string {
  if (contentType === 'image/png') return 'png';
  if (contentType === 'image/webp') return 'webp';
  if (contentType === 'image/gif') return 'gif';
  return 'jpg';
}

function loadPayloadForShare(chatId: string, pipeline: PipelineMode): WrappedPayload {
  if (chatId === 'demo') {
    return structuredClone({ ...DEMO_WRAPPED, pipelineUsed: pipeline });
  }
  const cached =
    readCachedWrapped(chatId, pipeline) ??
    readCachedWrapped(chatId, pipeline === 'single-pass' ? 'writers-room' : 'single-pass');
  if (!cached) {
    throw new Error(
      `No cached 2026 Wrapped deck found for chat "${chatId}". Open or generate the deck first before sharing.`,
    );
  }
  return structuredClone(cached);
}

/**
 * Packs the built Vite viewer (`dist/`), cached 2026 Wrapped payload, contact avatars,
 * and curated photos into a self-contained static site directory under `.cache/share/`.
 */
export function buildStaticWrappedBundle(
  chatId: string,
  pipeline: PipelineMode = 'single-pass',
  customOutDir?: string,
): StaticBundleResult {
  const distIndex = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(distIndex)) {
    throw new Error('Production build not found at dist/index.html. Run "npm run build" first.');
  }

  const payload = loadPayloadForShare(chatId, pipeline);
  // Strip live server interaction pointer so static viewers never attempt session reuse
  delete payload.interactionId;

  const key = safeCacheKey(payload.chatId || chatId);
  const runId = crypto.randomBytes(6).toString('hex');
  const outDir = customOutDir
    ? path.resolve(customOutDir)
    : path.join(SHARE_EXPORT_ROOT, `${key}-${runId}`);

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true, mode: 0o700 });
  fs.cpSync(DIST_DIR, outDir, { recursive: true });

  // Materialize contact avatars as same-origin static files (compatible with html-to-image PNG export)
  let avatarCount = 0;
  const avatarsDir = path.join(outDir, 'avatars');
  for (let i = 0; i < payload.cast.length; i++) {
    const member = payload.cast[i];
    if (!member.avatarUrl || !member.avatarUrl.startsWith('/api/avatar/')) continue;
    const handleId = decodeURIComponent(member.avatarUrl.slice('/api/avatar/'.length));
    const av = getAvatarForHandle(handleId);
    if (!av) {
      delete member.avatarUrl;
      continue;
    }
    fs.mkdirSync(avatarsDir, { recursive: true });
    const filename = `av-${i}.${extFromContentType(av.contentType)}`;
    fs.writeFileSync(path.join(avatarsDir, filename), av.buffer);
    member.avatarUrl = `/avatars/${filename}`;
    avatarCount++;
  }

  // Materialize curated photos from top-photos slides as same-origin static files
  let photoCount = 0;
  const mediaDir = path.join(outDir, 'media');
  for (const slide of payload.slides) {
    if (slide.kind !== 'top-photos') continue;
    const kept = [];
    for (const photo of slide.photos) {
      if (!photo.imageUrl.startsWith('/api/media/')) {
        kept.push(photo);
        continue;
      }
      const attId = Number(photo.imageUrl.slice('/api/media/'.length));
      if (!Number.isInteger(attId) || attId <= 0) continue;
      const media = isWhatsAppAttachmentId(attId)
        ? getWhatsAppAttachmentFileById(attId)
        : getAttachmentFileById(attId);
      if (!media || !fs.existsSync(media.filePath)) continue;

      fs.mkdirSync(mediaDir, { recursive: true });
      const filename = `photo-${attId}.${extFromContentType(media.contentType)}`;
      fs.copyFileSync(media.filePath, path.join(mediaDir, filename));
      photo.imageUrl = `/media/${filename}`;
      kept.push(photo);
      photoCount++;
    }
    slide.photos = kept;
  }

  const serialized = JSON.stringify(payload)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

  const indexPath = path.join(outDir, 'index.html');
  const origHtml = fs.readFileSync(indexPath, 'utf8');
  const titleText = escapeHtml(`${payload.chatName} - Group Chat Unwrapped ${payload.year}`);
  const injectTag = `<script>window.__PRELOADED_WRAPPED__=${serialized};</script>`;
  const nextHtml = origHtml
    .replace(/<title>[^<]*<\/title>/, `<title>${titleText}</title>`)
    .replace('</head>', `${injectTag}\n</head>`);

  fs.writeFileSync(indexPath, nextHtml, 'utf8');

  return {
    chatId: payload.chatId || chatId,
    chatName: payload.chatName,
    outDir,
    avatarCount,
    photoCount,
    indexBytes: Buffer.byteLength(nextHtml, 'utf8'),
  };
}

/**
 * Checks whether the Spacefast CLI (`spacefast`) is installed and signed in,
 * without ever prompting interactively.
 */
export async function getSpacefastStatus(): Promise<SpacefastCliStatus> {
  try {
    const { stdout } = await execFileAsync('spacefast', ['whoami', '--non-interactive'], {
      timeout: 5000,
      env: { ...process.env, SPACEFAST_NON_INTERACTIVE: '1', NO_COLOR: '1' },
    });
    const firstLine = stdout
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find((l) => l.length > 0 && !l.startsWith('Spacefast CLI'));
    return {
      installed: true,
      loggedIn: true,
      accountSummary: firstLine || 'Signed in',
    };
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') {
      return { installed: false, loggedIn: false };
    }
    return { installed: true, loggedIn: false };
  }
}

export interface PublishSpacefastOptions {
  expires?: string;
  keepBundle?: boolean;
}

/**
 * Publishes a static Wrapped bundle to a PRIVATE Spacefast Space and creates a
 * scoped read-only viewer link that friends can open without a Spacefast account.
 */
export async function publishWrappedToSpacefast(
  chatId: string,
  pipeline: PipelineMode = 'single-pass',
  options: PublishSpacefastOptions = {},
): Promise<SpacefastPublishResult> {
  const status = await getSpacefastStatus();
  if (!status.installed) {
    throw new Error(
      'Spacefast CLI is not installed. Install it with "brew install spacefast/tap/spacefast" (or "npm install -g spacefast"), then run "spacefast login".',
    );
  }
  if (!status.loggedIn) {
    throw new Error(
      'Spacefast CLI is not signed in. Run "spacefast login" first so the private share link works directly in all browsers without an interstitial.',
    );
  }

  const expires = options.expires?.trim();
  if (expires && !/^\d+[mhd]$/.test(expires)) {
    throw new Error(
      `Invalid expiry "${expires}". Use a duration like "24h", "7d", or "30d" (or omit for no expiry).`,
    );
  }

  const bundle = buildStaticWrappedBundle(chatId, pipeline);
  const env = { ...process.env, SPACEFAST_NON_INTERACTIVE: '1', NO_COLOR: '1' };

  try {
    const safeTitle = `${bundle.chatName} 2026`.slice(0, 80);
    const { stdout: pubOut } = await execFileAsync(
      'spacefast',
      [
        'publish',
        bundle.outDir,
        '--access',
        'private',
        '--spa',
        'true',
        '--no-open',
        '--json',
        '--non-interactive',
        '--name',
        safeTitle,
      ],
      { timeout: 120_000, maxBuffer: 10 * 1024 * 1024, env },
    );

    const pubParsed = JSON.parse(pubOut) as {
      data?: { space?: { id?: string; liveUrl?: string } };
      space?: { id?: string; liveUrl?: string };
    };
    const space = pubParsed.data?.space ?? pubParsed.space;
    if (!space?.id || !space?.liveUrl) {
      throw new Error('Spacefast publish did not return a Space ID and live URL.');
    }

    const linkArgs = [
      'share',
      'link',
      'create',
      '--space',
      space.id,
      '--name',
      `${bundle.chatName} Share`.slice(0, 64),
      '--role',
      'viewer',
      '--show-secret',
      '--json',
      '--non-interactive',
    ];
    if (expires) {
      linkArgs.push('--expires', expires);
    }

    const { stdout: linkOut } = await execFileAsync('spacefast', linkArgs, {
      timeout: 30_000,
      maxBuffer: 4 * 1024 * 1024,
      env,
    });

    const linkParsed = JSON.parse(linkOut) as {
      data?: { url?: string; constraints?: { expiresAt?: string | null } };
      url?: string;
    };
    const shareUrl = linkParsed.data?.url ?? linkParsed.url;
    if (!shareUrl) {
      throw new Error('Spacefast share link creation did not return a viewer URL.');
    }

    return {
      spaceId: space.id,
      liveUrl: space.liveUrl,
      shareUrl,
      expiresAt: linkParsed.data?.constraints?.expiresAt ?? null,
      isPrivate: true,
      avatarCount: bundle.avatarCount,
      photoCount: bundle.photoCount,
    };
  } finally {
    if (!options.keepBundle) {
      try {
        fs.rmSync(bundle.outDir, { recursive: true, force: true });
      } catch {
        // ignore cleanup failure
      }
    }
  }
}
