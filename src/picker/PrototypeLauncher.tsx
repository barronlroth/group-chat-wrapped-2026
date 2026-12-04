import { Link } from 'react-router-dom';
import { ArrowUpRight, Layers, Sparkles, Zap } from 'lucide-react';
import type { PipelineMode, PrototypeTheme } from '../shared/types';
import { PIPELINE_OPTIONS, PROTOTYPE_SPECS, buildPrototypeHref } from './types';

interface PrototypeLauncherProps {
  chatId: string;
  isDemo: boolean;
  pipeline: PipelineMode;
  onPipelineChange: (mode: PipelineMode) => void;
  hasCachedWrapped: boolean;
  hasGeminiKey: boolean;
}

export function PrototypeLauncher({
  chatId,
  isDemo,
  pipeline,
  onPipelineChange,
  hasCachedWrapped,
  hasGeminiKey,
}: PrototypeLauncherProps) {
  const activePipeline =
    PIPELINE_OPTIONS.find((opt) => opt.id === pipeline) ?? PIPELINE_OPTIONS[0];
  const primaryProto =
    PROTOTYPE_SPECS.find((p) => p.recommended) ?? PROTOTYPE_SPECS[0];
  const alternateProtos = PROTOTYPE_SPECS.filter((p) => p.id !== primaryProto.id);

  return (
    <section aria-label="Launch experience" className="border-b border-[#DCD5C7]">
      <div className="px-5 pt-4 pb-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="picker-font-display text-[15px] font-semibold text-[#15181C]">
            Launch Unwrapped
          </h3>
          <span className="text-xs text-[#58606B]">
            {isDemo
              ? 'Instant local fixture'
              : hasCachedWrapped
                ? 'Cached 2026 deck ready'
                : hasGeminiKey
                  ? 'Generates live on open'
                  : 'Run in Antigravity or add API key'}
          </span>
        </div>

        {/* Primary Recommended Experience: iMessage Native */}
        <Link
          to={buildPrototypeHref(primaryProto.route, chatId, pipeline)}
          className="group mt-3 flex items-center gap-3.5 rounded-xl border border-[#A5BCF0] bg-[#EAF0FC] px-3.5 py-3 text-left hover:border-[#1847C4] hover:bg-[#DFE9FC] transition-colors"
        >
          <PrototypeSpecimen kind={primaryProto.id} />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="picker-font-display text-[15px] font-semibold text-[#0E2E87] group-hover:text-[#1847C4] transition-colors">
                {primaryProto.name}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#1847C4] px-2 py-0.5 text-[10.5px] font-semibold text-white">
                <Sparkles className="h-2.5 w-2.5" strokeWidth={2} />
                Recommended
              </span>
            </div>
            <p className="mt-0.5 text-xs leading-snug text-[#283B66]">
              {primaryProto.tagline}
            </p>
          </div>

          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1847C4] text-white group-hover:bg-[#12389E] transition-colors">
            <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
          </span>
        </Link>

        {/* Compact AI Pipeline Segmented Selector */}
        <div className="mt-3.5">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-xs font-medium text-[#48505A]">AI Pipeline</span>
            <span className="picker-font-mono text-[11px] text-[#58606B]">
              {pipeline === 'single-pass' ? 'Default' : 'Optional'}
            </span>
          </div>

          <div
            role="radiogroup"
            aria-label="AI Pipeline mode"
            className="grid grid-cols-2 gap-1 rounded-lg bg-[#EAE4D8] p-1 border border-[#DCD5C7]"
          >
            {PIPELINE_OPTIONS.map((option) => {
              const selected = pipeline === option.id;
              const Icon = option.id === 'writers-room' ? Layers : Zap;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onPipelineChange(option.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    selected
                      ? 'bg-[#FCFBF7] text-[#15181C] border border-[#C8BFB0]'
                      : 'text-[#48505A] hover:text-[#15181C] border border-transparent'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      selected ? 'text-[#1847C4]' : 'text-[#58606B]'
                    }`}
                    strokeWidth={1.75}
                  />
                  <span>{option.label}</span>
                  <span
                    className={`hidden sm:inline picker-font-mono text-[10px] rounded px-1 py-0.5 ${
                      selected
                        ? 'bg-[#E6EEFC] text-[#1847C4]'
                        : 'bg-[#DFD9CC] text-[#48505A]'
                    }`}
                  >
                    {option.badge}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs leading-snug text-[#58606B]">{activePipeline.summary}</p>
        </div>
      </div>

      {/* Secondary Alternate Themes */}
      <div className="border-t border-[#EAE4D8]">
        <div className="bg-[#F8F5EE] px-5 py-1.5 border-b border-[#EAE4D8]">
          <span className="text-[11px] font-medium text-[#58606B]">
            Alternate Visual Themes
          </span>
        </div>
        <div className="divide-y divide-[#EAE4D8]">
          {alternateProtos.map((proto) => {
            const href = buildPrototypeHref(proto.route, chatId, pipeline);
            return (
              <Link
                key={proto.id}
                to={href}
                className="group flex items-center gap-3 px-5 py-2.5 text-left bg-[#FCFBF7] hover:bg-[#F3EFE6] transition-colors"
              >
                <PrototypeSpecimen kind={proto.id} />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="picker-font-display text-[13.5px] font-semibold text-[#15181C] group-hover:text-[#1847C4] transition-colors">
                      {proto.name}
                    </span>
                    <span className="picker-font-mono text-[11px] text-[#58606B]">
                      {proto.route}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#48505A] truncate">{proto.tagline}</p>
                </div>

                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#DCD5C7] bg-[#F8F5EE] text-[#48505A] group-hover:border-[#1847C4] group-hover:bg-[#1847C4] group-hover:text-white transition-colors">
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function PrototypeSpecimen({ kind }: { kind: PrototypeTheme }) {
  if (kind === 'editorial') {
    return (
      <div
        aria-hidden="true"
        className="relative flex h-11 w-14 shrink-0 flex-col justify-between overflow-hidden rounded-lg bg-[#1A3BFF] p-1.5 border border-[#142EC7]"
      >
        <div className="h-2 w-9 rounded-[2px] bg-[#D9FF3F]" />
        <div className="flex items-end justify-between gap-1">
          <div className="h-3.5 w-6 rounded-[2px] bg-[#FFF8EC]" />
          <div className="h-2.5 w-4 rounded-[2px] bg-[#FF3B1D]" />
        </div>
      </div>
    );
  }

  if (kind === 'imessage') {
    return (
      <div
        aria-hidden="true"
        className="relative flex h-11 w-14 shrink-0 flex-col justify-center gap-1 overflow-hidden rounded-lg bg-[#FFFFFF] p-1.5 border border-[#D4CFC4]"
      >
        <div className="self-start h-2.5 w-8 rounded-full bg-[#E5E5EA]" />
        <div className="relative self-end h-2.5 w-9 rounded-full bg-[#007AFF]">
          <span className="absolute -top-1.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#1C1C1E] border border-white" />
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="relative flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#F2E9D8] p-1.5 border border-[#C9BC9E]"
    >
      <div className="h-7 w-9 -rotate-3 rounded-[2px] bg-[#FCFBF7] border border-[#191816] p-1 flex flex-col justify-between">
        <div className="h-2 w-full bg-[#F7E83A]" />
        <div className="h-1.5 w-5 self-end border border-[#DC3824]" />
      </div>
    </div>
  );
}
