export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="logo-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#073b56" />
          <stop offset="1" stopColor="#00a398" />
        </linearGradient>
        <linearGradient id="logo-shine" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#logo-gradient)" />
      <rect width="40" height="20" rx="11" fill="url(#logo-shine)" />
      <path
        d="M17.5 9.5h5v8h8v5h-8v8h-5v-8h-8v-5h8z"
        fill="#ffffff"
        stroke="#ffffff"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M6 30.5c3.5-1 5-5.5 8-5.5s4 4.5 8 4.5 5-4.5 8-4.5c1.5 0 2.5.6 4 1.6"
        fill="none"
        stroke="#bfeee3"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="31" cy="10" r="3" fill="#bfeee3" />
    </svg>
  );
}
