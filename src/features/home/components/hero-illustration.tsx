import type { CSSProperties, ReactNode } from "react";

const shadow = { filter: "drop-shadow(0 14px 22px rgb(7 59 86 / 0.18))" } as const;

function delay(value: number): CSSProperties {
  return { "--delay": `${value}ms` } as CSSProperties;
}

function Star({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${size})`}
      d="M0-8l2.4 5 5.5.7-4 3.8 1 5.4L0 4.2l-4.9 2.7 1-5.4-4-3.8 5.5-.7z"
      fill="#f5b400"
    />
  );
}

type PersonProps = {
  x: number;
  skin: string;
  hair: string;
  pants: string;
  shoe: string;
  hairStyle: "bun" | "short";
  children?: ReactNode;
};

function Person({ x, skin, hair, pants, shoe, hairStyle, children }: PersonProps) {
  return (
    <g transform={`translate(${x} 500)`}>
      <ellipse cx="0" cy="2" rx="70" ry="9" fill="#073b56" opacity="0.14" />
      <rect x="-31" y="-146" width="27" height="140" rx="13" fill={pants} />
      <rect x="4" y="-146" width="27" height="140" rx="13" fill={pants} />
      <path d="M-38 -10h34v9c0 5-4 8-8 8h-18c-5 0-8-4-8-8z" fill={shoe} />
      <path d="M4 -10h34v9c0 5-4 8-8 8H12c-5 0-8-4-8-8z" fill={shoe} />
      <rect x="-9" y="-282" width="18" height="30" rx="8" fill={skin} />
      <ellipse cx="0" cy="-314" rx="33" ry="37" fill={skin} />
      <circle cx="-33" cy="-312" r="6" fill={skin} />
      <circle cx="33" cy="-312" r="6" fill={skin} />
      {hairStyle === "bun" ? (
        <g fill={hair}>
          <circle cx="0" cy="-360" r="15" />
          <path d="M-35 -316c-4-40 70-40 70 0-12-20-22-26-35-26s-23 6-35 26z" />
        </g>
      ) : (
        <path d="M-35 -318c-6-44 76-44 70 0-8-14-18-22-35-22s-27 8-35 22z" fill={hair} />
      )}
      <circle cx="-12" cy="-312" r="3.3" fill="#2b2b2b" />
      <circle cx="12" cy="-312" r="3.3" fill="#2b2b2b" />
      <path
        d="M-19 -322q7-5 14-1M5 -323q7-4 14 1"
        fill="none"
        stroke={hair}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M-10 -296q10 9 20 0"
        fill="none"
        stroke="#a5463a"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <circle cx="-22" cy="-300" r="6" fill="#ff9f8a" opacity="0.4" />
      <circle cx="22" cy="-300" r="6" fill="#ff9f8a" opacity="0.4" />
      {children}
    </g>
  );
}

export function HeroIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 560 560" aria-hidden="true" focusable="false" className={className}>
      <defs>
        <linearGradient id="hi-blob" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ddf5ee" />
          <stop offset="1" stopColor="#a9e0d2" />
        </linearGradient>
        <linearGradient id="hi-brand" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#073b56" />
          <stop offset="1" stopColor="#008f86" />
        </linearGradient>
      </defs>

      <circle cx="280" cy="268" r="236" fill="url(#hi-blob)" opacity="0.85" />
      <circle
        cx="280"
        cy="268"
        r="264"
        fill="none"
        stroke="#008f86"
        strokeOpacity="0.22"
        strokeDasharray="3 11"
      />

      <g className="anim-float" style={{ ...delay(0), ...shadow }}>
        <rect x="46" y="64" width="150" height="132" rx="20" fill="#ffffff" />
        <path d="M46 84a20 20 0 0 1 20-20h110a20 20 0 0 1 20 20v10H46z" fill="url(#hi-brand)" />
        <rect x="62" y="75" width="48" height="8" rx="4" fill="#ffffff" opacity="0.92" />
        {Array.from({ length: 15 }, (_, index) => (
          <circle
            key={index}
            cx={68 + (index % 5) * 25}
            cy={116 + Math.floor(index / 5) * 24}
            r="8"
            fill="#dbe6ec"
          />
        ))}
        <circle cx={68 + 2 * 25} cy={116 + 24} r="10" fill="url(#hi-brand)" />
        <circle cx={68 + 4 * 25} cy={116 + 48} r="8" fill="#ff8a5b" />
      </g>

      <g className="anim-float" style={{ ...delay(1100), ...shadow }}>
        <rect x="372" y="70" width="166" height="74" rx="22" fill="#ffffff" />
        <circle cx="408" cy="107" r="20" fill="#fff4d6" />
        <Star x={408} y={107} size={1.5} />
        <rect x="440" y="90" width="70" height="10" rx="5" fill="#073b56" opacity="0.85" />
        <Star x={446} y={120} />
        <Star x={462} y={120} />
        <Star x={478} y={120} />
        <Star x={494} y={120} />
        <Star x={510} y={120} />
      </g>

      <g className="anim-float" style={{ ...delay(700), ...shadow }}>
        <path
          d="M236 40h92a18 18 0 0 1 18 18v28a18 18 0 0 1-18 18h-42l-20 20v-20h-30a18 18 0 0 1-18-18V58a18 18 0 0 1 18-18z"
          fill="#ffffff"
        />
        <path
          d="M262 72l9 9 17-19"
          fill="none"
          stroke="#008f86"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="296" y="66" width="26" height="8" rx="4" fill="#8aa0ae" opacity="0.5" />
      </g>

      <g fill="#0a8a7a">
        <path d="M70 500c-6-40-30-70-50-86 30 0 52 30 50 86z" />
        <path d="M70 500c8-50 30-84 56-98-16 38-22 66-22 98z" fill="#008f86" />
        <path d="M498 500c-6-44-26-72-48-88 28 2 52 32 48 88z" fill="#008f86" />
        <path d="M498 500c8-38 24-62 44-72-14 30-16 50-14 72z" fill="#0b6a66" />
      </g>
      <rect x="40" y="488" width="52" height="22" rx="8" fill="#073b56" />
      <rect x="474" y="488" width="52" height="22" rx="8" fill="#073b56" />

      <Person x={210} skin="#e8b48c" hair="#3a2a24" pants="#073b56" shoe="#0b2d42" hairStyle="bun">
        <path
          d="M-47 -146c0-60 0-100 16-112h62c16 12 16 52 16 112z"
          fill="#ffffff"
          stroke="#cfe0e8"
          strokeWidth="2"
        />
        <path d="M-17 -258l17 38 17-38z" fill="#0a6a80" />
        <path d="M-22 -258l22 44M22 -258l-22 44" stroke="#cfe0e8" strokeWidth="2.5" fill="none" />
        <path
          d="M-22 -256c-14 36 4 62 22 50"
          fill="none"
          stroke="#008f86"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <circle cx="0" cy="-204" r="7" fill="#008f86" />
        <rect
          x="-64"
          y="-254"
          width="24"
          height="124"
          rx="12"
          fill="#ffffff"
          stroke="#cfe0e8"
          strokeWidth="2"
        />
        <circle cx="-52" cy="-128" r="11" fill="#e8b48c" />
        <path
          d="M44 -250l24 62-34 22"
          fill="none"
          stroke="#ffffff"
          strokeWidth="25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="34" cy="-166" r="11" fill="#e8b48c" />
        <g transform="translate(34 -168) rotate(-10)">
          <rect
            x="-2"
            y="-40"
            width="42"
            height="56"
            rx="6"
            fill="#ffffff"
            stroke="#c9dde6"
            strokeWidth="2"
          />
          <rect x="10" y="-44" width="18" height="9" rx="3" fill="#008f86" />
          <rect x="8" y="-26" width="26" height="4" rx="2" fill="#8aa0ae" opacity="0.6" />
          <rect x="8" y="-16" width="22" height="4" rx="2" fill="#8aa0ae" opacity="0.6" />
          <path
            d="M8 -4l5 5 9-10"
            fill="none"
            stroke="#0e6a50"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </Person>

      <Person
        x={352}
        skin="#c98f66"
        hair="#2f2420"
        pants="#1d4e89"
        shoe="#f2f8fb"
        hairStyle="short"
      >
        <path d="M-46 -146c0-60 0-100 16-112h60c16 12 16 52 16 112z" fill="#6a5fb8" />
        <path d="M-18 -258l18 22 18-22z" fill="#ffffff" />
        <rect x="-64" y="-254" width="24" height="124" rx="12" fill="#6a5fb8" />
        <circle cx="-52" cy="-128" r="11" fill="#c98f66" />
        <path
          d="M44 -250l24 58-30 20"
          fill="none"
          stroke="#6a5fb8"
          strokeWidth="25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="36" cy="-174" r="11" fill="#c98f66" />
        <g transform="translate(26 -216) rotate(8)">
          <rect x="0" y="0" width="26" height="46" rx="6" fill="#0b2d42" />
          <rect x="3" y="4" width="20" height="38" rx="4" fill="#ddf5ee" />
          <rect x="6" y="9" width="14" height="6" rx="3" fill="url(#hi-brand)" />
          <rect x="6" y="19" width="14" height="6" rx="3" fill="#a9e0d2" />
          <rect x="6" y="29" width="14" height="6" rx="3" fill="#a9e0d2" />
        </g>
      </Person>
    </svg>
  );
}
