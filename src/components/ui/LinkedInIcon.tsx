export function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className}>
      <rect x="2.5" y="2.5" width="15" height="15" rx="3" stroke="currentColor" strokeWidth="1.3" />
      <path d="M6.4 8.6v5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="6.4" cy="5.9" r="0.95" fill="currentColor" />
      <path
        d="M10 13.6v-2.9c0-1 .7-1.8 1.8-1.8 1.1 0 1.8.8 1.8 1.9v2.8"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
