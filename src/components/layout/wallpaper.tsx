const wavePath =
  "M0 80c120-60 240-60 360 0s240 60 360 0 240-60 360 0 240 60 360 0 240-60 360 0 240 60 360 0 240-60 360 0V200H0z";

export function WaveBands() {
  return (
    <>
      {(["wave-back", "wave-mid", "wave-front"] as const).map((layer) => (
        <div key={layer} className={`wave-band ${layer}`}>
          <svg viewBox="0 0 2160 200" preserveAspectRatio="none" className="wave-svg">
            <path d={wavePath} fill="currentColor" />
          </svg>
        </div>
      ))}
    </>
  );
}

export function Wallpaper() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-sky"
    >
      <div className="absolute inset-x-0 top-0 h-[36rem] bg-linear-to-b from-white to-transparent" />
      <div className="aurora aurora-a" />
      <div className="aurora aurora-b" />
      <div className="aurora aurora-c" />
      <WaveBands />
    </div>
  );
}
