#!/usr/bin/env tsx
/**
 * Static Bundle & Private Spacefast Share CLI for Group Chat Unwrapped 2026.
 *
 * Usage:
 *   npm run share:bundle -- <chatId> [outputDir]
 *   npm run share:spacefast -- <chatId> [--expires 7d] [--pipeline single-pass|writers-room]
 */

import type { PipelineMode } from '../src/shared/types.js';
import { buildStaticWrappedBundle, publishWrappedToSpacefast } from '../server/share.js';

function parseFlags(args: string[]): {
  positional: string[];
  expires?: string;
  pipeline: PipelineMode;
  keepBundle: boolean;
} {
  const positional: string[] = [];
  let expires: string | undefined;
  let pipeline: PipelineMode = 'single-pass';
  let keepBundle = false;

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--expires' && args[i + 1]) {
      expires = args[++i];
    } else if (a === '--pipeline' && args[i + 1]) {
      const val = args[++i];
      pipeline = val === 'writers-room' ? 'writers-room' : 'single-pass';
    } else if (a === '--keep-bundle') {
      keepBundle = true;
    } else {
      positional.push(a);
    }
  }
  return { positional, expires, pipeline, keepBundle };
}

async function main(): Promise<void> {
  const [subcmd, ...rest] = process.argv.slice(2);
  if (!subcmd || subcmd === '--help' || subcmd === '-h') {
    console.log(`Usage:
  npm run share:bundle -- <chatId> [outputDir] [--pipeline single-pass|writers-room]
  npm run share:spacefast -- <chatId> [--expires 7d] [--pipeline single-pass|writers-room]`);
    process.exit(0);
  }

  const { positional, expires, pipeline, keepBundle } = parseFlags(rest);
  const chatId = positional[0];
  if (!chatId) {
    throw new Error(`Missing <chatId>. Example: npm run share:${subcmd} -- 42`);
  }

  if (subcmd === 'bundle') {
    const result = buildStaticWrappedBundle(chatId, pipeline, positional[1]);
    console.log(JSON.stringify({ ok: true, ...result }, null, 2));
    return;
  }

  if (subcmd === 'spacefast') {
    const result = await publishWrappedToSpacefast(chatId, pipeline, {
      expires,
      keepBundle,
    });
    console.log(JSON.stringify({ ok: true, ...result }, null, 2));
    return;
  }

  throw new Error(`Unknown subcommand "${subcmd}". Use "bundle" or "spacefast".`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
