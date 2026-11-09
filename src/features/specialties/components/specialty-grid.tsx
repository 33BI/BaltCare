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
            className="flex h-full min-h-28 flex-col items-center justify-center gap-2 rounded-card border border-line bg-surface p-3 text-center text-sm font-semibold text-navy shadow-card transition-colors hover:bg-mint"
          >
            <span className="inline-flex size-11 items-center justify-center rounded-full bg-mint text-teal-strong">
              <SpecialtyIcon slug={specialty.slug} className="size-6" />
            </span>
            {specialty.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
