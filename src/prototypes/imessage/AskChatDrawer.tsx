import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowUp, MessageSquareText, Sparkles, X } from 'lucide-react';
import type { WrappedPayload } from '../../shared/types';
import { IMSG, TypingIndicatorBubble } from './primitives';

/** Clean, XSS-safe Markdown renderer for Ask Chat responses (bold, italic, code, lists, quotes, headings) */
function renderInlineMarkdown(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRe = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const tok = match[0];
    if (tok.startsWith('**') && tok.endsWith('**')) {
      nodes.push(
        <strong key={key++} className="font-semibold text-white">
          {tok.slice(2, -2)}
        </strong>,
      );
    } else if (tok.startsWith('*') && tok.endsWith('*')) {
      nodes.push(
        <em key={key++} className="italic text-[#E5E5EA]">
          {tok.slice(1, -1)}
        </em>,
      );
    } else if (tok.startsWith('`') && tok.endsWith('`')) {
      nodes.push(
        <code
          key={key++}
          className="imsg-mono rounded-[6px] bg-white/10 px-1.5 py-0.5 text-[12.5px] text-[#64D2FF]"
        >
          {tok.slice(1, -1)}
        </code>,
      );
    }
    lastIndex = match.index + tok.length;
  }
  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function MarkdownMessage({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Headings (#, ##, ###)
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      blocks.push(
        <div
          key={key++}
          className="font-bold text-white text-[15px] tracking-[-0.015em] pt-1 first:pt-0"
        >
          {renderInlineMarkdown(headingMatch[2])}
        </div>,
      );
      i++;
      continue;
    }

    // Blockquote (> ...)
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push(
        <div
          key={key++}
          className="rounded-[12px] bg-black/35 px-3.5 py-2.5 text-[13.5px] text-[#E5E5EA] leading-[1.45]"
        >
          {quoteLines.map((ql, idx) => (
            <p key={idx} className={idx > 0 ? 'mt-1.5' : ''}>
              {renderInlineMarkdown(ql)}
            </p>
          ))}
        </div>,
      );
      continue;
    }

    // Unordered list (- item or * item)
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={key++} className="list-disc pl-5 space-y-1.5 text-[14px] leading-[1.5]">
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list (1. item)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={key++} className="list-decimal pl-5 space-y-1.5 text-[14px] leading-[1.5]">
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    // Regular paragraph (consume contiguous non-special lines)
    const paraLines: string[] = [trimmed];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,3}\s+|[-*•]\s+|\d+\.\s+|>)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push(
      <p key={key++} className="text-[14px] leading-[1.55]">
        {renderInlineMarkdown(paraLines.join(' '))}
      </p>,
    );
  }

  return <div className="flex flex-col gap-2.5 text-[#F2F2F7]">{blocks}</div>;
}

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
}

interface AskChatDrawerProps {
  data: WrappedPayload;
  onClose: () => void;
}

