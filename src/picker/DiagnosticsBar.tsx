import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Database,
  KeyRound,
  MessageSquareText,
  RefreshCw,
  ServerOff,
  ShieldAlert,
  Terminal,
  Users,
} from 'lucide-react';
import type { HealthStatus } from '../shared/types';

interface DiagnosticsBarProps {
  health: HealthStatus | null;
  serverOffline: boolean;
  checking: boolean;
  onRecheck: () => void;
}

export function DiagnosticsBar({
  health,
  serverOffline,
  checking,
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

  const geminiState = serverOffline
    ? 'offline'
    : health === null
      ? 'loading'
      : health.hasGeminiKey
        ? 'ok'
        : 'warn';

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
              Group Chat Wrapped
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
              label="chat.db"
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

          <div className="hidden sm:block">
            <StatusPill
              icon={KeyRound}
              label="Gemini"
              value={
                geminiState === 'offline'
                  ? 'Offline'
                  : geminiState === 'loading'
                    ? 'Checking'
                    : geminiState === 'ok'
                      ? 'Key Ready'
                      : 'Key Missing'
              }
              tone={geminiState === 'offline' ? 'err' : geminiState}
              title={
                health?.hasGeminiKey
                  ? `Gemini API key detected via ${health.geminiKeySource}`
                  : 'Set GEMINI_API_KEY or configure gemini-api in macOS Keychain'
              }
            />
          </div>

          {/* Compact mobile status summary so title never truncates on narrow screens */}
          <div
            className="inline-flex sm:hidden h-8 items-center gap-1.5 rounded-md border border-[#29333F] bg-[#1A2129] px-2 text-xs"
            title="System diagnostics"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                fdaState === 'ok'
                  ? 'bg-[#3DD68C]'
                  : fdaState === 'warn'
                    ? 'bg-[#F5B041]'
                    : 'bg-[#F97066]'
              }`}
              aria-hidden="true"
            />
            <span className="text-[#D5DEE8] font-medium">
              {fdaState === 'ok'
                ? 'Ready'
                : fdaState === 'warn'
                  ? 'FDA'
                  : 'Offline'}
            </span>
          </div>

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
  onRecheck: () => void;
}

export function AccessRecoveryPanel({
  health,
  serverOffline,
  checking,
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

  if (serverOffline) {
    return (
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
    );
  }

  if (health && !health.hasFullDiskAccess) {
    return (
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
    );
  }

  if (health && health.hasFullDiskAccess && !health.hasGeminiKey) {
    return (
      <section
        aria-label="Gemini API key notice"
        className="rounded-xl border border-[#E5C38B] bg-[#FCF1DF] px-4 py-3 text-[#15181C]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <KeyRound
              className="mt-0.5 h-4 w-4 shrink-0 text-[#945103]"
              strokeWidth={1.75}
            />
            <p className="text-[13px] leading-snug text-[#5E3C12]">
              <strong className="font-semibold text-[#472B08]">Gemini API key not found.</strong>{' '}
              Export{' '}
              <code className="picker-font-mono rounded bg-[#F3DFBE] px-1 py-0.5 text-xs text-[#4C2B05]">
                GEMINI_API_KEY
              </code>{' '}
              or sign into <code className="picker-font-mono text-xs">gemini-api</code> to generate
              uncached real-chat decks. Cached chats and the Demo Fixture launch immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={onRecheck}
            disabled={checking}
            className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-[#D4AD70] bg-[#FCFBF7] px-2.5 text-xs font-medium text-[#663700] hover:bg-[#FFF9EE] cursor-pointer transition-colors"
          >
            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            Re-check
          </button>
        </div>
      </section>
    );
  }

  return null;
}
