import type { SlideKind, WrappedSlide } from '../../shared/types';

export type PaperStockId = 'newsprint' | 'manila' | 'cobalt' | 'vermilion' | 'carbon';

export interface PaperStock {
  id: PaperStockId;
  name: string;
  bg: string;
  ink: string;
  secondaryInk: string;
  rule: string;
  clipBg: string;
  clipInk: string;
  clipMuted: string;
  clipBorder: string;
  accent: string;
  accentInk: string;
  stampInk: string;
  isDark: boolean;
}

export const PAPER_STOCKS: Record<PaperStockId, PaperStock> = {
  newsprint: {
    id: 'newsprint',
    name: 'AGED NEWSPRINT',
    bg: '#F2E9D8',
    ink: '#1A1714',
    secondaryInk: '#4A433A',
    rule: '#1A1714',
    clipBg: '#FBF7EE',
    clipInk: '#1A1714',
    clipMuted: '#534B41',
    clipBorder: '#1A1714',
    accent: '#C4281C',
    accentInk: '#FAF4E6',
    stampInk: '#B82117',
    isDark: false,
  },
  manila: {
    id: 'manila',
    name: 'MANILA CASE FOLDER',
    bg: '#ECD9AC',
    ink: '#1B1610',
    secondaryInk: '#4D4030',
    rule: '#1B1610',
    clipBg: '#FBF5E6',
    clipInk: '#1B1610',
    clipMuted: '#544736',
    clipBorder: '#1B1610',
    accent: '#B82117',
    accentInk: '#FAF4E6',
    stampInk: '#B82117',
    isDark: false,
  },
  cobalt: {
    id: 'cobalt',
    name: 'RISO COBALT STOCK',
    bg: '#1745A8',
    ink: '#F8F2E4',
    secondaryInk: '#D5E2FF',
    rule: '#F8F2E4',
    clipBg: '#FAF5EA',
    clipInk: '#1A1714',
    clipMuted: '#4A433A',
    clipBorder: '#1A1714',
    accent: '#F7E83A',
    accentInk: '#191816',
    stampInk: '#F7E83A',
    isDark: true,
  },
  vermilion: {
    id: 'vermilion',
    name: 'RISO VERMILION',
    bg: '#C82D1C',
    ink: '#FCF6EB',
    secondaryInk: '#FFE4DB',
    rule: '#FCF6EB',
    clipBg: '#FAF5EA',
    clipInk: '#1A1714',
    clipMuted: '#4A433A',
    clipBorder: '#1A1714',
    accent: '#F7E83A',
    accentInk: '#191816',
    stampInk: '#F7E83A',
    isDark: true,
  },
  carbon: {
    id: 'carbon',
    name: 'XEROX CARBON',
    bg: '#191816',
    ink: '#F5EFE0',
    secondaryInk: '#CFC6B2',
    rule: '#F5EFE0',
    clipBg: '#262420',
    clipInk: '#F5EFE0',
    clipMuted: '#C5BCAE',
    clipBorder: '#F5EFE0',
    accent: '#F7E83A',
    accentInk: '#191816',
    stampInk: '#F7E83A',
    isDark: true,
  },
};

const SLIDE_STOCK_MAP: Record<SlideKind, PaperStockId> = {
  opener: 'newsprint',
  'macro-chaos': 'cobalt',
  'the-incident': 'vermilion',
  'aged-like-milk': 'manila',
  'room-killer-monologue': 'carbon',
  'link-spammer': 'cobalt',
  'dirty-deleter': 'newsprint',
  'tapback-politics': 'manila',
  'top-photos': 'carbon',
  'chat-eras': 'newsprint',
  'cast-grid': 'manila',
  diagnosis: 'vermilion',
  'delusion-index': 'manila',
  'secret-one-on-one': 'cobalt',
  'zero-context': 'carbon',
  'wildest-stories': 'manila',
  'running-gags': 'newsprint',
  'three-am-demon': 'carbon',
  'one-word-merchant': 'newsprint',
  'yap-vs-ghost': 'cobalt',
  'left-on-crickets': 'vermilion',
};

export function getSlideStock(kind: SlideKind): PaperStock {
  return PAPER_STOCKS[SLIDE_STOCK_MAP[kind] ?? 'newsprint'];
}