export function AskChatDrawer({ data, onClose }: AskChatDrawerProps) {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [interactionId, setInteractionId] = useState<string | undefined>(data.interactionId);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setInteractionId(data.interactionId);
  }, [data.interactionId]);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [turns, sending]);

  const otherMember = data.cast.find((m) => m.id !== 'me')?.name || data.cast[0]?.name || 'everyone';
  const starterPrompts = [
    `Pull the 5 funniest exact quotes from ${data.chatName} in ${data.year}`,
    `What were the biggest recurring arguments or debates this year?`,
    `Show every time ${otherMember} contradicted themselves with dates`,
    `Who flaked on plans the most? Give exact receipts.`,
  ];

  const sendQuestion = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || sending) return;

    setInput('');
    setTurns((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: question }]);
    setSending(true);

    try {
      const res = await fetch(`/api/chats/${encodeURIComponent(data.chatId)}/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          previousInteractionId: interactionId,
        }),
      });
      const body = (await res.json()) as {
        answer?: string;
        interactionId?: string;
        error?: string;
      };
      if (!res.ok || !body.answer) {
        throw new Error(body.error || `Request failed (${res.status})`);
      }
      if (body.interactionId) {
        setInteractionId(body.interactionId);
      }
      setTurns((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: body.answer! },
      ]);
    } catch (err) {
      setTurns((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'error',
          text: err instanceof Error ? err.message : 'Something went wrong querying the chat.',
        },
      ]);
    } finally {
      setSending(false);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  return (
    <div
      data-interactive="true"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/60 flex justify-end imsg-root"
      role="dialog"
      aria-modal="true"
      aria-label={`Ask about ${data.chatName}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[520px] h-full bg-[#1C1C1E] text-white flex flex-col border-l border-white/10"
        style={{ boxShadow: '-16px 0 48px rgba(0,0,0,0.55)' }}
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <MessageSquareText size={18} className="text-[#0A84FF] shrink-0" />
              <h2 className="text-[18px] font-bold tracking-[-0.02em] truncate">
                Ask About {data.chatName}
              </h2>
            </div>
            <p className="text-[12.5px] text-[#AEAEB2] mt-0.5 flex items-center gap-1.5">
              <Sparkles size={12} className="text-[#30D158] shrink-0" />
              <span>
                {interactionId
                  ? `Live Gemini 4 Neon session · all ${data.forensics.totalMessages.toLocaleString()} messages loaded`
                  : `Gemini 4 Neon · will load all ${data.forensics.totalMessages.toLocaleString()} messages on first question`}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Close Ask Chat"
          >
            <X size={16} />
          </button>
        </div>

        {/* Message History */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto imsg-scroll px-5 py-5 flex flex-col gap-4 select-text"
        >
          {turns.length === 0 ? (
            <div className="flex flex-col gap-4 my-auto">
              <p className="text-[14.5px] text-[#D1D1D6] leading-[1.5]">
                Ask anything about <strong className="text-white">{data.chatName}</strong> in{' '}
                {data.year} — pull exact quotes, investigate a specific week, settle a debate, or
                extract stats about anyone in the chat.
              </p>
              <div className="flex flex-col gap-2">
                {starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendQuestion(prompt)}
                    className="text-left rounded-[14px] bg-[#2C2C2E] hover:bg-[#3A3A3C] px-4 py-3 text-[13.5px] font-medium text-white transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {turns.map((turn) => (
                <div
                  key={turn.id}
                  className={`flex flex-col ${
                    turn.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  {turn.role === 'user' ? (
                    <div
                      style={{ backgroundColor: IMSG.blueDark }}
                      className="max-w-[85%] rounded-[18px] px-4 py-2.5 text-[14.5px] leading-[1.4] text-white"
                    >
                      {turn.text}
                    </div>
                  ) : turn.role === 'error' ? (
                    <div className="max-w-[92%] rounded-[16px] bg-[#FF453A]/15 border border-[#FF453A]/35 px-4 py-3 text-[13.5px] text-[#FF6961]">
                      {turn.text}
                    </div>
                  ) : (
                    <div className="max-w-[95%] rounded-[16px] bg-[#2C2C2E] border border-white/8 px-4 py-3.5">
                      <MarkdownMessage text={turn.text} />
                    </div>
                  )}
                </div>
              ))}
              {sending && (
                <div className="pt-1">
                  <TypingIndicatorBubble senderName="Searching 2026 transcript" dark />
                </div>
              )}
            </>
          )}
        </div>

        {/* Compose Input */}
        <form
          onSubmit={handleSubmit}
          className="px-4 py-3.5 border-t border-white/10 bg-[#141416] flex items-center gap-2.5 shrink-0"
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
            placeholder="Ask anything about this group chat…"
            className="flex-1 rounded-full bg-[#2C2C2E] border border-white/12 px-4 py-2.5 text-[14.5px] text-white placeholder-[#8E8E93] focus:outline-none focus:border-[#0A84FF]"
          />
          <button
            type="submit"
            disabled={!input.trim() || sending}
            style={{ backgroundColor: IMSG.blueDark }}
            className="w-9 h-9 rounded-full text-white flex items-center justify-center shrink-0 disabled:opacity-40 cursor-pointer transition-opacity"
            aria-label="Send question"
          >
            <ArrowUp size={18} strokeWidth={2.5} />
          </button>
        </form>
      </div>
    </div>
  );
}
