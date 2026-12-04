import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import { DEMO_WRAPPED } from '../src/shared/demoData.js';
import type { HealthStatus, PipelineMode, WrappedPayload } from '../src/shared/types.js';
import {
  checkContactsAccess,
  getAvatarForHandle,
  setNicknameOverrides,
} from './contacts.js';
import {
  checkFullDiskAccess,
  getAttachmentFileById,
  invalidateWrappedCache,
  listGroupChats2026,
  loadChatData2026,
} from './imessage.js';
import {
  checkWhatsAppAccess,
  getWhatsAppAttachmentFileById,
  isWhatsAppAttachmentId,
  isWhatsAppChatId,
  listWhatsAppGroupChats2026,
  loadWhatsAppChatData2026,
  syncWhatsAppOnce,
} from './whatsapp.js';
import { computeForensics } from './forensics.js';
import {
  askChatWithNeon,
  generateWrappedWithGemini,
  getGeminiKeyStatus,
  readCachedWrapped,
  saveLocalApiKey,
  writeCachedWrapped,
} from './gemini.js';
import { getSpacefastStatus, publishWrappedToSpacefast } from './share.js';

const PORT = Number(process.env.PORT) || 4310;
const IS_PROD = process.argv.includes('--prod') || process.env.NODE_ENV === 'production';

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Deduplicate concurrent Wrapped generations for the same chat + pipeline
const inFlightGenerations = new Map<string, Promise<WrappedPayload>>();

function buildHealthStatus(forceRefreshKey = false): HealthStatus {
  const fda = checkFullDiskAccess();
  const hasContactsAccess = checkContactsAccess();
  const gemini = getGeminiKeyStatus(forceRefreshKey);
  const wa = checkWhatsAppAccess();

  return {
    ok: true,
    hasFullDiskAccess: fda.ok,
    hasContactsAccess,
    hasGeminiKey: gemini.hasKey,
    geminiKeySource: gemini.source,
    chatDbPath: fda.chatDbPath,
    error: fda.error,
    hasWhatsAppAccess: wa.ok,
    wacliCliInstalled: wa.cliInstalled,
    wacliDbPath: wa.dbPath,
    whatsAppGroupCount2026: wa.groupCount2026,
    whatsAppError: wa.error,
  };
}

app.get('/api/health', (_req, res) => {
  res.json(buildHealthStatus(false));
});

app.post('/api/settings/api-key', (req, res) => {
  const apiKey = typeof req.body?.apiKey === 'string' ? req.body.apiKey.trim() : '';
  if (!apiKey) {
    res.status(400).json({ error: 'Please paste a valid Gemini API key.' });
    return;
  }

  try {
    saveLocalApiKey(apiKey);
    res.json(buildHealthStatus(true));
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Failed to save Gemini API key.',
    });
  }
});

app.get('/api/chats', (req, res) => {
  const rawSource = String(req.query.source || 'all').toLowerCase();
  const includeImessage = rawSource === 'all' || rawSource === 'imessage';
  const includeWhatsApp = rawSource === 'all' || rawSource === 'whatsapp';

  const combined = [];

  if (includeImessage) {
    const fda = checkFullDiskAccess();
    if (fda.ok) {
      try {
        combined.push(...listGroupChats2026());
      } catch (err) {
        console.error('[api/chats] Error listing iMessage group chats:', err);
      }
    }
  }

  if (includeWhatsApp) {
    const wa = checkWhatsAppAccess();
    if (wa.ok) {
      try {
        combined.push(...listWhatsAppGroupChats2026());
      } catch (err) {
        console.error('[api/chats] Error listing WhatsApp group chats:', err);
      }
    }
  }

  combined.sort((a, b) => b.messageCount2026 - a.messageCount2026);
  res.json(combined);
});

app.post('/api/whatsapp/sync', async (_req, res) => {
  try {
    const result = await syncWhatsAppOnce();
    res.json({ ...result, health: buildHealthStatus(false) });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to sync WhatsApp via wacli.',
    });
  }
});

