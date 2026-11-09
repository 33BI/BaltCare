import { Heart } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { toggleFavoriteAction } from "../actions";

type FavoriteButtonProps = {
  doctorSlug: string;
  doctorName: string;
  isSignedIn: boolean;
  isFavorite: boolean;
  returnPath: string;
};

const controlClassName =
  "inline-flex size-11 items-center justify-center rounded-full border border-line bg-surface text-navy transition-colors hover:bg-mint";

export async function FavoriteButton({
  doctorSlug,
  doctorName,
  isSignedIn,
  isFavorite,
  returnPath,
}: FavoriteButtonProps) {
  const t = await getTranslations("Favorites");

  if (!isSignedIn) {
    return (
      <Link
        href={`/login?next=${encodeURIComponent(returnPath)}`}
        aria-label={t("signInToSave", { name: doctorName })}
        className={cn(controlClassName, "heart-pop")}
      >
        <Heart aria-hidden="true" className="size-5" />
      </Link>
    );
  }

  return (
    <form action={toggleFavoriteAction}>
      <input type="hidden" name="doctorSlug" value={doctorSlug} />
      <button
        type="submit"
        aria-pressed={isFavorite}
        aria-label={
          isFavorite ? t("remove", { name: doctorName }) : t("save", { name: doctorName })
        }
        className={cn(controlClassName, "heart-pop", isFavorite && "text-danger-text")}
      >
        <Heart aria-hidden="true" className={cn("size-5", isFavorite && "fill-current")} />
      </button>
    </form>
  );
}
