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
    </div>
  );
}
