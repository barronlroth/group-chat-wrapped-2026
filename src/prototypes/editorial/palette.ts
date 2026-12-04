import type { SlideKind } from '../../shared/types';

export type GeometricMotif =
  | 'quarter-arcs'
  | 'dot-matrix'
  | 'diagonal-wedge'
  | 'concentric-rings'
  | 'split-blocks'
  | 'radial-burst';

export interface EditorialPalette {
  id: string;
  bg: string;
  fg: string;
  muted: string;
  accent: string;
  accentFg: string;
  surface: string;
  surfaceFg: string;
  surfaceMuted: string;
  border: string;
  graphic: string;
  hudBg: string;
  hudFg: string;
  motif: GeometricMotif;
  /** Vivid high-contrast tint safe for dark ink surfaces (>=5:1 on #0D0C0A) */
  onDarkTint: string;
}

export const PALETTES = {
  chartreuse: {
    id: 'chartreuse',
    bg: '#D9FF3F',
    fg: '#0B0B0D',
    muted: '#2A3306',
    accent: '#1535F5',
    accentFg: '#FFF8EC',
    surface: '#0B0B0D',
    surfaceFg: '#F8F7F2',
    surfaceMuted: '#C7C5BA',
    border: '#0B0B0D',
    graphic: '#C3EB26',
    hudBg: 'rgba(11, 11, 13, 0.88)',
    hudFg: '#F8F7F2',
    motif: 'quarter-arcs',
    onDarkTint: '#D9FF3F',
  },
  cobalt: {
    id: 'cobalt',
    bg: '#1535F5',
    fg: '#FFF8EC',
    muted: '#D1DCFF',
    accent: '#D9FF3F',
    accentFg: '#0B0B0D',
    surface: '#0A1C8C',
    surfaceFg: '#FFF8EC',
    surfaceMuted: '#C5D3FF',
    border: 'rgba(255, 248, 236, 0.28)',
    graphic: '#2144FF',
    hudBg: 'rgba(10, 22, 110, 0.85)',
    hudFg: '#FFF8EC',
    motif: 'dot-matrix',
    onDarkTint: '#7CA4FF',
  },
  vermilion: {
    id: 'vermilion',
    bg: '#FF4324',
    fg: '#0B0908',
    muted: '#380D06',
    accent: '#0B0908',
    accentFg: '#FFF6EB',
    surface: '#0B0908',
    surfaceFg: '#FFF6EB',
    surfaceMuted: '#D6C7BC',
    border: '#0B0908',
    graphic: '#EB3517',
    hudBg: 'rgba(11, 9, 8, 0.88)',
    hudFg: '#FFF6EB',
    motif: 'diagonal-wedge',
    onDarkTint: '#FF7058',
  },
  plum: {
    id: 'plum',
    bg: '#1A0816',
    fg: '#FFF5FB',
    muted: '#F2B8D6',
    accent: '#FF2E88',
    accentFg: '#FFF8FC',
    surface: '#2C0E26',
    surfaceFg: '#FFF5FB',
    surfaceMuted: '#EAB5D2',
    border: 'rgba(255, 245, 251, 0.22)',
    graphic: '#2B0D24',
    hudBg: 'rgba(26, 8, 22, 0.88)',
    hudFg: '#FFF5FB',
    motif: 'concentric-rings',
    onDarkTint: '#FF70B5',
  },
  pine: {
    id: 'pine',
    bg: '#095231',
    fg: '#F7F2E4',
    muted: '#C3E6D0',
    accent: '#D9FF3F',
    accentFg: '#0B0B0D',
    surface: '#053720',
    surfaceFg: '#F7F2E4',
    surfaceMuted: '#B8DEC6',
    border: 'rgba(247, 242, 228, 0.24)',
    graphic: '#0E633D',
    hudBg: 'rgba(5, 45, 27, 0.88)',
    hudFg: '#F7F2E4',
    motif: 'split-blocks',
    onDarkTint: '#4CE89A',
  },
  obsidian: {
    id: 'obsidian',
    bg: '#0B0B0E',
    fg: '#F7F5EE',
    muted: '#C4C0B6',
    accent: '#D9FF3F',
    accentFg: '#0B0B0D',
    surface: '#17171D',
    surfaceFg: '#F7F5EE',
    surfaceMuted: '#BEB9AE',
    border: 'rgba(247, 245, 238, 0.2)',
    graphic: '#15151C',
    hudBg: 'rgba(23, 23, 29, 0.9)',
    hudFg: '#F7F5EE',
    motif: 'radial-burst',
    onDarkTint: '#D9FF3F',
  },
  bone: {
    id: 'bone',
    bg: '#F4EFE2',
    fg: '#0D0C0A',
    muted: '#454137',
    accent: '#1535F5',
    accentFg: '#FFF8EC',
    surface: '#0D0C0A',
    surfaceFg: '#F4EFE2',
    surfaceMuted: '#CBC4B4',
    border: '#0D0C0A',
    graphic: '#E6DFCE',
    hudBg: 'rgba(13, 12, 10, 0.88)',
    hudFg: '#F4EFE2',
    motif: 'quarter-arcs',
    onDarkTint: '#F4EFE2',
  },
  marigold: {
    id: 'marigold',
    bg: '#FFB800',
    fg: '#0D0B07',
    muted: '#3A2B00',
    accent: '#0D0B07',
    accentFg: '#FFF7E0',
    surface: '#0D0B07',
    surfaceFg: '#FFF7E0',
    surfaceMuted: '#D6C8A3',
    border: '#0D0B07',
    graphic: '#EEA900',
    hudBg: 'rgba(13, 11, 7, 0.88)',
    hudFg: '#FFF7E0',
    motif: 'diagonal-wedge',
    onDarkTint: '#FFD24D',
  },
  magenta: {
    id: 'magenta',
    bg: '#FF2E88',
    fg: '#0F050A',
    muted: '#3D071F',
    accent: '#0F050A',
    accentFg: '#FFF5FA',
    surface: '#180610',
    surfaceFg: '#FFF5FA',
    surfaceMuted: '#EAB4CE',
    border: '#0F050A',
    graphic: '#EB2279',
    hudBg: 'rgba(24, 6, 16, 0.88)',
    hudFg: '#FFF5FA',
    motif: 'concentric-rings',
    onDarkTint: '#FF70B5',
  },
  violet: {
    id: 'violet',
    bg: '#7A28FF',
    fg: '#FFF8FE',
    muted: '#E3D1FF',
    accent: '#D9FF3F',
    accentFg: '#0B0B0D',
    surface: '#280A59',
    surfaceFg: '#FFF8FE',
    surfaceMuted: '#D6BFFF',
    border: 'rgba(255, 248, 254, 0.24)',
    graphic: '#893EFF',
    hudBg: 'rgba(40, 10, 89, 0.88)',
    hudFg: '#FFF8FE',
    motif: 'concentric-rings',
    onDarkTint: '#C296FF',
  },
} satisfies Record<string, EditorialPalette>;

