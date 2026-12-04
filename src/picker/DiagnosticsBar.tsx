import { useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  MessageSquareText,
  RefreshCw,
  ServerOff,
  ShieldAlert,
  Terminal,
  Users,
  X,
} from 'lucide-react';
import type { HealthStatus } from '../shared/types';

export function formatGeminiKeySource(source?: string): string {
  if (!source || source === 'none') return 'Key Missing';
  if (source === 'keychain:gemini-api') return 'Keychain (gemini-api)';
  if (source === 'keychain:GEMINI_API_KEY') return 'Keychain';
  if (source === '.env.local') return '.env.local';
  if (source === '.env') return '.env';
  if (source === 'env:GEMINI_API_KEY' || source === 'env:GOOGLE_API_KEY') return 'Env';
  if (source === 'config.yaml') return 'gemini-api CLI';
  return source;
}

interface DiagnosticsBarProps {
  health: HealthStatus | null;
  serverOffline: boolean;
  checking: boolean;
  apiKeyOpen: boolean;
  onToggleApiKeyPanel: () => void;
  onRecheck: () => void;
}

export function DiagnosticsBar({
  health,
  serverOffline,
  checking,
  apiKeyOpen,
  onToggleApiKeyPanel,
  onRecheck,
}: DiagnosticsBarProps) {
  const fdaState = serverOffline
    ? 'offline'
    : health === null
      ? 'loading'
      : health.hasFullDiskAccess
        ? 'ok'
        : 'warn';

  const contactsState = serverOffline
    ? 'offline'
    : health === null
      ? 'loading'
      : health.hasContactsAccess
        ? 'ok'
        : 'warn';

  const whatsappState = serverOffline
    ? 'offline'
    : health === null
      ? 'loading'
      : health.hasWhatsAppAccess
        ? 'ok'
        : 'neutral';

  const geminiState = serverOffline
    ? 'offline'
    : health === null
      ? 'loading'
      : health.hasGeminiKey
        ? 'ok'
        : 'warn';

  const geminiBadgeLabel =
    geminiState === 'offline'
      ? 'Offline'
      : geminiState === 'loading'
        ? 'Checking'
        : geminiState === 'ok'
          ? `Gemini · ${formatGeminiKeySource(health?.geminiKeySource)}`
          : 'Antigravity / Key';

  return (
    <header className="picker-header sticky top-0 z-30 h-14 w-full bg-[#14191F] text-[#F5F2EA] border-b border-[#252E38]">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1847C4] text-white"
            aria-hidden="true"
          >
            <MessageSquareText className="h-4 w-4" strokeWidth={2} />
          </div>
          <div className="flex items-baseline gap-2.5 min-w-0">
            <h1 className="picker-font-display text-[17px] font-semibold tracking-[-0.02em] text-[#F5F2EA] truncate">
              Group Chat Unwrapped
            </h1>
            <span className="picker-font-mono picker-tabular hidden sm:inline-flex items-center rounded bg-[#232C36] px-1.5 py-0.5 text-[11px] font-medium text-[#D5DEE8] border border-[#34404E]">
              2026
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <div className="hidden sm:block">
            <StatusPill
              icon={fdaState === 'offline' ? ServerOff : Database}
              label="iMessage"
              value={
                fdaState === 'offline'
                  ? 'Offline'
                  : fdaState === 'loading'
                    ? 'Checking'
                    : fdaState === 'ok'
                      ? 'FDA Ready'
                      : 'FDA Missing'
              }
              tone={fdaState === 'offline' ? 'err' : fdaState}
              title={
                health?.chatDbPath
                  ? `Messages database: ${health.chatDbPath}`
                  : 'Local macOS Messages database status'
              }
            />
          </div>

          <div className="hidden md:block">
            <StatusPill
              icon={MessageSquareText}
              label="WhatsApp"
              value={
                whatsappState === 'offline'
                  ? 'Offline'
                  : whatsappState === 'loading'
                    ? 'Checking'
                    : whatsappState === 'ok'
                      ? `${health?.whatsAppGroupCount2026 ?? 0} Groups`
                      : health?.wacliCliInstalled
                        ? 'Run Sync'
                        : 'Optional'
              }
              tone={
                whatsappState === 'offline'
                  ? 'err'
                  : whatsappState === 'ok'
                    ? 'ok'
                    : 'loading'
              }
              title={
                health?.hasWhatsAppAccess
                  ? `WhatsApp wacli store: ${health.wacliDbPath}`
                  : health?.whatsAppError || 'Optional WhatsApp support via wacli (~/.wacli/wacli.db)'
              }
            />
          </div>

          <div className="hidden lg:block">
            <StatusPill
              icon={Users}
              label="Contacts"
              value={
                contactsState === 'offline'
                  ? 'Offline'
                  : contactsState === 'loading'
                    ? 'Checking'
                    : contactsState === 'ok'
                      ? 'Resolved'
                      : 'Limited'
              }
              tone={contactsState === 'offline' ? 'err' : contactsState}
              title="macOS AddressBook handle resolution"
            />
          </div>

          <button
            type="button"
            onClick={onToggleApiKeyPanel}
            disabled={serverOffline}
            aria-expanded={apiKeyOpen}
            title={
              health?.hasGeminiKey
                ? `Gemini API key active via ${formatGeminiKeySource(health.geminiKeySource)} — click to manage`
                : 'Configure Gemini API key (.env.local or gemini-api CLI)'
            }
            className={`hidden sm:inline-flex h-8 items-center gap-2 rounded-md border px-2.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-default ${
              apiKeyOpen
                ? 'border-[#5B86F2] bg-[#1E2B42] text-[#E8F0FF]'
                : geminiState === 'ok'
                  ? 'border-[#254537] bg-[#162721] text-[#B5F1D0] hover:border-[#346951] hover:bg-[#1B3129]'
                  : geminiState === 'warn'
                    ? 'border-[#594420] bg-[#282012] text-[#FDE0A6] hover:border-[#7B5D2B] hover:bg-[#332917]'
                    : 'border-[#29333F] bg-[#1A2129] text-[#C5CFD9]'
            }`}
          >
            <KeyRound
              className={`h-3.5 w-3.5 shrink-0 ${
                geminiState === 'ok'
                  ? 'text-[#3DD68C]'
                  : geminiState === 'warn'
                    ? 'text-[#F5B041]'
                    : 'text-[#9AA8B7]'
              }`}
              strokeWidth={1.75}
            />
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  geminiState === 'ok'
                    ? 'bg-[#3DD68C]'
                    : geminiState === 'warn'
                      ? 'bg-[#F5B041]'
                      : geminiState === 'offline'
                        ? 'bg-[#F97066]'
                        : 'bg-[#8E9BA8]'
                }`}
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">{geminiBadgeLabel}</span>
            </span>
          </button>

          {/* Compact mobile status summary so title never truncates on narrow screens */}
          <button
            type="button"
            onClick={onToggleApiKeyPanel}
            className="inline-flex sm:hidden h-8 items-center gap-1.5 rounded-md border border-[#29333F] bg-[#1A2129] px-2 text-xs cursor-pointer"
            title="API key and system diagnostics"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                fdaState === 'ok' && geminiState === 'ok'
                  ? 'bg-[#3DD68C]'
                  : fdaState === 'offline'
                    ? 'bg-[#F97066]'
                    : 'bg-[#F5B041]'
              }`}
              aria-hidden="true"
            />
            <span className="text-[#D5DEE8] font-medium">
              {fdaState === 'offline'
                ? 'Offline'
                : !health?.hasGeminiKey
                  ? 'API Key'
                  : fdaState === 'ok'
                    ? 'Ready'
                    : 'FDA'}
            </span>
          </button>

          <button
            type="button"
            onClick={onRecheck}
            disabled={checking}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#323E4B] bg-[#1E2630] px-2.5 text-xs font-medium text-[#E5E9EF] hover:bg-[#27313D] hover:border-[#465566] disabled:opacity-60 cursor-pointer transition-colors"
            title="Re-check Full Disk Access, Contacts, and Gemini key"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`}
              strokeWidth={1.75}
            />
            <span className="hidden sm:inline">Re-check</span>
          </button>
        </div>
      </div>
    </header>
  );
}

interface StatusPillProps {
  icon: typeof Database;
  label: string;
  value: string;
  tone: 'ok' | 'warn' | 'err' | 'loading';
  title?: string;
}

function StatusPill({ icon: Icon, label, value, tone, title }: StatusPillProps) {
  const dotColor =
    tone === 'ok'
      ? 'bg-[#3DD68C]'
      : tone === 'warn'
        ? 'bg-[#F5B041]'
        : tone === 'err'
          ? 'bg-[#F97066]'
          : 'bg-[#8E9BA8]';

  const valueColor =
    tone === 'ok'
      ? 'text-[#B5F1D0]'
      : tone === 'warn'
        ? 'text-[#FDE0A6]'
        : tone === 'err'
          ? 'text-[#FECAC5]'
          : 'text-[#C5CFD9]';

  return (
    <div
      title={title}
      className="inline-flex h-8 items-center gap-2 rounded-md border border-[#29333F] bg-[#1A2129] px-2.5 text-xs"
    >
      <Icon className="h-3.5 w-3.5 text-[#9AA8B7]" strokeWidth={1.75} />
      <span className="hidden lg:inline text-[#A6B3C2]">{label}</span>
      <span className="inline-flex items-center gap-1.5 font-medium">
        <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} aria-hidden="true" />
        <span className={valueColor}>{value}</span>
      </span>
    </div>
  );
}

interface AccessRecoveryPanelProps {
  health: HealthStatus | null;
  serverOffline: boolean;
  checking: boolean;
  apiKeyOpen: boolean;
  onCloseApiKeyPanel: () => void;
  onSaveApiKey: (apiKey: string) => Promise<void>;
  onRecheck: () => void;
}

export function AccessRecoveryPanel({
  health,
  serverOffline,
  checking,
  apiKeyOpen,
  onCloseApiKeyPanel,
  onSaveApiKey,
  onRecheck,
}: AccessRecoveryPanelProps) {
  const [copiedPath, setCopiedPath] = useState(false);

  const dbPath = health?.chatDbPath || '~/Library/Messages/chat.db';

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText(dbPath);
      setCopiedPath(true);
      setTimeout(() => setCopiedPath(false), 1800);
    } catch {
      // Clipboard unavailable in non-secure context; ignore gracefully.
    }
  };

  const showKeyPanel =
    !serverOffline && health !== null && (!health.hasGeminiKey || apiKeyOpen);

  return (
    <>
      {serverOffline && (
        <section
          aria-label="Local server offline"
          className="rounded-xl border border-[#EFB6B0] bg-[#FCECE9] px-4 py-3.5 text-[#15181C]"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <ServerOff
                className="mt-0.5 h-4 w-4 shrink-0 text-[#B32318]"
                strokeWidth={1.75}
              />
              <div className="min-w-0">
                <h2 className="picker-font-display text-sm font-semibold text-[#7A1811]">
                  Local iMessage backend is not running
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-[#5C2622]">
                  Start the local server with{' '}
                  <code className="picker-font-mono rounded bg-[#F7DCD8] px-1.5 py-0.5 text-xs text-[#6B150E]">
                    npm run dev
                  </code>{' '}
                  to read your 2026 group chats from macOS Messages. The{' '}
                  <strong className="font-semibold text-[#5B1712]">Demo Fixture</strong> above
                  runs entirely in the browser with no backend required.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onRecheck}
              disabled={checking}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#D48C84] bg-[#FCFBF7] px-3 text-xs font-medium text-[#7A1811] hover:bg-[#FFF5F4] disabled:opacity-60 cursor-pointer transition-colors"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`}
                strokeWidth={1.75}
              />
              Retry Connection
            </button>
          </div>
        </section>
      )}

      {!serverOffline && health && !health.hasFullDiskAccess && (
        <section
          aria-label="macOS Full Disk Access setup"
          className="rounded-xl border border-[#E5C38B] bg-[#FCF1DF] px-4 py-4 text-[#15181C]"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <ShieldAlert
                className="mt-0.5 h-4 w-4 shrink-0 text-[#945103]"
                strokeWidth={1.75}
              />
              <div className="min-w-0">
                <h2 className="picker-font-display text-[15px] font-semibold text-[#663700]">
                  Grant Full Disk Access to read 2026 iMessage chats
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-[#5E3C12]">
                  macOS blocks read-only access to{' '}
                  <span className="picker-font-mono text-xs text-[#4C2B05]">{dbPath}</span>{' '}
                  until your terminal app is authorized. Demo Mode above works immediately without
                  changing permissions.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onRecheck}
              disabled={checking}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#15181C] px-3 text-xs font-medium text-[#FCFBF7] hover:bg-[#2A3038] disabled:opacity-60 cursor-pointer transition-colors"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`}
                strokeWidth={1.75}
              />
              Re-check Access
            </button>
          </div>

          <ol className="mt-3.5 grid gap-2 border-t border-[#E8CE9F] pt-3.5 text-[13px] text-[#4A2E0B] sm:grid-cols-3">
            <li className="flex items-start gap-2">
              <span className="picker-font-mono picker-tabular mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EFE0C4] text-[11px] font-semibold text-[#663700]">
                1
              </span>
              <span>
                Open <strong className="font-semibold text-[#3D2407]">System Settings</strong> →{' '}
                <strong className="font-semibold text-[#3D2407]">Privacy &amp; Security</strong> →{' '}
                <strong className="font-semibold text-[#3D2407]">Full Disk Access</strong>.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="picker-font-mono picker-tabular mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EFE0C4] text-[11px] font-semibold text-[#663700]">
                2
              </span>
              <span>
                Toggle on <strong className="font-semibold text-[#3D2407]">Terminal</strong> (or
                iTerm, Warp, Ghostty, VS Code) running this server.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="picker-font-mono picker-tabular mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EFE0C4] text-[11px] font-semibold text-[#663700]">
                3
              </span>
              <span>
                Restart your terminal if macOS prompts, run{' '}
                <code className="picker-font-mono text-xs text-[#4C2B05]">npm run dev</code>, and
                click <strong className="font-semibold text-[#3D2407]">Re-check Access</strong>.
              </span>
            </li>
          </ol>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E8CE9F] pt-2.5 text-xs text-[#6B4311]">
            <span className="inline-flex items-center gap-1.5 picker-font-mono truncate">
              <Terminal className="h-3.5 w-3.5 shrink-0 text-[#945103]" strokeWidth={1.75} />
              <span className="truncate">{dbPath}</span>
            </span>
            <button
              type="button"
              onClick={handleCopyPath}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-[#663700] hover:bg-[#F3DFBE] cursor-pointer transition-colors"
            >
              {copiedPath ? (
                <>
                  <Check className="h-3 w-3 text-[#13683F]" strokeWidth={2} />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" strokeWidth={1.75} />
                  Copy path
                </>
              )}
            </button>
          </div>
        </section>
      )}

      {showKeyPanel && health && (
        <GeminiApiKeyPanel
          health={health}
          checking={checking}
          canClose={health.hasGeminiKey}
          onClose={onCloseApiKeyPanel}
          onSaveApiKey={onSaveApiKey}
          onRecheck={onRecheck}
        />
      )}
    </>
  );
}