app.post('/api/chats/:chatId/nicknames', (req, res) => {
  const chatId = String(req.params.chatId || '').trim();
  if (!chatId) {
    res.status(400).json({ error: 'Missing chatId' });
    return;
  }

  const body = req.body;
  let updates: Record<string, string> | null = null;
  if (body && typeof body === 'object') {
    if (body.nicknames && typeof body.nicknames === 'object' && !Array.isArray(body.nicknames)) {
      updates = body.nicknames as Record<string, string>;
    } else if (!Array.isArray(body)) {
      updates = body as Record<string, string>;
    }
  }

  if (!updates) {
    res.status(400).json({ error: 'Expected JSON body { nicknames: Record<string, string> }' });
    return;
  }

  try {
    const nicknames = setNicknameOverrides(chatId, updates);
    invalidateWrappedCache(chatId);
    res.json({ ok: true, chatId, nicknames });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to save nickname overrides.',
    });
  }
});

app.get('/api/wrapped/:chatId', async (req, res) => {
  const chatId = String(req.params.chatId || '').trim();
  const rawPipeline = String(req.query.pipeline || 'single-pass');
  const pipeline: PipelineMode =
    rawPipeline === 'writers-room' ? 'writers-room' : 'single-pass';
  const refresh = req.query.refresh === '1' || req.query.refresh === 'true';

  if (chatId === 'demo') {
    res.json({ ...DEMO_WRAPPED, pipelineUsed: pipeline });
    return;
  }

  const isWa = isWhatsAppChatId(chatId);
  if (isWa) {
    const wa = checkWhatsAppAccess();
    if (!wa.ok) {
      res.status(403).json({
        error: wa.error || 'WhatsApp wacli store not found. Run "wacli auth" and "wacli sync --once".',
      });
      return;
    }
  } else {
    const fda = checkFullDiskAccess();
    if (!fda.ok) {
      res.status(403).json({
        error: fda.error || 'Full Disk Access is required to read ~/Library/Messages/chat.db.',
      });
      return;
    }
  }

  if (!refresh) {
    const cached = readCachedWrapped(chatId, pipeline);
    if (cached) {
      res.json(cached);
      return;
    }
  }

  const keyStatus = getGeminiKeyStatus();
  if (!keyStatus.hasKey) {
    res.status(503).json({
      error:
        'Gemini API key not configured. Set GEMINI_API_KEY or store it in macOS Keychain ("gemini-api").',
    });
    return;
  }

  const flightKey = `${chatId}::${pipeline}`;
  let promise = inFlightGenerations.get(flightKey);
  if (!promise) {
    promise = (async () => {
      const chatData = isWa ? loadWhatsAppChatData2026(chatId) : loadChatData2026(chatId);
      if (chatData.messages.length === 0) {
        throw new Error(`No 2026 messages found in chat "${chatData.chatName}".`);
      }
      const forensics = computeForensics(chatData);
      const result = await generateWrappedWithGemini(chatData, forensics, pipeline);
      writeCachedWrapped(chatId, pipeline, result.payload);
      return result.payload;
    })().finally(() => {
      inFlightGenerations.delete(flightKey);
    });
    inFlightGenerations.set(flightKey, promise);
  }

  try {
    const payload = await promise;
    res.json(payload);
  } catch (err) {
    console.error(`[api/wrapped/${chatId}] Generation error:`, err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to generate Group Chat Wrapped.',
    });
  }
});

