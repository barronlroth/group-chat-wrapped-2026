import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

interface BlurContextValue {
  blurredIds: Set<string>;
  hiddenSlideIds: Set<string>;
  isBlurred: (id: string) => boolean;
  isHiddenSlide: (id: string) => boolean;
  toggleBlur: (id: string) => void;
  toggleHideSlide: (id: string) => void;
  clearAll: () => void;
}

const BlurContext = createContext<BlurContextValue>({
  blurredIds: new Set(),
  hiddenSlideIds: new Set(),
  isBlurred: () => false,
  isHiddenSlide: () => false,
  toggleBlur: () => {},
  toggleHideSlide: () => {},
  clearAll: () => {},
});

export function BlurProvider({ children }: { children: ReactNode }) {
  const [blurredIds, setBlurredIds] = useState<Set<string>>(() => new Set());
  const [hiddenSlideIds, setHiddenSlideIds] = useState<Set<string>>(() => new Set());

  const toggleBlur = useCallback((id: string) => {
    setBlurredIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleHideSlide = useCallback((id: string) => {
    setHiddenSlideIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const clearAll = useCallback(() => {
    setBlurredIds(new Set());
    setHiddenSlideIds(new Set());
  }, []);

  const isBlurred = useCallback((id: string) => blurredIds.has(id), [blurredIds]);
  const isHiddenSlide = useCallback((id: string) => hiddenSlideIds.has(id), [hiddenSlideIds]);

  return (
    <BlurContext.Provider
      value={{
        blurredIds,
        hiddenSlideIds,
        isBlurred,
        isHiddenSlide,
        toggleBlur,
        toggleHideSlide,
        clearAll,
      }}
    >
      {children}
    </BlurContext.Provider>
  );
}

export function useBlurControls() {
  return useContext(BlurContext);
}
