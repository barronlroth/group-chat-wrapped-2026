import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  FlaskConical,
  MessageSquare,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Terminal,
  X,
} from 'lucide-react';
import type { ChatListItem, HealthStatus, PipelineMode } from '../shared/types';
import { AccessRecoveryPanel, DiagnosticsBar } from './DiagnosticsBar';
import { CastInspector } from './CastInspector';
import {
  DEMO_CHAT_ITEM,
  PROTOTYPE_SPECS,
  buildPrototypeHref,
  formatLastActive,
  formatMessageCount,
} from './types';
import './picker.css';

export default function PickerPage() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [serverOffline, setServerOffline] = useState(false);
  const [chats, setChats] = useState<ChatListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);

  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'imessage' | 'whatsapp'>('all');
  const [syncingWa, setSyncingWa] = useState(false);
  const [waSyncNotice, setWaSyncNotice] = useState<string | null>(null);
  const [copiedWacliCmd, setCopiedWacliCmd] = useState(false);
  const [selectedChatId, setSelectedChatId] = useState<string>(DEMO_CHAT_ITEM.chatId);
  const [pipeline, setPipeline] = useState<PipelineMode>('single-pass');
  const [apiKeyOpen, setApiKeyOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const hasAutoSelectedRealChat = useRef(false);

  const loadWorkspace = useCallback(async (isManualRecheck = false) => {
    if (isManualRecheck) {
      setChecking(true);
    } else {
      setLoading(true);
    }

    try {
      const healthRes = await fetch('/api/health');
      if (!healthRes.ok) {
        throw new Error(`Health check failed (${healthRes.status})`);
      }
      const healthData = (await healthRes.json()) as HealthStatus;
      setHealth(healthData);
      setServerOffline(false);

      if (healthData.hasFullDiskAccess || healthData.hasWhatsAppAccess) {
        const chatsRes = await fetch('/api/chats');
        if (chatsRes.ok) {
          const raw = await chatsRes.json();
          const list: ChatListItem[] = Array.isArray(raw)
            ? raw
            : Array.isArray(raw?.chats)
              ? raw.chats
              : [];
          const sorted = [...list].sort(
            (a, b) => b.messageCount2026 - a.messageCount2026,
          );
          setChats(sorted);

          if (sorted.length > 0 && !hasAutoSelectedRealChat.current) {
            hasAutoSelectedRealChat.current = true;
            setSelectedChatId(sorted[0].chatId);
          }
        } else {
          setChats([]);
        }
      } else {
        setChats([]);
      }
    } catch {
      setServerOffline(true);
      setHealth(null);
      setChats([]);
    } finally {
      setLoading(false);
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace(false);
  }, [loadWorkspace]);

  // Keyboard shortcut: "/" focuses search input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInputFocused =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if (e.key === '/' && !isInputFocused && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const sourceCounts = useMemo(() => {
    let imessage = 0;
    let whatsapp = 0;
    for (const c of chats) {
      if (c.source === 'whatsapp') whatsapp++;
      else imessage++;
    }
    return { all: chats.length, imessage, whatsapp };
  }, [chats]);

  const filteredChats = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return chats.filter((chat) => {
      const chatSource = chat.source === 'whatsapp' ? 'whatsapp' : 'imessage';
      if (sourceFilter !== 'all' && chatSource !== sourceFilter) return false;
      if (!needle) return true;
      if (chat.displayName.toLowerCase().includes(needle)) return true;
      return chat.participants.some(
        (p) =>
          p.displayName.toLowerCase().includes(needle) ||
          p.handleId.toLowerCase().includes(needle),
      );
    });
  }, [chats, query, sourceFilter]);

  const handleSyncWhatsApp = useCallback(async () => {
    setSyncingWa(true);
    setWaSyncNotice(null);
    try {
      const res = await fetch('/api/whatsapp/sync', { method: 'POST' });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || `WhatsApp sync failed (${res.status})`);
      }
      setWaSyncNotice('WhatsApp synced');
      await loadWorkspace(true);
      setTimeout(() => setWaSyncNotice(null), 3000);
    } catch (err) {
      setWaSyncNotice(err instanceof Error ? err.message : 'Sync failed');
    } finally {
      setSyncingWa(false);
    }
  }, [loadWorkspace]);

  const handleCopyWacliSetup = async () => {
    const cmd = 'brew install steipete/tap/wacli && wacli auth && wacli sync --once';
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedWacliCmd(true);
      setTimeout(() => setCopiedWacliCmd(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const maxMessageVolume = useMemo(() => {
    if (chats.length === 0) return DEMO_CHAT_ITEM.messageCount2026;
    return Math.max(1, ...chats.map((c) => c.messageCount2026));
  }, [chats]);

  const selectedChat: ChatListItem = useMemo(() => {
    if (selectedChatId === DEMO_CHAT_ITEM.chatId) return DEMO_CHAT_ITEM;
    return (
      chats.find((c) => c.chatId === selectedChatId) ??
      chats[0] ??
      DEMO_CHAT_ITEM
    );
  }, [chats, selectedChatId]);

  const isSelectedDemo = selectedChat.chatId === DEMO_CHAT_ITEM.chatId;

  const handleSaveApiKey = useCallback(async (apiKey: string) => {
    const res = await fetch('/api/settings/api-key', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(body.error || `Server returned ${res.status}`);
    }
    setHealth(body as HealthStatus);
    setServerOffline(false);
    setApiKeyOpen(false);
  }, []);

  const handleSaveNicknames = useCallback(
    async (chatId: string, nicknames: Record<string, string>) => {
      const res = await fetch(
        `/api/chats/${encodeURIComponent(chatId)}/nicknames`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nicknames }),
        },
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Server returned ${res.status}`);
      }
      await loadWorkspace(true);
    },
    [loadWorkspace],
  );

  const handleListKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'ArrowDown' && index < filteredChats.length - 1) {
      e.preventDefault();
      setSelectedChatId(filteredChats[index + 1].chatId);
    } else if (e.key === 'ArrowUp' && index > 0) {
      e.preventDefault();
      setSelectedChatId(filteredChats[index - 1].chatId);
    }
  };

  return (
    <div className="picker-studio min-h-screen w-full overflow-x-hidden flex flex-col">
      <DiagnosticsBar
        health={health}
        serverOffline={serverOffline}
        checking={checking}
        apiKeyOpen={apiKeyOpen}
        onToggleApiKeyPanel={() => setApiKeyOpen((prev) => !prev)}
        onRecheck={() => void loadWorkspace(true)}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 lg:py-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.22fr)_minmax(370px,0.78fr)] lg:items-start">
          {/* Left Column: Demo Fixture + Access Diagnostics + 2026 Group Chat Index */}
          <div className="flex flex-col gap-4 min-w-0">
            {/* Prominent Instant Demo Chat Strip */}
            <section
              aria-label="Instant Demo Chat"
              className={`rounded-xl border px-4 py-3.5 transition-colors ${
                isSelectedDemo
                  ? 'border-[#A5BCF0] bg-[#EAF0FC]'
                  : 'border-[#D5CEC0] bg-[#FCFBF7]'
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="picker-font-display text-[15px] font-semibold text-[#15181C]">
                      {DEMO_CHAT_ITEM.displayName}
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#1847C4] px-2 py-0.5 text-[11px] font-medium text-white">
                      <FlaskConical className="h-3 w-3" strokeWidth={2} />
                      Demo Fixture
                    </span>
                    <span className="picker-font-mono picker-tabular text-xs text-[#48505A]">
                      {formatMessageCount(DEMO_CHAT_ITEM.messageCount2026)} msgs ·{' '}
                      {DEMO_CHAT_ITEM.participants.length} cast
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#48505A]">
                    Full synthetic 2026 group chat with Wildest Stories, Switch-Ups, and candid
                    photo receipts. Launch iMessage Native immediately with zero permissions
                    required.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {PROTOTYPE_SPECS.map((proto) => (
                    <Link
                      key={proto.id}
                      to={buildPrototypeHref(proto.route, 'demo', pipeline)}
                      className={
                        proto.recommended
                          ? 'inline-flex h-8 items-center gap-1 rounded-lg bg-[#1847C4] px-3 text-xs font-medium text-white hover:bg-[#12389E] transition-colors'
                          : 'inline-flex h-8 items-center gap-1 rounded-lg border border-[#C6BEB0] bg-[#FCFBF7] px-2.5 text-xs font-medium text-[#15181C] hover:border-[#1847C4] hover:text-[#1847C4] transition-colors'
                      }
                    >
                      <span>{proto.recommended ? 'iMessage Demo' : proto.name.split(' ')[0]}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </Link>
                  ))}
                  {!isSelectedDemo && (
                    <button
                      type="button"
                      onClick={() => setSelectedChatId(DEMO_CHAT_ITEM.chatId)}
                      className="inline-flex h-8 items-center rounded-lg px-2.5 text-xs font-medium text-[#1847C4] hover:bg-[#E0E9FB] cursor-pointer transition-colors"
                    >
                      Inspect
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* Conditional Recovery Panel (Missing FDA / Server Offline / Gemini API Key Setup) */}
            <AccessRecoveryPanel
              health={health}
              serverOffline={serverOffline}
              checking={checking}
              apiKeyOpen={apiKeyOpen}
              onCloseApiKeyPanel={() => setApiKeyOpen(false)}
              onSaveApiKey={handleSaveApiKey}
              onRecheck={() => void loadWorkspace(true)}
            />

            {/* 2026 Group Chat Index */}
            <section
              aria-label="2026 group chats"
              className="rounded-xl border border-[#DCD5C7] bg-[#FCFBF7] overflow-hidden"
            >
              {/* Index Header + Source Filter + Search Toolbar */}
              <div className="flex flex-col gap-3 border-b border-[#DCD5C7] bg-[#F8F5EE] px-4 py-3.5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                    <h2 className="picker-font-display text-base font-semibold text-[#15181C]">
                      2026 Group Chats
                    </h2>
                    <span className="picker-font-mono picker-tabular text-xs text-[#58606B]">
                      {loading
                        ? 'Scanning local stores...'
                        : `${filteredChats.length}${
                            query.trim() || sourceFilter !== 'all' ? ` of ${chats.length}` : ''
                          } ${filteredChats.length === 1 ? 'chat' : 'chats'}`}
                    </span>
                  </div>

                  <div className="relative w-full sm:w-72">
                    <Search
                      className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#58606B]"
                      strokeWidth={1.75}
                    />
                    <input
                      ref={searchInputRef}
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setQuery('');
                          searchInputRef.current?.blur();
                        }
                      }}
                      placeholder="Filter by chat or participant..."
                      aria-label="Filter 2026 group chats by chat name or participant"
                      className="h-8 w-full rounded-lg border border-[#CFC8B9] bg-[#FCFBF7] pl-8 pr-8 text-xs text-[#15181C] placeholder:text-[#6B727C] focus:border-[#1847C4]"
                    />
                    {query ? (
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        aria-label="Clear search"
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-[#58606B] hover:text-[#15181C] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    ) : (
                      <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-[#DCD5C7] bg-[#F3EFE6] px-1 text-[10px] picker-font-mono text-[#58606B]">
                        /
                      </kbd>
                    )}
                  </div>
                </div>

                {/* Source Filter Pills + Optional WhatsApp Sync */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    role="tablist"
                    aria-label="Filter group chats by messaging platform"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DCD5C7] bg-[#EFEAE0] p-0.5"
                  >
                    {(
                      [
                        { id: 'all', label: 'All', count: sourceCounts.all },
                        { id: 'imessage', label: 'iMessage', count: sourceCounts.imessage },
                        { id: 'whatsapp', label: 'WhatsApp', count: sourceCounts.whatsapp },
                      ] as const
                    ).map((tab) => {
                      const active = sourceFilter === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setSourceFilter(tab.id)}
                          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#FCFBF7] text-[#15181C] shadow-xs'
                              : 'text-[#48505A] hover:text-[#15181C]'
                          }`}
                        >
                          {tab.id === 'whatsapp' && (
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                health?.hasWhatsAppAccess ? 'bg-[#16A34A]' : 'bg-[#9AA3AE]'
                              }`}
                              aria-hidden="true"
                            />
                          )}
                          {tab.id === 'imessage' && (
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                health?.hasFullDiskAccess ? 'bg-[#1847C4]' : 'bg-[#9AA3AE]'
                              }`}
                              aria-hidden="true"
                            />
                          )}
                          <span>{tab.label}</span>
                          <span className="picker-font-mono picker-tabular text-[10.5px] text-[#58606B]">
                            {tab.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {health?.hasWhatsAppAccess && health.wacliCliInstalled && (
                    <div className="flex items-center gap-2">
                      {waSyncNotice && (
                        <span className="text-[11px] font-medium text-[#13683F]">
                          {waSyncNotice}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleSyncWhatsApp()}
                        disabled={syncingWa}
                        className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#B2DEC7] bg-[#E8F6EE] px-2.5 text-[11.5px] font-medium text-[#13683F] hover:bg-[#DCF0E5] disabled:opacity-60 cursor-pointer transition-colors"
                        title="Run wacli sync --once to pull latest WhatsApp messages"
                      >
                        <RefreshCw
                          className={`h-3 w-3 ${syncingWa ? 'animate-spin' : ''}`}
                          strokeWidth={2}
                        />
                        <span>{syncingWa ? 'Syncing WhatsApp...' : 'Sync WhatsApp'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Column Header */}
              <div className="hidden sm:grid sm:grid-cols-[minmax(0,1fr)_172px] items-center gap-4 border-b border-[#EAE4D8] bg-[#FCFBF7] px-4 py-2 text-[11px] font-medium text-[#58606B]">
                <span>Conversation &amp; Cast</span>
                <span className="flex items-center justify-end gap-1.5">
                  <SlidersHorizontal className="h-3 w-3" strokeWidth={1.75} />
                  2026 Volume · Last Active
                </span>
              </div>

              {/* Chat Rows */}
              {loading ? (
                <ul className="divide-y divide-[#EAE4D8]" aria-label="Loading chats">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between gap-4 px-4 py-3.5"
                    >
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-48 rounded bg-[#EAE4D8] animate-pulse" />
                        <div className="flex gap-1.5">
                          <div className="h-5 w-16 rounded-full bg-[#F1ECE2] animate-pulse" />
                          <div className="h-5 w-20 rounded-full bg-[#F1ECE2] animate-pulse" />
                          <div className="h-5 w-14 rounded-full bg-[#F1ECE2] animate-pulse" />
                        </div>
                      </div>
                      <div className="w-32 space-y-2">
                        <div className="ml-auto h-4 w-20 rounded bg-[#EAE4D8] animate-pulse" />
                        <div className="h-1.5 w-full rounded-full bg-[#F1ECE2] animate-pulse" />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : filteredChats.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#EFEAE0] text-[#58606B]">
                    <MessageSquare className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  {query.trim() ? (
                    <>
                      <p className="mt-3 picker-font-display text-sm font-semibold text-[#15181C]">
                        No 2026 group chats match &ldquo;{query.trim()}&rdquo;
                      </p>
                      <p className="mt-1 text-xs text-[#58606B]">
                        Try another chat title, friend&rsquo;s first name, or phone digits.
                      </p>
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        className="mt-3 inline-flex h-8 items-center rounded-lg border border-[#C8BFB0] bg-[#FCFBF7] px-3 text-xs font-medium text-[#15181C] hover:border-[#1847C4] cursor-pointer"
                      >
                        Clear filter
                      </button>
                    </>
                  ) : sourceFilter === 'whatsapp' && !health?.hasWhatsAppAccess ? (
                    <>
                      <p className="mt-3 picker-font-display text-sm font-semibold text-[#15181C]">
                        Connect WhatsApp via <code className="picker-font-mono">wacli</code>
                      </p>
                      <p className="mt-1 mx-auto max-w-md text-xs leading-relaxed text-[#58606B]">
                        Reads your local <code className="picker-font-mono">~/.wacli/wacli.db</code>{' '}
                        store read-only (no macOS Full Disk Access needed). Run once in your
                        terminal, then click Re-check:
                      </p>
                      <div className="mt-3 mx-auto flex max-w-lg items-center justify-between gap-2 rounded-lg border border-[#DCD5C7] bg-[#F3EFE6] px-3 py-2 text-left">
                        <span className="flex items-center gap-2 min-w-0">
                          <Terminal className="h-3.5 w-3.5 shrink-0 text-[#58606B]" strokeWidth={1.75} />
                          <code className="picker-font-mono text-[11px] text-[#15181C] truncate">
                            brew install steipete/tap/wacli &amp;&amp; wacli auth &amp;&amp; wacli sync --once
                          </code>
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleCopyWacliSetup()}
                          className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-[#3A424D] hover:bg-[#E5DFD2] cursor-pointer"
                        >
                          {copiedWacliCmd ? (
                            <>
                              <Check className="h-3 w-3 text-[#13683F]" strokeWidth={2} />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" strokeWidth={1.75} />
                              Copy
                            </>
                          )}
                        </button>
                      </div>
                    </>
                  ) : serverOffline ||
                    (health && !health.hasFullDiskAccess && !health.hasWhatsAppAccess) ? (
                    <>
                      <p className="mt-3 picker-font-display text-sm font-semibold text-[#15181C]">
                        Waiting for local Messages access
                      </p>
                      <p className="mt-1 mx-auto max-w-md text-xs leading-relaxed text-[#58606B]">
                        Once Full Disk Access is enabled and the local server is running, your
                        2026 iMessage group chats appear here sorted by message volume. Use{' '}
                        <strong className="font-semibold text-[#15181C]">
                          {DEMO_CHAT_ITEM.displayName}
                        </strong>{' '}
                        in the inspector to explore iMessage Native and the alternate themes now.
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="mt-3 picker-font-display text-sm font-semibold text-[#15181C]">
                        No 2026 group chats found in chat.db
                      </p>
                      <p className="mt-1 mx-auto max-w-md text-xs leading-relaxed text-[#58606B]">
                        Apple Messages connected cleanly, but no group conversations with 3+
                        participants had messages recorded in calendar year 2026.
                      </p>
                    </>
                  )}
                </div>
              ) : (
                <ul
                  role="listbox"
                  aria-label="2026 group chats sorted by message volume"
                  className="picker-scroll divide-y divide-[#EAE4D8] max-h-[640px] overflow-y-auto"
                >
                  {filteredChats.map((chat, idx) => {
                    const isSelected = chat.chatId === selectedChat.chatId;
                    const unresolved = chat.participants.filter(
                      (p) => !p.isResolved,
                    ).length;
                    const volumeRatio = Math.max(
                      4,
                      Math.round((chat.messageCount2026 / maxMessageVolume) * 100),
                    );
                    const visibleParticipants = chat.participants.slice(0, 5);
                    const overflowCount =
                      chat.participants.length - visibleParticipants.length;

                    return (
                      <li key={chat.chatId} role="option" aria-selected={isSelected}>
                        <button
                          type="button"
                          onClick={() => setSelectedChatId(chat.chatId)}
                          onKeyDown={(e) => handleListKeyDown(e, idx)}
                          className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer grid grid-cols-1 gap-2.5 sm:grid-cols-[minmax(0,1fr)_172px] sm:items-center sm:gap-4 ${
                            isSelected
                              ? 'bg-[#E6EEFC]'
                              : 'bg-[#FCFBF7] hover:bg-[#F5F1E8]'
                          }`}
                        >
                          {/* Left: Title + Badges + Participant Pills */}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`h-2 w-2 shrink-0 rounded-full ${
                                  isSelected ? 'bg-[#1847C4]' : 'bg-transparent'
                                }`}
                                aria-hidden="true"
                              />
                              <span
                                className={`picker-font-display text-[14.5px] font-semibold truncate ${
                                  isSelected ? 'text-[#0E2E87]' : 'text-[#15181C]'
                                }`}
                              >
                                {chat.displayName}
                              </span>

                              {chat.source === 'whatsapp' ? (
                                <span className="inline-flex items-center rounded-full bg-[#E4F3EB] border border-[#B2DEC7] px-2 py-0.5 text-[10.5px] font-semibold text-[#13683F]">
                                  WhatsApp
                                </span>
                              ) : (
                                sourceCounts.whatsapp > 0 && (
                                  <span className="inline-flex items-center rounded-full bg-[#E8EFFD] border border-[#C1D3F6] px-2 py-0.5 text-[10.5px] font-semibold text-[#1740A6]">
                                    iMessage
                                  </span>
                                )
                              )}

                              {chat.hasCachedWrapped && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#E4F3EB] border border-[#B2DEC7] px-2 py-0.5 text-[10.5px] font-semibold text-[#13683F]">
                                  <CheckCircle2 className="h-2.5 w-2.5" strokeWidth={2.2} />
                                  Cached
                                </span>
                              )}

                              {unresolved > 0 && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#FCF1DF] border border-[#E5C38B] px-2 py-0.5 text-[10.5px] font-semibold text-[#945103] picker-tabular">
                                  <AlertTriangle className="h-2.5 w-2.5" strokeWidth={2.2} />
                                  {unresolved} unnamed
                                </span>
                              )}
                            </div>

                            <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-4">
                              {visibleParticipants.map((p) => (
                                <span
                                  key={p.handleId}
                                  className={`inline-flex max-w-[140px] items-center rounded-md px-2 py-0.5 text-[11.5px] truncate ${
                                    p.isResolved
                                      ? isSelected
                                        ? 'bg-[#FCFBF7] text-[#283548] border border-[#C6D5F5]'
                                        : 'bg-[#EFEAE0] text-[#3A424D]'
                                      : 'bg-[#FCF1DF] text-[#8A4B03] border border-[#E7C996] picker-font-mono text-[10.5px]'
                                  }`}
                                >
                                  {p.displayName}
                                </span>
                              ))}
                              {overflowCount > 0 && (
                                <span className="picker-font-mono picker-tabular text-[11px] font-medium text-[#58606B] px-1">
                                  +{overflowCount}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Right: 2026 Message Volume + Signature Telemetry Meter + Last Active */}
                          <div className="flex flex-row items-center justify-between gap-3 pl-4 sm:pl-0 sm:flex-col sm:items-end sm:gap-1.5">
                            <div className="flex items-baseline gap-1.5 picker-tabular">
                              <span className="picker-font-mono text-[14px] font-semibold text-[#15181C]">
                                {formatMessageCount(chat.messageCount2026)}
                              </span>
                              <span className="text-[11px] text-[#58606B]">msgs</span>
                            </div>

                            <div className="flex items-center gap-2.5 w-36 sm:w-full">
                              <div
                                aria-hidden="true"
                                className={`h-1.5 flex-1 overflow-hidden rounded-full ${
                                  isSelected ? 'bg-[#C9DAF8]' : 'bg-[#E7E1D4]'
                                }`}
                              >
                                <div
                                  style={{ width: `${volumeRatio}%` }}
                                  className={`picker-meter-fill h-full rounded-full ${
                                    isSelected ? 'bg-[#1847C4]' : 'bg-[#3C4B60]'
                                  }`}
                                />
                              </div>
                              <span className="picker-tabular shrink-0 text-[11px] text-[#58606B]">
                                {formatLastActive(chat.lastMessageAt)}
                              </span>
                            </div>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          {/* Right Column: Sticky Cast & Launch Inspector */}
          <div className="lg:sticky lg:top-[76px]">
            <CastInspector
              chat={selectedChat}
              isDemo={isSelectedDemo}
              pipeline={pipeline}
              onPipelineChange={setPipeline}
              hasGeminiKey={Boolean(health?.hasGeminiKey)}
              onSaveNicknames={handleSaveNicknames}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
