import { Link } from "@/i18n/navigation";
import type { SpecialtySummary } from "@/features/doctors/types";
import { SpecialtyIcon } from "./specialty-icon";

const tones = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

export function SpecialtyGrid({ specialties }: { specialties: SpecialtySummary[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {specialties.map((specialty, index) => {
        const tone = tones[index % tones.length] ?? 0;
        return (
          <li key={specialty.slug}>
            <Link
              href={`/doctors?specialty=${specialty.slug}`}
              className={`press group flex h-full min-h-28 flex-col items-center justify-center gap-2.5 rounded-2xl border border-black/[0.04] p-3 text-center text-sm font-semibold text-navy transition-shadow hover:shadow-pop tone-${tone}`}
            >
              <SpecialtyIcon
                slug={specialty.slug}
                className="size-8 stroke-[1.6] text-(--tone-fg) transition-transform duration-300 group-hover:scale-110"
              />
              {specialty.name}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
