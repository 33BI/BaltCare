const cardShadow = { filter: "drop-shadow(0 8px 14px rgb(7 59 86 / 0.16))" } as const;

function Pin({ x, y, delay }: { x: number; y: number; delay: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="pin-drop" style={{ "--delay": `${delay}ms` } as React.CSSProperties}>
        <path
          d="M0 0c-9 0-16 7-16 16 0 12 16 28 16 28s16-16 16-28C16 7 9 0 0 0z"
          fill="#073b56"
          transform="translate(0 -44)"
        />
        <circle cx="0" cy="-28" r="6" fill="#ffffff" />
      </g>
    </g>
  );
}

function Star({ x, y }: { x: number; y: number }) {
  return (
    <path
      transform={`translate(${x} ${y})`}
      d="M0-6l1.8 3.8 4.2.5-3.1 2.9.8 4.1L0 3.1l-3.7 2.2.8-4.1L-6-1.7l4.2-.5z"
      fill="#f5b400"
    />
  );
}

export function HeroIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 520 560" aria-hidden="true" focusable="false" className={className}>
      <g stroke="#ffffff" strokeWidth="5" strokeLinejoin="round" fill="#c6e7e0">
        <path d="M150 52l58-22 86 8 70 26 8 48-42 40-72 10-62-22-34-40z" />
        <path d="M116 200l70-16 74 6 76-10 48 30-8 52-62 42-80-10-64-10-36-38z" />
        <path d="M128 330l76-10 76 8 52 30-8 62-60 46-86 4-52-40-20-52z" />
      </g>
      <circle cx="120" cy="110" r="14" fill="#c6e7e0" stroke="#ffffff" strokeWidth="4" />
      <circle cx="96" cy="150" r="9" fill="#c6e7e0" stroke="#ffffff" strokeWidth="4" />

      <g stroke="#073b56" strokeOpacity="0.18" strokeWidth="1.5" strokeDasharray="3 6" fill="none">
        <path d="M244 118C270 150 250 170 228 224" />
        <path d="M228 238C262 268 258 300 244 360" />
      </g>

      <Pin x={262} y={128} delay={500} />
      <Pin x={230} y={248} delay={750} />
      <Pin x={246} y={378} delay={1000} />

      {(
        [
          { code: "EE", x: 296, y: 86, label: "EE" },
          { code: "LV", x: 268, y: 206, label: "LV" },
          { code: "LT", x: 284, y: 336, label: "LT" },
        ] as const
      ).map((item) => (
        <g key={item.code} transform={`translate(${item.x} ${item.y})`}>
          <rect width="70" height="30" rx="15" fill="#ffffff" style={cardShadow} />
          <svg x="10" y="8" width="24" height="16" viewBox="0 0 36 24">
            {item.code === "EE" ? (
              <>
                <rect width="36" height="8" fill="#0072ce" />
                <rect y="8" width="36" height="8" fill="#111111" />
                <rect
                  y="16"
                  width="36"
                  height="8"
                  fill="#ffffff"
                  stroke="#d5dde3"
                  strokeWidth="0.5"
                />
              </>
            ) : null}
            {item.code === "LV" ? (
              <>
                <rect width="36" height="9.6" fill="#9e3039" />
                <rect y="9.6" width="36" height="4.8" fill="#ffffff" />
                <rect y="14.4" width="36" height="9.6" fill="#9e3039" />
              </>
            ) : null}
            {item.code === "LT" ? (
              <>
                <rect width="36" height="8" fill="#fdb913" />
                <rect y="8" width="36" height="8" fill="#006a44" />
                <rect y="16" width="36" height="8" fill="#c1272d" />
              </>
            ) : null}
          </svg>
          <text x="42" y="20" fontSize="12" fontWeight="700" fill="#073b56">
            {item.label}
          </text>
        </g>
      ))}

      <g style={cardShadow}>
        <rect x="40" y="430" width="440" height="112" rx="22" fill="#ffffff" />
        <rect x="62" y="452" width="68" height="68" rx="16" fill="#073b56" />
        <circle cx="96" cy="473" r="13" fill="#ddf5ee" />
        <path d="M72 514c0-14 10-22 24-22s24 8 24 22z" fill="#ddf5ee" />
        <rect x="148" y="456" width="130" height="12" rx="6" fill="#073b56" opacity="0.9" />
        <circle cx="288" cy="462" r="8" fill="#1a73e8" />
        <path
          d="M284 462l3 3 5-6"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="148" y="478" width="96" height="9" rx="4.5" fill="#8aa0ae" opacity="0.55" />
        <Star x={154} y={506} />
        <Star x={168} y={506} />
        <Star x={182} y={506} />
        <Star x={196} y={506} />
        <Star x={210} y={506} />
        <rect x="224" y="500" width="48" height="9" rx="4.5" fill="#8aa0ae" opacity="0.45" />
        <rect x="378" y="456" width="82" height="14" rx="7" fill="#073b56" opacity="0.9" />
        <rect x="392" y="480" width="68" height="8" rx="4" fill="#8aa0ae" opacity="0.5" />
        <rect x="148" y="520" width="52" height="16" rx="8" fill="#e2f3ef" />
        <rect x="206" y="520" width="52" height="16" rx="8" fill="#eaf1f6" />
      </g>
    </svg>
  );
}
