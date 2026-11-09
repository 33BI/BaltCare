import type { CSSProperties } from "react";

function delay(value: number): CSSProperties {
  return { "--delay": `${value}ms` } as CSSProperties;
}

export function Wallpaper() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-linear-to-br from-[#eef8f6] via-sky to-[#e8f1f7]" />
      <div
        className="anim-drift absolute -top-40 -left-32 size-[34rem] rounded-full bg-[radial-gradient(circle,rgb(0_143_134/0.2),transparent_68%)] will-change-transform"
        style={delay(0)}
      />
      <div
        className="anim-drift absolute top-1/4 -right-40 size-[38rem] rounded-full bg-[radial-gradient(circle,rgb(7_59_86/0.14),transparent_68%)] will-change-transform"
        style={delay(4000)}
      />
      <div
        className="anim-drift absolute -bottom-48 left-1/4 size-[32rem] rounded-full bg-[radial-gradient(circle,rgb(169_224_210/0.7),transparent_68%)] will-change-transform"
        style={delay(8000)}
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgb(7_59_86/0.06)_1px,transparent_0)] bg-[length:28px_28px]" />
    </div>
  );
}
