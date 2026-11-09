import { BadgeCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";

type ProviderBadgesProps = {
  isVerified: boolean;
  isDemo: boolean;
};

export async function ProviderBadges({ isVerified, isDemo }: ProviderBadgesProps) {
  const t = await getTranslations("Common");

  return (
    <>
      {isVerified ? (
        <Badge tone="success">
          <BadgeCheck aria-hidden="true" className="size-3.5" />
          {t("verified")}
        </Badge>
      ) : null}
      {isDemo ? <Badge tone="warning">{t("demoBadge")}</Badge> : null}
    </>
  );
}
