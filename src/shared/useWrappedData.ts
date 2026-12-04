import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DEMO_WRAPPED } from './demoData';
import type { PipelineMode, WrappedPayload } from './types';

interface UseWrappedDataResult {
  data: WrappedPayload | null;
  loading: boolean;
  error: string | null;
  chatId: string;
  pipeline: PipelineMode;
  reload: (forceRefresh?: boolean) => void;
}

export function useWrappedData(): UseWrappedDataResult {
  const [searchParams] = useSearchParams();
  const chatId = searchParams.get('chat') || 'demo';
  const pipeline = (searchParams.get('pipeline') as PipelineMode) || 'writers-room';

  const [data, setData] = useState<WrappedPayload | null>(
    chatId === 'demo' ? DEMO_WRAPPED : null,
  );
  const [loading, setLoading] = useState<boolean>(chatId !== 'demo');
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const [forceRefresh, setForceRefresh] = useState(false);

  const reload = useCallback((refresh = false) => {
    setForceRefresh(refresh);
    setNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    if (chatId === 'demo') {
      setData(DEMO_WRAPPED);
      setLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const qs = new URLSearchParams({ pipeline });
    if (forceRefresh) qs.set('refresh', '1');

    fetch(`/api/wrapped/${encodeURIComponent(chatId)}?${qs.toString()}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || `Server returned ${res.status}`);
        }
        return res.json() as Promise<WrappedPayload>;
      })
      .then((payload) => {
        setData(payload);
        setLoading(false);
        setForceRefresh(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Failed to load Wrapped data');
        setLoading(false);
      });

    return () => controller.abort();
  }, [chatId, pipeline, nonce, forceRefresh]);

  return { data, loading, error, chatId, pipeline, reload };
}
