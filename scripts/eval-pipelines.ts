import fs from 'node:fs';
import path from 'node:path';
import type { WrappedPayload, WrappedSlide } from '../src/shared/types.js';
import {
  checkFullDiskAccess,
  listGroupChats2026,
  loadChatData2026,
  safeCacheKey,
} from '../server/imessage.js';
import { computeForensics } from '../server/forensics.js';
import {
  generateWrappedWithGemini,
  getGeminiKeyStatus,
  type GenerationResult,
} from '../server/gemini.js';

const EVAL_DIR = path.resolve(process.cwd(), '.cache', 'eval');

function countSuspenseSlides(slides: WrappedSlide[]): number {
  return slides.filter((s) => Boolean(s.suspense)).length;
}

function getDynamicSlideKinds(slides: WrappedSlide[]): string[] {
  const anchors = new Set(['opener', 'macro-chaos', 'cast-grid', 'diagnosis']);
  return slides.filter((s) => !anchors.has(s.kind)).map((s) => s.kind);
}

function formatAccuracy(result: GenerationResult): string {
  const { citedMsgIds, validMsgIds, droppedMsgIds, uniqueMsgIdsUsed } = result.telemetry;
  if (citedMsgIds === 0) return `n/a (unique=${uniqueMsgIdsUsed})`;
  const pct = ((validMsgIds / citedMsgIds) * 100).toFixed(1);
  return `${validMsgIds}/${citedMsgIds} (${pct}%, dropped=${droppedMsgIds}, unique=${uniqueMsgIdsUsed})`;
}

function padCell(text: string, width: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= width) return clean.padEnd(width, ' ');
  return `${clean.slice(0, Math.max(1, width - 1))}…`;
}

function printSideBySide(
  chatName: string,
  messageCount: number,
  single: GenerationResult,
  writers: GenerationResult,
): void {
  const col1 = 24;
  const col2 = 44;
  const col3 = 44;
  const divider = `${'-'.repeat(col1)}-+-${'-'.repeat(col2)}-+-${'-'.repeat(col3)}`;

  const row = (label: string, a: string, b: string) =>
    `${padCell(label, col1)} | ${padCell(a, col2)} | ${padCell(b, col3)}`;

  console.log('\n==================================================================================================================');
  console.log(`A/B PIPELINE EVAL — "${chatName}" (${messageCount.toLocaleString()} messages in 2026)`);
  console.log('==================================================================================================================');
  console.log(row('METRIC', 'SINGLE-PASS (gemini-4-neon)', 'WRITERS-ROOM (hydrogen -> neon)'));
  console.log(divider);
  console.log(
    row(
      'Latency',
      `${(single.latencyMs / 1000).toFixed(2)}s`,
      `${(writers.latencyMs / 1000).toFixed(2)}s`,
    ),
  );
  console.log(
    row(
      'Total / Dynamic Slides',
      `${single.payload.slides.length} total (${getDynamicSlideKinds(single.payload.slides).length} dynamic)`,
      `${writers.payload.slides.length} total (${getDynamicSlideKinds(writers.payload.slides).length} dynamic)`,
    ),
  );
  console.log(
    row(
      'Suspense Reveals',
      String(countSuspenseSlides(single.payload.slides)),
      String(countSuspenseSlides(writers.payload.slides)),
    ),
  );
  console.log(
    row('Receipt Hydration', formatAccuracy(single), formatAccuracy(writers)),
  );
  console.log(
    row(
      'Dynamic Kinds',
      getDynamicSlideKinds(single.payload.slides).join(', '),
      getDynamicSlideKinds(writers.payload.slides).join(', '),
    ),
  );
  console.log(divider);

  console.log('\n--- HEADLINES SIDE-BY-SIDE ---');
  const maxSlides = Math.max(single.payload.slides.length, writers.payload.slides.length);
  for (let i = 0; i < maxSlides; i++) {
    const sA = single.payload.slides[i];
    const sB = writers.payload.slides[i];
    const labelA = sA ? `[${sA.kind}] ${sA.headline}` : '—';
    const labelB = sB ? `[${sB.kind}] ${sB.headline}` : '—';
    console.log(row(`Slide ${i + 1}`, labelA, labelB));
  }

  console.log('\n--- SAMPLE BURNS & VERDICTS ---');
  const sampleBurns = (payload: WrappedPayload): string[] =>
    payload.slides
      .filter((s) => s.kind !== 'opener' && s.kind !== 'cast-grid')
      .slice(0, 5)
      .map((s) => `[${s.kind}] ${s.verdict}`);

  const burnsA = sampleBurns(single.payload);
  const burnsB = sampleBurns(writers.payload);
  console.log('\n[SINGLE-PASS VERDICTS]');
  for (const b of burnsA) console.log(`  • ${b}`);
  console.log('\n[WRITERS-ROOM VERDICTS]');
  for (const b of burnsB) console.log(`  • ${b}`);

  console.log('\n--- CAST ARCHETYPES ---');
  const maxCast = Math.max(single.payload.cast.length, writers.payload.cast.length);
  for (let i = 0; i < maxCast; i++) {
    const cA = single.payload.cast[i];
    const cB = writers.payload.cast[i];
    console.log(
      row(
        cA?.name || cB?.name || `Cast ${i + 1}`,
        cA ? `${cA.archetypeTitle}: ${cA.tagline}` : '—',
        cB ? `${cB.archetypeTitle}: ${cB.tagline}` : '—',
      ),
    );
  }
  console.log('==================================================================================================================\n');
}

