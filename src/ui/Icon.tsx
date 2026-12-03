/** Small inline icons (stroke = currentColor so they follow the theme). */
const PATHS: Record<string, string> = {
  today: 'M4 6h16v14H4z M4 10h16 M8 3v4 M16 3v4',
  log: 'M12 5v14 M5 12h14',
  progress: 'M4 19l5-6 4 3 7-9 M4 4v15h16',
  plan: 'M5 4h14v16H5z M8 8h8 M8 12h8 M8 16h5',
  body: 'M12 4a2 2 0 1 0 0 .1 M12 7v7 M8 10h8 M12 14l-3 6 M12 14l3 6',
  settings: 'M4 6h9 M17 6h3 M15 4v4 M4 12h3 M11 12h9 M9 10v4 M4 18h11 M19 18h1 M17 16v4',
};

export function Icon({ name, size = 24 }: { name: keyof typeof PATHS | string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name] ?? ''} />
    </svg>
  );
}