app.post('/api/chats/:chatId/ask', async (req, res) => {
  const chatId = String(req.params.chatId || '').trim();
  const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
  const previousInteractionId =
    typeof req.body?.previousInteractionId === 'string'
      ? req.body.previousInteractionId.trim()
      : undefined;

  if (!question) {
    res.status(400).json({ error: 'Please enter a question.' });
    return;
  }

  if (chatId === 'demo') {
    res.json({
      answer:
        'Demo Mode uses a static fixture without a live Gemini session. Select one of your real 2026 group chats to interrogate the full transcript with Gemini 4 Neon!',
      interactionId: 'demo-session',
      model: 'demo-fixture',
      reusedSession: true,
    });
    return;
  }

  const keyStatus = getGeminiKeyStatus();
  if (!keyStatus.hasKey) {
    res.status(503).json({
      error: 'Gemini API key not configured. Set GEMINI_API_KEY or configure gemini-api Keychain.',
    });
    return;
  }

  try {
    const result = await askChatWithNeon(chatId, question, previousInteractionId, () => {
      if (isWhatsAppChatId(chatId)) {
        const wa = checkWhatsAppAccess();
        if (!wa.ok) {
          throw new Error(wa.error || 'WhatsApp wacli store is unavailable.');
        }
        const chat = loadWhatsAppChatData2026(chatId);
        const forensics = computeForensics(chat);
        return { chat, forensics };
      }
      const fda = checkFullDiskAccess();
      if (!fda.ok) {
        throw new Error(fda.error || 'Full Disk Access is required to load the transcript.');
      }
      const chat = loadChatData2026(chatId);
      const forensics = computeForensics(chat);
      return { chat, forensics };
    });
    res.json(result);
  } catch (err) {
    console.error(`[api/chats/${chatId}/ask] Error:`, err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to query Gemini session.',
    });
  }
});

app.get('/api/media/:attachmentId', (req, res) => {
  const attachmentId = Number(req.params.attachmentId);
  if (!Number.isInteger(attachmentId) || attachmentId <= 0) {
    res.status(400).json({ error: 'Invalid attachmentId' });
    return;
  }

  try {
    const media = isWhatsAppAttachmentId(attachmentId)
      ? getWhatsAppAttachmentFileById(attachmentId)
      : getAttachmentFileById(attachmentId);
    if (!media) {
      res.status(404).json({ error: 'Attachment not found' });
      return;
    }
    res.setHeader('Content-Type', media.contentType);
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.sendFile(path.resolve(media.filePath), { dotfiles: 'allow' });
  } catch (err) {
    res.status(404).json({
      error: err instanceof Error ? err.message : 'Unable to serve attachment',
    });
  }
});

app.get('/api/avatar/:handleId', (req, res) => {
  const handleId = decodeURIComponent(String(req.params.handleId || ''));
  if (!handleId) {
    res.status(404).end();
    return;
  }

  try {
    const avatar = getAvatarForHandle(handleId);
    if (!avatar) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', avatar.contentType);
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.send(avatar.buffer);
  } catch {
    res.status(404).end();
  }
});

app.get('/api/share/spacefast-status', async (_req, res) => {
  try {
    const status = await getSpacefastStatus();
    res.json(status);
  } catch (err) {
    res.json({
      installed: false,
      loggedIn: false,
      error: err instanceof Error ? err.message : 'Unable to check Spacefast CLI status.',
    });
  }
});

app.post('/api/share/:chatId/spacefast', async (req, res) => {
  const chatId = String(req.params.chatId || '').trim();
  const rawPipeline = String(req.body?.pipeline || 'single-pass');
  const pipeline: PipelineMode =
    rawPipeline === 'writers-room' ? 'writers-room' : 'single-pass';
  const expires = typeof req.body?.expires === 'string' ? req.body.expires.trim() : undefined;

  if (!chatId) {
    res.status(400).json({ error: 'Missing chatId.' });
    return;
  }

  try {
    const result = await publishWrappedToSpacefast(chatId, pipeline, { expires });
    res.json({ ok: true, ...result });
  } catch (err) {
    console.error(`[api/share/${chatId}/spacefast] Error:`, err);
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Failed to publish private Spacefast link.',
    });
  }
});

if (IS_PROD) {
  const distDir = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }
}

app.listen(PORT, () => {
  const fda = checkFullDiskAccess();
  const wa = checkWhatsAppAccess();
  const gemini = getGeminiKeyStatus();
  console.log(
    `[server] Group Chat Wrapped 2026 API listening on http://localhost:${PORT}` +
      `${IS_PROD ? ' (production mode)' : ''}`,
  );
  console.log(
    `[server] iMessage FDA: ${fda.ok ? 'GRANTED' : 'MISSING'} | WhatsApp (wacli): ${
      wa.ok ? `READY (${wa.groupCount2026} groups)` : 'NOT CONFIGURED'
    } | Gemini Key: ${gemini.hasKey ? gemini.source : 'MISSING'}`,
  );
});
