import {
  Activity,
  Baby,
  Bone,
  Brain,
  Ear,
  Eye,
  Flower2,
  HeartPulse,
  PersonStanding,
  Smile,
  Sparkles,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";

const iconBySlug: Record<string, LucideIcon> = {
  "primary-care": Stethoscope,
  dentist: Smile,
  dermatologist: Sparkles,
  gynecologist: Flower2,
  cardiologist: HeartPulse,
  ophthalmologist: Eye,
  psychiatrist: Brain,
  pediatrician: Baby,
  orthopedist: Bone,
  neurologist: Activity,
  physiotherapist: PersonStanding,
  "ent-specialist": Ear,
};

export function SpecialtyIcon({ slug, className }: { slug: string; className?: string }) {
  const Icon = iconBySlug[slug] ?? Stethoscope;
  return <Icon aria-hidden="true" className={className} />;
}