const SLIDE_STAMP_MAP: Record<SlideKind, string> = {
  opener: 'UNREDACTED',
  'macro-chaos': 'EXHIBIT A',
  'the-incident': 'GUILTY',
  'aged-like-milk': 'PERJURY',
  'room-killer-monologue': 'HOSTAGE',
  'link-spammer': 'UNWATCHED',
  'dirty-deleter': 'UNSENT',
  'tapback-politics': 'RIGGED',
  'top-photos': 'EVIDENCE',
  'chat-eras': 'ARCHIVED',
  'cast-grid': 'SUSPECTS',
  diagnosis: 'UNLEAKABLE',
  'delusion-index': 'NEVER HAPPENED',
  'secret-one-on-one': 'WIRETAPPED',
  'zero-context': 'EXPLAIN THIS',
  'wildest-stories': 'TRUE STORY',
  'running-gags': 'OVERUSED',
  'three-am-demon': 'GO TO SLEEP',
  'one-word-merchant': 'LOW EFFORT',
  'yap-vs-ghost': 'MISSING',
  'left-on-crickets': 'LEFT ON READ',
};

export function getSlideStamp(kind: SlideKind): string {
  return SLIDE_STAMP_MAP[kind] ?? 'FILED';
}

export interface BlurrableItem {
  id: string;
  label: string;
  preview: string;
}

/** Extract all receipt/photo IDs on a slide so users can selectively blur/redact them before sharing. */
export function getSlideBlurrableItems(slide: WrappedSlide): BlurrableItem[] {
  const items: BlurrableItem[] = [];
  switch (slide.kind) {
    case 'the-incident':
    case 'secret-one-on-one':
    case 'three-am-demon':
      for (const r of slide.receipts) {
        items.push({ id: r.id, label: `${r.senderName} (${r.displayTime})`, preview: r.text });
      }
      break;
    case 'aged-like-milk':
      for (const p of slide.pairs) {
        items.push({
          id: p.before.id,
          label: `${p.before.senderName} — Before`,
          preview: p.before.text,
        });
        items.push({
          id: p.after.id,
          label: `${p.after.senderName} — After`,
          preview: p.after.text,
        });
      }
      break;
    case 'delusion-index':
      for (const it of slide.items) {
        if (it.receipt) {
          items.push({
            id: it.receipt.id,
            label: `${it.receipt.senderName} — ${it.planName}`,
            preview: it.receipt.text,
          });
        }
      }
      break;
    case 'room-killer-monologue':
      if (slide.roomKiller.receipt) {
        const r = slide.roomKiller.receipt;
        items.push({ id: r.id, label: `Room Kill — ${r.senderName}`, preview: r.text });
      }
      for (const r of slide.monologue.receipts) {
        items.push({ id: r.id, label: `Monologue — ${r.senderName}`, preview: r.text });
      }
      break;
    case 'zero-context':
    case 'left-on-crickets':
      for (const r of slide.receipts) {
        items.push({ id: r.id, label: `${r.senderName} (${r.displayTime})`, preview: r.text });
      }
      break;
    case 'wildest-stories':
      for (const st of slide.stories) {
        for (const r of st.receipts) {
          items.push({ id: r.id, label: `${st.title} — ${r.senderName}`, preview: r.text });
        }
      }
      break;
    case 'top-photos':
      for (const ph of slide.photos) {
        items.push({
          id: ph.id,
          label: `Photo by ${ph.senderName} (${ph.displayTime})`,
          preview: ph.caption,
        });
      }
      break;
    case 'link-spammer':
      if (slide.receipt) {
        items.push({
          id: slide.receipt.id,
          label: `${slide.receipt.senderName} (${slide.receipt.displayTime})`,
          preview: slide.receipt.text,
        });
      }
      break;
    case 'yap-vs-ghost':
      if (slide.ghost.comebackReceipt) {
        const r = slide.ghost.comebackReceipt;
        items.push({ id: r.id, label: `Comeback — ${r.senderName}`, preview: r.text });
      }
      break;
    case 'cast-grid':
      for (const m of slide.members) {
        if (m.signatureReceipt) {
          items.push({
            id: m.signatureReceipt.id,
            label: `${m.name}'s Signature Receipt`,
            preview: m.signatureReceipt.text,
          });
        }
      }
      break;
    default:
      break;
  }
  return items;
}

export function formatDurationSecs(secs: number | null): string {
  if (secs === null || Number.isNaN(secs)) return '—';
  if (secs < 60) return `${Math.round(secs)}s`;
  const mins = Math.floor(secs / 60);
  const rem = Math.round(secs % 60);
  if (mins < 60) return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins}m`;
}
