import { Link } from "@/i18n/navigation";
import type { SpecialtySummary } from "@/features/doctors/types";
import { SpecialtyIcon } from "./specialty-icon";

const tones = [
  { tile: "bg-[#e9f1fb]", icon: "text-[#2f6fb1]" },
  { tile: "bg-[#fdeee3]", icon: "text-[#c4622d]" },
  { tile: "bg-[#fdf3dc]", icon: "text-[#a8741a]" },
  { tile: "bg-[#fbe9ec]", icon: "text-[#b83a55]" },
  { tile: "bg-[#e3f4ec]", icon: "text-[#1c8a5a]" },
  { tile: "bg-[#fde8ea]", icon: "text-[#c0392b]" },
  { tile: "bg-[#eeeaf9]", icon: "text-[#6a5fb8]" },
  { tile: "bg-[#e2f2fb]", icon: "text-[#1f7aa8]" },
  { tile: "bg-[#e2f5f1]", icon: "text-[#14837a]" },
] as const;

export function SpecialtyGrid({ specialties }: { specialties: SpecialtySummary[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {specialties.map((specialty, index) => {
        const tone = tones[index % tones.length] ?? tones[0];
        return (
          <li key={specialty.slug}>
            <Link
              href={`/doctors?specialty=${specialty.slug}`}
              className={`press group flex h-full min-h-28 flex-col items-center justify-center gap-2.5 rounded-2xl border border-black/[0.04] p-3 text-center text-sm font-semibold text-navy transition-shadow hover:shadow-card ${tone.tile}`}
            >
              <SpecialtyIcon
                slug={specialty.slug}
                className={`size-8 stroke-[1.6] transition-transform duration-300 group-hover:scale-110 ${tone.icon}`}
              />
              {specialty.name}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
