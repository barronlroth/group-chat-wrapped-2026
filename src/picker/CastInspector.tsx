import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  FlaskConical,
  Loader2,
  Pencil,
  RotateCcw,
  Save,
  UserCheck,
  X,
} from 'lucide-react';
import { DEMO_WRAPPED } from '../shared/demoData';
import type { ChatListItem, ChatParticipant, PipelineMode } from '../shared/types';
import { PrototypeLauncher } from './PrototypeLauncher';
import {
  formatLastActive,
  formatMessageCount,
  getAvatarSwatch,
  getInitials,
} from './types';

interface CastInspectorProps {
  chat: ChatListItem;
  isDemo: boolean;
  pipeline: PipelineMode;
  onPipelineChange: (mode: PipelineMode) => void;
  hasGeminiKey: boolean;
  onSaveNicknames: (
    chatId: string,
    nicknames: Record<string, string>,
  ) => Promise<void>;
}

export function CastInspector({
  chat,
  isDemo,
  pipeline,
  onPipelineChange,
  hasGeminiKey,
  onSaveNicknames,
}: CastInspectorProps) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [editingHandles, setEditingHandles] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Reset inline editor state when switching chats
  useEffect(() => {
    setDrafts({});
    setEditingHandles({});
    setSaveNotice(null);
    setSaveError(null);
  }, [chat.chatId]);

  const demoCastById = useMemo(() => {
    const map = new Map<string, (typeof DEMO_WRAPPED.cast)[number]>();
    for (const member of DEMO_WRAPPED.cast) {
      map.set(member.id, member);
    }
    return map;
  }, []);

  const sortedParticipants = useMemo(() => {
    if (isDemo) {
      return [...chat.participants].sort((a, b) => {
        const countA = demoCastById.get(a.handleId)?.messageCount ?? 0;
        const countB = demoCastById.get(b.handleId)?.messageCount ?? 0;
        return countB - countA;
      });
    }
    return [...chat.participants].sort((a, b) => {
      if (a.isResolved !== b.isResolved) return a.isResolved ? 1 : -1;
      if (a.isMe !== b.isMe) return a.isMe ? 1 : -1;
      return a.displayName.localeCompare(b.displayName);
    });
  }, [chat.participants, isDemo, demoCastById]);

  const unresolvedCount = useMemo(
    () => chat.participants.filter((p) => !p.isResolved).length,
    [chat.participants],
  );

  const pendingChanges = useMemo(() => {
    const changes: Record<string, string> = {};
    for (const p of chat.participants) {
      if (!(p.handleId in drafts)) continue;
      const trimmed = drafts[p.handleId].trim();
      const baseline = p.isResolved ? p.displayName.trim() : '';
      if (trimmed !== baseline) {
        changes[p.handleId] = trimmed;
      }
    }
    return changes;
  }, [chat.participants, drafts]);

  const pendingCount = Object.keys(pendingChanges).length;

  const handleDraftChange = (handleId: string, value: string) => {
    setSaveNotice(null);
    setSaveError(null);
    setDrafts((prev) => ({ ...prev, [handleId]: value }));
  };

  const handleStartEdit = (participant: ChatParticipant) => {
    setSaveNotice(null);
    setSaveError(null);
    setEditingHandles((prev) => ({ ...prev, [participant.handleId]: true }));
    setDrafts((prev) => ({
      ...prev,
      [participant.handleId]:
        prev[participant.handleId] ??
        (participant.isResolved ? participant.displayName : ''),
    }));
  };

  const handleCancelEdit = (handleId: string) => {
    setEditingHandles((prev) => {
      const next = { ...prev };
      delete next[handleId];
      return next;
    });
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[handleId];
      return next;
    });
  };

  const handleDiscardAll = () => {
    setDrafts({});
    setEditingHandles({});
    setSaveError(null);
  };

  const handleSave = async () => {
    if (pendingCount === 0 || isDemo) return;
    setSaving(true);
    setSaveError(null);
    setSaveNotice(null);
    try {
      await onSaveNicknames(chat.chatId, pendingChanges);
      setDrafts({});
      setEditingHandles({});
      setSaveNotice(
        `Saved ${pendingCount} nickname ${pendingCount === 1 ? 'override' : 'overrides'}. Cached Wrapped cleared for fresh hydration.`,
      );
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : 'Could not save nicknames. Verify the local server is running.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <aside
      aria-label="Selected group chat inspector"
      className="flex flex-col rounded-xl border border-[#DCD5C7] bg-[#FCFBF7] overflow-hidden"
    >
      {/* Selected Chat Header */}
      <div className="px-5 py-4 border-b border-[#DCD5C7] bg-[#F8F5EE]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="picker-font-display text-lg font-semibold text-[#15181C] leading-tight break-words">
            {chat.displayName}
          </h2>
          {isDemo ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E6EEFC] border border-[#A5BCF0] px-2.5 py-0.5 text-[11px] font-semibold text-[#1847C4]">
              <FlaskConical className="h-3 w-3" strokeWidth={2} />
              Demo Fixture
            </span>
          ) : chat.hasCachedWrapped ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E4F3EB] border border-[#B2DEC7] px-2.5 py-0.5 text-[11px] font-semibold text-[#13683F]">
              <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
              Cached
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-[#EAE4D8] px-2.5 py-0.5 text-[11px] font-medium text-[#48505A]">
              2026 Archive
            </span>
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#48505A] picker-tabular">
          <span>
            <strong className="font-semibold text-[#15181C]">
              {formatMessageCount(chat.messageCount2026)}
            </strong>{' '}
            messages in 2026
          </span>
          <span aria-hidden="true" className="text-[#B7AEA0]">
            ·
          </span>
          <span>
            <strong className="font-semibold text-[#15181C]">
              {chat.participants.length}
            </strong>{' '}
            participants
          </span>
          <span aria-hidden="true" className="text-[#B7AEA0]">
            ·
          </span>
          <span>Last active {formatLastActive(chat.lastMessageAt)}</span>
        </div>
      </div>

      {/* Prototype Launcher & Pipeline Selector */}
      <PrototypeLauncher
        chatId={chat.chatId}
        isDemo={isDemo}
        pipeline={pipeline}
        onPipelineChange={onPipelineChange}
        hasCachedWrapped={chat.hasCachedWrapped}
        hasGeminiKey={hasGeminiKey}
      />

      {/* Cast & Inline Nickname Editor */}
      <section aria-label="Cast directory" className="flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4 pb-2.5">
          <h3 className="picker-font-display text-[15px] font-semibold text-[#15181C]">
            Cast Directory
          </h3>

          {isDemo ? (
            <span className="text-xs text-[#58606B] picker-tabular">
              {chat.participants.length} synthetic members
            </span>
          ) : unresolvedCount > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FCF1DF] border border-[#E5C38B] px-2 py-0.5 text-[11px] font-semibold text-[#945103] picker-tabular">
              <AlertTriangle className="h-3 w-3" strokeWidth={2} />
              {unresolvedCount} unresolved {unresolvedCount === 1 ? 'handle' : 'handles'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#13683F] picker-tabular">
              <UserCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
              All {chat.participants.length} resolved
            </span>
          )}
        </div>

        {!isDemo && unresolvedCount > 0 && (
          <p className="px-5 pb-3 text-xs leading-relaxed text-[#58606B]">
            Type real names for unresolved phone numbers or emails below, then save so
            Gemini and exported receipts use the right names.
          </p>
        )}

        {isDemo && (
          <p className="px-5 pb-3 text-xs leading-relaxed text-[#58606B]">
            Pre-authored 2026 fixture cast. Select a real macOS group chat to edit
            unresolved phone/email nicknames inline.
          </p>
        )}

        <ul className="divide-y divide-[#EAE4D8] border-t border-[#EAE4D8]">
          {sortedParticipants.map((participant) => {
            const isUnresolved = !participant.isResolved;
            const isEditing = !isDemo && (isUnresolved || !!editingHandles[participant.handleId]);
            const draftValue =
              drafts[participant.handleId] ??
              (participant.isResolved ? participant.displayName : '');
            const demoMember = isDemo ? demoCastById.get(participant.handleId) : undefined;

            return (
              <li
                key={participant.handleId}
                className={`px-5 py-2.5 ${
                  isUnresolved && !isDemo ? 'bg-[#FDF8EE]' : 'bg-transparent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <ParticipantAvatar
                    name={participant.displayName}
                    handleId={participant.handleId}
                    avatarUrl={isDemo ? undefined : participant.avatarUrl}
                    isUnresolved={isUnresolved && !isDemo}
                  />

                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={draftValue}
                            onChange={(e) =>
                              handleDraftChange(participant.handleId, e.target.value)
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && pendingCount > 0) {
                                e.preventDefault();
                                void handleSave();
                              } else if (e.key === 'Escape' && !isUnresolved) {
                                handleCancelEdit(participant.handleId);
                              }
                            }}
                            placeholder={
                              isUnresolved
                                ? 'Type a real name...'
                                : 'Custom nickname (blank resets)'
                            }
                            aria-label={`Nickname for ${participant.handleId}`}
                            className="h-8 w-full min-w-0 rounded-md border border-[#C8BFB0] bg-[#FCFBF7] px-2.5 text-xs font-medium text-[#15181C] placeholder:text-[#787F89] focus:border-[#1847C4]"
                          />
                          {!isUnresolved && (
                            <button
                              type="button"
                              onClick={() => handleCancelEdit(participant.handleId)}
                              title="Cancel editing"
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#DCD5C7] bg-[#FCFBF7] text-[#58606B] hover:text-[#15181C] cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="picker-font-mono text-[#58606B] truncate">
                            {participant.handleId}
                          </span>
                          {isUnresolved && (
                            <span className="shrink-0 font-medium text-[#945103]">
                              Unresolved
                            </span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[13px] font-medium text-[#15181C] truncate">
                              {participant.displayName}
                            </span>
                            {participant.isMe && (
                              <span className="rounded bg-[#EAE4D8] px-1.5 py-0.5 text-[10px] font-semibold text-[#48505A]">
                                You
                              </span>
                            )}
                          </div>
                          {demoMember ? (
                            <p className="text-xs text-[#58606B] truncate">
                              {demoMember.archetypeTitle}
                            </p>
                          ) : (
                            <p className="picker-font-mono text-[11px] text-[#58606B] truncate">
                              {participant.handleId}
                            </p>
                          )}
                        </div>

                        {demoMember ? (
                          <div className="shrink-0 text-right picker-tabular">
                            <div className="picker-font-mono text-xs font-medium text-[#15181C]">
                              {formatMessageCount(demoMember.messageCount)}
                            </div>
                            <div className="text-[11px] text-[#58606B]">
                              {demoMember.sharePct.toFixed(1)}%
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleStartEdit(participant)}
                            title={`Edit nickname for ${participant.displayName}`}
                            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-transparent px-2 text-xs font-medium text-[#58606B] hover:border-[#DCD5C7] hover:bg-[#F3EFE6] hover:text-[#15181C] cursor-pointer transition-colors"
                          >
                            <Pencil className="h-3 w-3" strokeWidth={1.75} />
                            Edit
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        {/* Save Bar / Feedback Messages */}
        {!isDemo && (pendingCount > 0 || saveNotice || saveError) && (
          <div className="border-t border-[#DCD5C7] bg-[#F3EFE6] px-5 py-3">
            {pendingCount > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#48505A] picker-tabular">
                  {pendingCount} unsaved {pendingCount === 1 ? 'change' : 'changes'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDiscardAll}
                    disabled={saving}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#C8BFB0] bg-[#FCFBF7] px-2.5 text-xs font-medium text-[#48505A] hover:text-[#15181C] disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSave()}
                    disabled={saving}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1847C4] px-3 text-xs font-medium text-white hover:bg-[#12389E] disabled:opacity-60 cursor-pointer transition-colors"
                  >
                    {saving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
                    ) : (
                      <Save className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )}
                    {saving ? 'Saving...' : 'Save Nicknames'}
                  </button>
                </div>
              </div>
            )}

            {saveNotice && (
              <p className="flex items-start gap-1.5 text-xs font-medium text-[#13683F]">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>{saveNotice}</span>
              </p>
            )}

            {saveError && (
              <p className="flex items-start gap-1.5 text-xs font-medium text-[#B32318]">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>{saveError}</span>
              </p>
            )}
          </div>
        )}
      </section>
    </aside>
  );
}

interface ParticipantAvatarProps {
  name: string;
  handleId: string;
  avatarUrl?: string;
  isUnresolved: boolean;
}

function ParticipantAvatar({
  name,
  handleId,
  avatarUrl,
  isUnresolved,
}: ParticipantAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl, handleId]);

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt=""
        onError={() => setImgFailed(true)}
        className="h-8 w-8 shrink-0 rounded-full object-cover border border-[#DCD5C7]"
      />
    );
  }

  if (isUnresolved) {
    return (
      <div
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FCE9C8] border border-[#E5C38B] text-[11px] font-semibold text-[#945103] picker-font-mono"
      >
        ?
      </div>
    );
  }

  const swatch = getAvatarSwatch(handleId || name);
  return (
    <div
      aria-hidden="true"
      style={{ backgroundColor: swatch.bg, color: swatch.fg }}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold picker-font-display"
    >
      {getInitials(name)}
    </div>
  );
}