const SLIDE_PALETTE_MAP: Record<SlideKind, EditorialPalette> = {
  opener: PALETTES.chartreuse,
  'macro-chaos': PALETTES.cobalt,
  'the-incident': PALETTES.vermilion,
  'aged-like-milk': PALETTES.plum,
  'delusion-index': PALETTES.pine,
  'room-killer-monologue': PALETTES.obsidian,
  'tapback-politics': PALETTES.magenta,
  'secret-one-on-one': PALETTES.cobalt,
  'zero-context': PALETTES.bone,
  'wildest-stories': PALETTES.marigold,
  'top-photos': PALETTES.bone,
  'chat-eras': PALETTES.pine,
  'running-gags': PALETTES.chartreuse,
  'three-am-demon': PALETTES.obsidian,
  'link-spammer': PALETTES.marigold,
  'dirty-deleter': PALETTES.vermilion,
  'one-word-merchant': PALETTES.pine,
  'yap-vs-ghost': PALETTES.marigold,
  'left-on-crickets': PALETTES.plum,
  'cast-grid': PALETTES.bone,
  diagnosis: PALETTES.obsidian,
};

export function getSlidePalette(kind: SlideKind): EditorialPalette {
  return SLIDE_PALETTE_MAP[kind] ?? PALETTES.chartreuse;
}

const MEMBER_PALETTES: EditorialPalette[] = [
  PALETTES.vermilion,
  PALETTES.magenta,
  PALETTES.cobalt,
  PALETTES.pine,
  PALETTES.marigold,
  PALETTES.violet,
  PALETTES.chartreuse,
];

export function getMemberPalette(index: number): EditorialPalette {
  return MEMBER_PALETTES[index % MEMBER_PALETTES.length];
}
