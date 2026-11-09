import { cn } from "@/lib/utils";

const skins = ["#f2c9a5", "#e8b48c", "#d39a72", "#b97a53", "#8d5a3b"] as const;
const hairs = ["#2b1d16", "#4a3426", "#6b4a2f", "#9a9a9a", "#1c1c1f"] as const;
const coats = ["#ffffff", "#eef6fa", "#e4f1f1"] as const;
const backdrops = [
  ["#0b4a63", "#13788a"],
  ["#0a6a64", "#1ea08f"],
  ["#274c8a", "#3a6fb5"],
  ["#4b3f8c", "#6f63c0"],
  ["#7a3b5e", "#ae5a84"],
] as const;
const accents = ["#0a6a80", "#008f86", "#274c8a", "#4b3f8c", "#073b56"] as const;

function hashOf(name: string): number {
  let hash = 7;
  for (const character of name) {
    hash = (hash * 31 + character.charCodeAt(0)) % 100003;
  }
  return hash;
}

function pick<Value>(options: readonly Value[], seed: number, offset: number): Value {
  return options[(Math.floor(seed / offset) + offset) % options.length] as Value;
}

export function DoctorPortrait({ name }: { name: string }) {
  const seed = hashOf(name);
  const skin = pick(skins, seed, 3);
  const hair = pick(hairs, seed, 5);
  const coat = pick(coats, seed, 7);
  const [from, to] = pick(backdrops, seed, 11);
  const accent = pick(accents, seed, 13);
  const style = (Math.floor(seed / 17) % 4) as 0 | 1 | 2 | 3;
  const glasses = Math.floor(seed / 19) % 3 === 0;
  const gradientId = `portrait-${seed}`;

  return (
    <svg
      viewBox="0 0 120 120"
      aria-hidden="true"
      focusable="false"
      className="doctor-portrait size-full"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
      </defs>
      <rect width="120" height="120" fill={`url(#${gradientId})`} />
      <circle cx="96" cy="22" r="26" fill="#ffffff" opacity="0.08" />
      <path d="M14 120c0-24 18-38 46-38s46 14 46 38z" fill={coat} />
      <path d="M60 82l-16 14 16 24 16-24z" fill={accent} />
      <path d="M44 96l16 24M76 96L60 120" stroke="#cfe0e8" strokeWidth="1.4" fill="none" />
      <path
        d="M47 90c-6 12 0 24 13 24"
        fill="none"
        stroke="#9fb8c4"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <rect x="53" y="66" width="14" height="18" rx="6" fill={skin} />
      {style === 1 ? (
        <path d="M30 56c-2-30 62-30 60 0 0 22-6 36-8 44H38c-2-8-8-22-8-44z" fill={hair} />
      ) : null}
      {style === 2 ? <circle cx="60" cy="22" r="11" fill={hair} /> : null}
      <ellipse cx="60" cy="52" rx="23" ry="26" fill={skin} />
      <circle cx="37" cy="54" r="4.5" fill={skin} />
      <circle cx="83" cy="54" r="4.5" fill={skin} />
      {style === 0 ? (
        <path d="M36 50c-3-26 48-30 48 0-6-9-14-14-24-14s-18 5-24 14z" fill={hair} />
      ) : null}
      {style === 1 ? (
        <path d="M36 50c-2-24 46-26 48 0-8-8-15-12-24-12s-16 4-24 12z" fill={hair} />
      ) : null}
      {style === 2 ? (
        <path d="M36 50c-3-22 48-24 48 0-8-8-15-11-24-11s-16 3-24 11z" fill={hair} />
      ) : null}
      {style === 3 ? (
        <path d="M37 46c2-18 44-18 46 0-9-5-16-7-23-7s-14 2-23 7z" fill={hair} />
      ) : null}
      <circle cx="51" cy="54" r="2.6" fill="#2b2b2b" />
      <circle cx="69" cy="54" r="2.6" fill="#2b2b2b" />
      <path
        d="M46 47q5-3 9-1M65 46q4-2 9 1"
        fill="none"
        stroke={hair}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M52 66q8 6 16 0"
        fill="none"
        stroke="#a5463a"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {glasses ? (
        <g fill="none" stroke="#1f2d38" strokeWidth="1.8">
          <rect x="43" y="48" width="15" height="12" rx="5" />
          <rect x="62" y="48" width="15" height="12" rx="5" />
          <path d="M58 53h4" />
        </g>
      ) : null}
    </svg>
  );
}

export function DoctorAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-14 shrink-0 overflow-hidden rounded-2xl bg-mint shadow-card ring-2 ring-surface",
        className,
      )}
    >
      <DoctorPortrait name={name} />
    </span>
  );
}
