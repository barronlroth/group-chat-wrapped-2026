import { useCallback } from 'react';
import type { PrototypeTheme } from './types';

export type SfxKind = 'whoosh' | 'pop' | 'suspense' | 'slam' | 'shutter' | 'tick';

/** No-op SFX helper (background music & sound effects disabled for clean silent playback) */
export function playSfx(_kind: SfxKind, _muted = true): void {
  // Silent by design
}

export function useWrappedAudio(_theme: PrototypeTheme) {
  const toggleMute = useCallback(() => {}, []);
  const triggerSfx = useCallback((_kind: SfxKind) => {}, []);
  return { muted: true, playing: false, toggleMute, triggerSfx };
}
