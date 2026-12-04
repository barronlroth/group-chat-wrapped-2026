import { Link, useSearchParams } from 'react-router-dom';
import { getPreloadedWrapped } from '../../shared/useWrappedData';

interface PrototypeSwitcherProps {
  bg?: string;
  fg?: string;
  activeBg?: string;
  activeFg?: string;
}

export function PrototypeSwitcher({
  bg = 'rgba(11, 11, 14, 0.85)',
  fg = '#F8F7F2',
  activeBg = '#D9FF3F',
  activeFg = '#0B0B0D',
}: PrototypeSwitcherProps) {
  const [searchParams] = useSearchParams();
  const kept = new URLSearchParams();
  const chat = searchParams.get('chat');
  const pipeline = searchParams.get('pipeline');
  if (chat) kept.set('chat', chat);
  if (pipeline) kept.set('pipeline', pipeline);
  const qs = kept.toString();
  const suffix = qs ? `?${qs}` : '';

  const isStaticExport = Boolean(getPreloadedWrapped());
  const links = [
    { label: 'Editorial', to: `/editorial${suffix}`, active: true },
    { label: 'iMessage', to: `/imessage${suffix}`, active: false },
    { label: 'Zine', to: `/zine${suffix}`, active: false },
    ...(isStaticExport ? [] : [{ label: 'Chats', to: `/${suffix}`, active: false }]),
  ];

  return (
    <nav
      aria-label="Prototype switcher"
      className="editorial-mono inline-flex items-center gap-0.5 rounded-full p-1 text-[11px] font-bold"
      style={{ backgroundColor: bg, color: fg }}
      onClick={(e) => e.stopPropagation()}
    >
      {links.map((item) => (
        <Link
          key={item.label}
          to={item.to}
          className="rounded-full px-2.5 py-1 transition-opacity hover:opacity-85"
          style={
            item.active
              ? { backgroundColor: activeBg, color: activeFg }
              : { color: fg }
          }
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
