import type {
  CastMember,
  HydratedReceipt,
  WrappedPayload,
  WrappedSlide,
} from '../../shared/types';

export type LinearDeckStep =
  | { type: 'tease'; id: string; slide: WrappedSlide }
  | { type: 'slide'; id: string; slide: WrappedSlide };

/**
 * Flattens slides into a clean, 100% linear manual deck where any suspense tease
 * is its own first-class slide right before the reveal slide.
 */
export function buildLinearDeck(slides: WrappedSlide[]): LinearDeckStep[] {
  const steps: LinearDeckStep[] = [];
  for (const slide of slides) {
    if (slide.suspense) {
      steps.push({
        type: 'tease',
        id: `${slide.id}__tease`,
        slide,
      });
    }
    steps.push({
      type: 'slide',
      id: slide.id,
      slide,
    });
  }
  return steps;
}

/**
 * Strict Apple Messages ownership rule:
 * Blue right-aligned bubbles ONLY ever represent messages sent by the current user ("You" / isFromMe).
 */
export function isReceiptFromMe(receipt: HydratedReceipt): boolean {
  if (receipt.isFromMe === true) return true;
  if (receipt.senderId === 'me') return true;
  if (receipt.senderName.trim().toLowerCase() === 'you') return true;
  return false;
}

/**
 * Resolves a CastMember by handleId or displayName so incoming bubbles & stat headers
 * display real macOS Contact photos and true First+Last initials.
 */
export function findCastMember(
  cast: CastMember[],
  idOrName?: string,
): CastMember | undefined {
  if (!idOrName) return undefined;
  const target = idOrName.trim().toLowerCase();
  return cast.find(
    (m) =>
      m.id.toLowerCase() === target ||
      m.name.trim().toLowerCase() === target,
  );
}

function cleanSubhead(text?: string): string | undefined {
  if (!text) return undefined;
  let out = text
    .replace(/curated by gemini vision from/i, 'Top-reacted picks from')
    .replace(/gemini vision/gi, 'the archive')
    .replace(/\(utility screenshots excluded\)/gi, '')
    .replace(/\bz-score\b/gi, 'spike')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return out || undefined;
}

export interface SlideHeaderCopy {
  /** Clear Spotify-Wrapped-style category H1 (tells you immediately what this slide is about) */
  categoryTitle: string;
  /** Editorialized tabloid title / punchy subtitle */
  editorialSubtitle?: string;
  /** Optional concise factual context line */
  contextLine?: string;
}

export function getSlideHeaderCopy(
  slide: WrappedSlide,
  data: WrappedPayload,
): SlideHeaderCopy {
  switch (slide.kind) {
    case 'opener':
      return {
        categoryTitle: `Group Chat Wrapped ${data.year}: ${data.chatName}`,
        editorialSubtitle: slide.headline,
        contextLine: cleanSubhead(slide.subhead || slide.seasonSubtitle),
      };
    case 'macro-chaos':
      return {
        categoryTitle: `Most Active Month: ${slide.busiestMonth}`,
        editorialSubtitle: slide.headline,
        contextLine: cleanSubhead(slide.subhead),
      };
    case 'the-incident':
      return {
        categoryTitle: `Most Active Day: ${slide.dateLabel}`,
        editorialSubtitle: slide.headline,
        contextLine: `${slide.messageCount.toLocaleString()} messages · ${slide.spikeMultiplier.toFixed(1)}× busier than an average day`,
      };
    case 'aged-like-milk':
      return {
        categoryTitle: 'Biggest Switch-Ups',
        editorialSubtitle: slide.headline,
        contextLine: cleanSubhead(slide.subhead),
      };
    case 'delusion-index':
      return {
        categoryTitle: 'Plans That Never Happened',
        editorialSubtitle: slide.headline,
        contextLine: cleanSubhead(slide.subhead),
      };
    case 'room-killer-monologue':
      return {
        categoryTitle: 'Conversation Killer vs. Solo Monologue',
        editorialSubtitle: slide.headline,
        contextLine: cleanSubhead(slide.subhead),
      };
    case 'tapback-politics':
      return {
        categoryTitle: 'Reaction Leaderboard',
        editorialSubtitle: slide.headline,
        contextLine: cleanSubhead(slide.subhead),
      };
    case 'secret-one-on-one':
      return {
        categoryTitle: 'The Secret 1-on-1 Chat',
        editorialSubtitle: slide.headline,
        contextLine: cleanSubhead(slide.subhead),
      };
    case 'zero-context':
      return {
        categoryTitle: 'Wildest Out-of-Context Texts',
        editorialSubtitle: slide.headline,
        contextLine: cleanSubhead(slide.subhead),
      };
    case 'wildest-stories':
      return {
        categoryTitle: `Wildest Stories of ${data.year}`,
        editorialSubtitle: slide.headline,
        contextLine: cleanSubhead(slide.subhead),
      };
    case 'top-photos':
      return {
        categoryTitle: 'Most-Reacted Photos',
        editorialSubtitle: slide.headline,
        contextLine: `Top-reacted images from ${data.year}`,
      };
    case 'chat-eras':
      return {
        categoryTitle: `Your ${data.year} Chat Eras`,
        editorialSubtitle: slide.headline,
        contextLine: cleanSubhead(slide.subhead),
      };
    case 'running-gags':
      return {
        categoryTitle: 'Biggest Inside Jokes',
        editorialSubtitle: slide.headline,
        contextLine: cleanSubhead(slide.subhead),
      };
    case 'three-am-demon':
      return {
        categoryTitle: 'Late-Night Texter',
        editorialSubtitle: slide.headline,
        contextLine: cleanSubhead(slide.subhead),
      };
    case 'link-spammer':
      return {
        categoryTitle: 'Most Ignored Link Spammer',
        editorialSubtitle: slide.headline,
        contextLine: cleanSubhead(slide.subhead),
      };
    case 'dirty-deleter':
      return {
        categoryTitle: 'Most Unsent & Edited Texts',
        editorialSubtitle: slide.headline,
        contextLine: cleanSubhead(slide.subhead),
      };
    case 'one-word-merchant':
      return {
        categoryTitle: 'Shortest vs. Longest Texters',
        editorialSubtitle: slide.headline,
        contextLine: cleanSubhead(slide.subhead),
      };
    case 'yap-vs-ghost':
      return {
        categoryTitle: 'Biggest Yapper vs. Biggest Ghost',
        editorialSubtitle: slide.headline,
        contextLine: cleanSubhead(slide.subhead),
      };
    case 'left-on-crickets':
      return {
        categoryTitle: 'Most Ignored Messages',
        editorialSubtitle: slide.headline,
        contextLine: cleanSubhead(slide.subhead),
      };
    case 'cast-grid':
      return {
        categoryTitle: `The Cast of ${data.year}`,
        editorialSubtitle: slide.headline,
        contextLine: 'Click any member for their full breakdown & 9:16 card',
      };
    case 'diagnosis':
      return {
        categoryTitle: `Your ${data.year} Group Diagnosis`,
        editorialSubtitle: slide.headline,
        contextLine: slide.diagnosisTitle,
      };
  }
}
