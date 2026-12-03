/** Refined eternal-flame-over-infinity emblem used on memorial cards. */
export function FlameInfinity({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 44" fill="none" aria-hidden className={className}>
      <defs>
        <linearGradient id="fi-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--memorial-foreground)" />
          <stop offset="1" stopColor="var(--memorial-gold)" />
        </linearGradient>
      </defs>
      <path d="M32 2c4 5 6 8 6 11.5a6 6 0 0 1-12 0C26 10 28.5 7.5 32 2Z" fill="url(#fi-gold)" opacity=".95" />
      <path d="M32 9c1.8 2.4 2.6 3.8 2.6 5.3a2.6 2.6 0 0 1-5.2 0c0-1.5.9-2.9 2.6-5.3Z" fill="var(--memorial)" opacity=".55" />
      <path d="M32 31c-5-6-9-9-14-9a8 8 0 0 0 0 16c5 0 9-3 14-7Zm0 0c5 4 9 7 14 7a8 8 0 0 0 0-16c-5 0-9 3-14 9Z" stroke="url(#fi-gold)" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
}
