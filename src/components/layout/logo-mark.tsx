export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="logo-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#073b56" />
          <stop offset="1" stopColor="#008f86" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#logo-gradient)" />
      <path d="M17 9h6v8h8v6h-8v8h-6v-8H9v-6h8z" fill="#ffffff" fillOpacity="0.95" />
      <path
        d="M8 29c4-1 5-6 8-6s4 5 8 5 5-5 8-5"
        fill="none"
        stroke="#ddf5ee"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.9"
      />
    </svg>
  );
}