async function main(): Promise<void> {
  const query = process.argv.slice(2).join(' ').trim();

  const fda = checkFullDiskAccess();
  if (!fda.ok) {
    console.error(`[eval] Full Disk Access unavailable: ${fda.error}`);
    process.exit(1);
  }

  const keyStatus = getGeminiKeyStatus();
  if (!keyStatus.hasKey) {
    console.error(
      '[eval] No Gemini API key found. Set GEMINI_API_KEY or configure macOS Keychain ("gemini-api").',
    );
    process.exit(1);
  }

  const chats = listGroupChats2026();
  if (chats.length === 0) {
    console.error('[eval] No 2026 group chats found in ~/Library/Messages/chat.db.');
    process.exit(1);
  }

  let selected = chats[0];
  if (query) {
    const lower = query.toLowerCase();
    const match =
      chats.find((c) => c.chatId === query) ||
      chats.find((c) => c.displayName.toLowerCase().includes(lower)) ||
      chats.find((c) =>
        c.participants.some((p) => p.displayName.toLowerCase().includes(lower)),
      );
    if (!match) {
      console.error(`[eval] No 2026 group chat matched "${query}". Available top chats:`);
      for (const c of chats.slice(0, 10)) {
        console.error(`  - [${c.chatId}] ${c.displayName} (${c.messageCount2026} msgs)`);
      }
      process.exit(1);
    }
    selected = match;
  } else {
    console.log(
      `[eval] No chat argument supplied — defaulting to highest-volume 2026 group chat: [${selected.chatId}] "${selected.displayName}" (${selected.messageCount2026} msgs)`,
    );
  }

  console.log(`[eval] Loading 2026 messages for "${selected.displayName}" (chatId=${selected.chatId})...`);
  const chatData = loadChatData2026(selected.chatId);
  const forensics = computeForensics(chatData);
  console.log(
    `[eval] Forensics ready: ${forensics.dossier.totalMessages} msgs, ${forensics.dossier.members.length} members, ${forensics.candidates.topPhotos.length} photo candidates.`,
  );

  console.log('[eval] Running Pipeline A: single-pass (gemini-4-neon)...');
  const singleResult = await generateWrappedWithGemini(chatData, forensics, 'single-pass');
  console.log(`[eval] single-pass done in ${(singleResult.latencyMs / 1000).toFixed(2)}s.`);

  console.log('[eval] Running Pipeline B: writers-room (gemini-4-hydrogen -> gemini-4-neon)...');
  const writersResult = await generateWrappedWithGemini(chatData, forensics, 'writers-room');
  console.log(`[eval] writers-room done in ${(writersResult.latencyMs / 1000).toFixed(2)}s.`);

  fs.mkdirSync(EVAL_DIR, { recursive: true });
  const key = safeCacheKey(selected.chatId);
  const singleOut = path.join(EVAL_DIR, `${key}-single-pass.json`);
  const writersOut = path.join(EVAL_DIR, `${key}-writers-room.json`);
  const summaryOut = path.join(EVAL_DIR, `${key}-comparison.json`);

  fs.writeFileSync(singleOut, JSON.stringify(singleResult.payload, null, 2), 'utf8');
  fs.writeFileSync(writersOut, JSON.stringify(writersResult.payload, null, 2), 'utf8');
  fs.writeFileSync(
    summaryOut,
    JSON.stringify(
      {
        chatId: selected.chatId,
        chatName: selected.displayName,
        evaluatedAt: new Date().toISOString(),
        messageCount2026: chatData.messages.length,
        singlePass: {
          latencyMs: singleResult.latencyMs,
          modelUsed: singleResult.payload.modelUsed,
          slideCount: singleResult.payload.slides.length,
          dynamicKinds: getDynamicSlideKinds(singleResult.payload.slides),
          suspenseCount: countSuspenseSlides(singleResult.payload.slides),
          telemetry: singleResult.telemetry,
        },
        writersRoom: {
          latencyMs: writersResult.latencyMs,
          modelUsed: writersResult.payload.modelUsed,
          slideCount: writersResult.payload.slides.length,
          dynamicKinds: getDynamicSlideKinds(writersResult.payload.slides),
          suspenseCount: countSuspenseSlides(writersResult.payload.slides),
          telemetry: writersResult.telemetry,
        },
      },
      null,
      2,
    ),
    'utf8',
  );

  printSideBySide(selected.displayName, chatData.messages.length, singleResult, writersResult);
  console.log(`[eval] Saved outputs to:\n  - ${singleOut}\n  - ${writersOut}\n  - ${summaryOut}`);
}

main().catch((err) => {
  console.error('[eval] Fatal error:', err);
  process.exit(1);
});