interface GeminiApiKeyPanelProps {
  health: HealthStatus;
  checking: boolean;
  canClose: boolean;
  onClose: () => void;
  onSaveApiKey: (apiKey: string) => Promise<void>;
  onRecheck: () => void;
}

function GeminiApiKeyPanel({
  health,
  checking,
  canClose,
  onClose,
  onSaveApiKey,
  onRecheck,
}: GeminiApiKeyPanelProps) {
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [copiedCli, setCopiedCli] = useState(false);

  const cliCommand = 'gemini-api configure --api-key "YOUR_KEY"';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = apiKeyInput.trim();
    if (!trimmed) {
      setError('Paste a Gemini API key first.');
      return;
    }

    setSaving(true);
    setError(null);
    setSavedNotice(null);
    try {
      await onSaveApiKey(trimmed);
      setApiKeyInput('');
      setSavedNotice('Saved to gitignored .env.local — ready to generate live decks.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save Gemini API key.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCopyCli = async () => {
    try {
      await navigator.clipboard.writeText(cliCommand);
      setCopiedCli(true);
      setTimeout(() => setCopiedCli(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <section
      aria-label="Gemini API key setup"
      className={`rounded-xl border px-4 py-4 text-[#15181C] ${
        health.hasGeminiKey
          ? 'border-[#C9D6EE] bg-[#FCFBF7]'
          : 'border-[#E5C38B] bg-[#FCF7ED]'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <KeyRound
            className={`mt-0.5 h-4 w-4 shrink-0 ${
              health.hasGeminiKey ? 'text-[#13683F]' : 'text-[#945103]'
            }`}
            strokeWidth={1.75}
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="picker-font-display text-[15px] font-semibold text-[#15181C]">
                Gemini API Key Setup
              </h2>
              {health.hasGeminiKey ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#B2DEC7] bg-[#E4F3EB] px-2 py-0.5 text-[11px] font-semibold text-[#13683F]">
                  <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
                  Gemini · {formatGeminiKeySource(health.geminiKeySource)}
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-[#C1D3F6] bg-[#E6EEFC] px-2 py-0.5 text-[11px] font-semibold text-[#1740A6]">
                  Optional with Antigravity
                </span>
              )}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#48505A]">
              Using <strong>Antigravity</strong>? No API key needed — ask Antigravity to{' '}
              <code className="picker-font-mono rounded bg-[#EFEAE0] px-1 py-0.5 text-[11px] text-[#15181C]">
                unwrap my [Chat Name] group chat
              </code>{' '}
              using the bundled skill (<code className="picker-font-mono text-[11px]">.agents/skills/group-chat-unwrapped</code>).
              Or connect a Gemini API key below for one-click in-browser generation + Ask Chat.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onRecheck}
            disabled={checking}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#D5CEC0] bg-[#FCFBF7] px-2.5 text-xs font-medium text-[#3A424D] hover:bg-[#F3EFE6] disabled:opacity-60 cursor-pointer transition-colors"
          >
            <RefreshCw
              className={`h-3 w-3 ${checking ? 'animate-spin' : ''}`}
              strokeWidth={1.75}
            />
            Re-check
          </button>
          {canClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close API key setup"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#D5CEC0] bg-[#FCFBF7] text-[#48505A] hover:bg-[#F3EFE6] hover:text-[#15181C] cursor-pointer transition-colors"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>

      <div className="mt-3.5 grid gap-4 border-t border-[#E4DDD0] pt-3.5 md:grid-cols-2">
        {/* Path 1: Paste API key directly (saves to gitignored .env.local) */}
        <div className="min-w-0">
          <h3 className="text-xs font-semibold text-[#15181C]">
            Path 1 — Paste your Gemini API key
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#48505A]">
            Saves locally to gitignored{' '}
            <code className="picker-font-mono rounded bg-[#EFEAE0] px-1 py-0.5 text-[11px] text-[#15181C]">
              .env.local
            </code>
            . Have Google AI Pro or Ultra? Claim free monthly Gemini API credits ($10–$100/mo) in{' '}
            <a
              href="https://aistudio.google.com/learn/claim-google-ai-plan-credits-in-ai-studio"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 font-medium text-[#1847C4] underline hover:text-[#12389E]"
            >
              Google AI Studio
              <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
            </a>
            .
          </p>

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-2.5 flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKeyInput}
                onChange={(e) => {
                  setApiKeyInput(e.target.value);
                  setError(null);
                  setSavedNotice(null);
                }}
                placeholder="AIzaSy..."
                autoComplete="off"
                spellCheck={false}
                aria-label="Gemini API key"
                className="h-8 w-full rounded-lg border border-[#CFC8B9] bg-[#FFFFFF] pl-2.5 pr-8 picker-font-mono text-xs text-[#15181C] placeholder:text-[#787F89] focus:border-[#1847C4]"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#58606B] hover:text-[#15181C] cursor-pointer"
              >
                {showKey ? (
                  <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                ) : (
                  <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
              </button>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#1847C4] px-3 text-xs font-medium text-white hover:bg-[#12389E] disabled:opacity-60 cursor-pointer transition-colors"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />}
              Save Key
            </button>
          </form>

          {error && (
            <p className="mt-1.5 text-xs font-medium text-[#B32318]">{error}</p>
          )}
          {savedNotice && (
            <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-[#13683F]">
              <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <span>{savedNotice}</span>
            </p>
          )}
        </div>

        {/* Path 2: Already use gemini-api CLI */}
        <div className="min-w-0 md:border-l md:border-[#E4DDD0] md:pl-4">
          <h3 className="text-xs font-semibold text-[#15181C]">
            Path 2 — Already use the <code className="picker-font-mono">gemini-api</code> CLI?
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#48505A]">
            Run this once in your terminal and Group Chat Unwrapped auto-detects your key straight
            from macOS Keychain (or{' '}
            <code className="picker-font-mono text-[11px]">~/.config/gemini-api/config.yaml</code>)
            with zero extra setup.
          </p>

          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-[#DCD5C7] bg-[#F3EFE6] px-2.5 py-1.5">
            <code className="picker-font-mono text-[11px] text-[#15181C] truncate">
              {cliCommand}
            </code>
            <button
              type="button"
              onClick={() => void handleCopyCli()}
              className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-[#3A424D] hover:bg-[#E5DFD2] cursor-pointer transition-colors"
            >
              {copiedCli ? (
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
        </div>
      </div>
    </section>
  );
}
