export function Wallpaper() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[#f4f8fb]" />
      <div className="absolute inset-x-0 top-0 h-[28rem] bg-[radial-gradient(ellipse_at_50%_-10%,rgb(0_143_134/0.07),transparent_70%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgb(7_59_86/0.05)_1px,transparent_0)] bg-[length:28px_28px]" />
    </div>
  );
}
