import { cn } from "@/lib/utils";

const palettes = [
  "from-[#073b56] to-[#0a6a80]",
  "from-[#00675f] to-[#0b8a7a]",
  "from-[#1d4e89] to-[#2f6fb1]",
  "from-[#4a3f8f] to-[#6a5fb8]",
  "from-[#7a3b5e] to-[#a2547f]",
] as const;

function initialsOf(name: string): string {
  return name
    .replace(/^Dr\.?\s+/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

function paletteOf(name: string): string {
  let hash = 0;
  for (const character of name) {
    hash = (hash * 31 + character.charCodeAt(0)) % 997;
  }
  return palettes[hash % palettes.length] ?? palettes[0];
}

export function DoctorAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br text-lg font-semibold text-white shadow-card ring-2 ring-surface",
        paletteOf(name),
        className,
      )}
    >
      {initialsOf(name)}
    </span>
  );
}
