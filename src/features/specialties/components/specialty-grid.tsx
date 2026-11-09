import { Link } from "@/i18n/navigation";
import type { SpecialtySummary } from "@/features/doctors/types";
import { SpecialtyIcon } from "./specialty-icon";

export function SpecialtyGrid({ specialties }: { specialties: SpecialtySummary[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {specialties.map((specialty) => (
        <li key={specialty.slug}>
          <Link
            href={`/doctors?specialty=${specialty.slug}`}
            className="hover-lift press group flex h-full min-h-28 flex-col items-center justify-center gap-2 rounded-card border border-line bg-surface p-3 text-center text-sm font-semibold text-navy shadow-card"
          >
            <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-mint text-teal-strong transition-all duration-300 group-hover:scale-110 group-hover:bg-teal-strong group-hover:text-white">
              <SpecialtyIcon slug={specialty.slug} className="size-6" />
            </span>
            {specialty.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
