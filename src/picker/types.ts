import { DEMO_WRAPPED } from '../shared/demoData';
import type { ChatListItem, PipelineMode, PrototypeTheme } from '../shared/types';

export interface PrototypeSpec {
  id: PrototypeTheme;
  name: string;
  route: string;
  tagline: string;
  detail: string;
  recommended?: boolean;
}

export const PROTOTYPE_SPECS: PrototypeSpec[] = [
  {
    id: 'imessage',
    name: 'iMessage Native',
    route: '/imessage',
    tagline: 'Authentic macOS bubbles, Wildest Stories & Ask Chat',
    detail: 'Native Messages slides, uncropped Top Photos & 9:16 shareouts',
    recommended: true,
  },
  {
    id: 'editorial',
    name: 'Editorial',
    route: '/editorial',
    tagline: 'Color-blocked kinetic Wrapped',
    detail: 'Saturated full-bleed plates, oversized type, rapid cuts',
  },
  {
    id: 'zine',
    name: 'Zine / Scrapbook',
    route: '/zine',
    tagline: 'Risograph paper, Polaroids & stamps',
    detail: 'Aged newsprint spreads, highlighter swipes, ink verdicts',
  },
];

export interface PipelineOption {
  id: PipelineMode;
  label: string;
  badge: string;
  summary: string;
}

export const PIPELINE_OPTIONS: PipelineOption[] = [
  {
    id: 'single-pass',
    label: 'Single-Pass',
    badge: 'Gemini 4 Neon',
    summary:
      'Reads the full 2026 transcript once on Gemini 4 Neon (medium thinking) and keeps a live stateful session for Ask Chat follow-ups.',
  },
  {
    id: 'writers-room',
    label: "Writers' Room",
    badge: '2-Pass',
    summary:
      'Optional 2-pass pipeline: Gemini 4 Hydrogen mines receipts across 2026, then Gemini 4 Neon edits the final deck.',
  },
];

export const DEMO_CHAT_ITEM: ChatListItem = {
  chatId: DEMO_WRAPPED.chatId,
  displayName: DEMO_WRAPPED.chatName,
  messageCount2026: DEMO_WRAPPED.forensics.totalMessages,
  lastMessageAt: DEMO_WRAPPED.generatedAt,
  hasCachedWrapped: true,
  participants: DEMO_WRAPPED.cast.map((member) => ({
    handleId: member.id,
    displayName: member.name,
    isResolved: true,
  })),
};

export function buildPrototypeHref(
  route: string,
  chatId: string,
  pipeline: PipelineMode,
): string {
  const params = new URLSearchParams({ chat: chatId });
  if (chatId !== 'demo') {
    params.set('pipeline', pipeline);
  } else {
    params.set('pipeline', pipeline);
  }
  return `${route}?${params.toString()}`;
}

export function formatMessageCount(count: number): string {
  return count.toLocaleString('en-US');
}

export function formatLastActive(iso: string): string {
  if (!iso) return '2026';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '2026';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function getInitials(name: string): string {
  const cleaned = name.replace(/[^\p{L}\p{N}\s]/gu, '').trim();
  if (!cleaned) return '??';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

const AVATAR_SWATCHES = [
  { bg: '#E3ECFA', fg: '#1740A6' },
  { bg: '#F7E7DF', fg: '#9A3818' },
  { bg: '#E2F1EA', fg: '#135E3C' },
  { bg: '#F4E8F5', fg: '#78267E' },
  { bg: '#F6EED9', fg: '#845208' },
  { bg: '#E4EFF2', fg: '#195467' },
];

export function getAvatarSwatch(seed: string): { bg: string; fg: string } {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_SWATCHES[hash % AVATAR_SWATCHES.length];
}
