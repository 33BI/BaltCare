import { Clock, ExternalLink, Mail, MapPin, Navigation, Phone } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { CountryFlag } from "@/components/shared/country-flag";
import { googleMapsDirectionsUrl, googleMapsSearchUrl } from "@/lib/calendar";
import { offices, officeAddress } from "../office";

const linkClassName =
  "press inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-teal-strong hover:underline";

export async function OfficeCards() {
  const [t, countries] = await Promise.all([
    getTranslations("Contact"),
    getTranslations("Countries"),
  ]);

  return (
    <ul className="grid gap-5 md:grid-cols-3">
      {offices.map((office) => {
        const address = officeAddress(office);
        return (
          <li key={office.countryCode}>
            <article className="hover-lift flex h-full flex-col gap-4 rounded-card border border-line bg-surface p-6 shadow-card">
              <header className="flex items-center gap-3">
                <CountryFlag code={office.countryCode} className="h-5 w-7" />
                <div>
                  <h3 className="text-lg font-semibold text-navy">
                    {t("officeIn", { city: office.city })}
                  </h3>
                  <p className="text-sm text-ink-muted">{countries(office.countryCode)}</p>
                </div>
              </header>
              <address className="flex items-start gap-3 text-ink not-italic">
                <MapPin aria-hidden="true" className="mt-1 size-5 shrink-0 text-teal-strong" />
                <span>
                  {office.street}
                  <br />
                  {office.postalCode} {office.city}
                </span>
              </address>
              <p className="flex items-center gap-3 text-ink">
                <Clock aria-hidden="true" className="size-5 shrink-0 text-teal-strong" />
                {t("hoursValue", { hours: office.hours })}
              </p>
              <a href={`tel:${office.phone.replace(/\s/g, "")}`} className={linkClassName}>
                <Phone aria-hidden="true" className="size-5" />
                {office.phone}
              </a>
              <a href={`mailto:${office.email}`} className={linkClassName}>
                <Mail aria-hidden="true" className="size-5" />
                {office.email}
              </a>
              <div className="mt-auto flex flex-wrap gap-x-5 border-t border-line pt-3">
                <a
                  href={googleMapsSearchUrl(address)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClassName}
                >
                  {t("openMap")}
                  <ExternalLink aria-hidden="true" className="size-3.5" />
                </a>
                <a
                  href={googleMapsDirectionsUrl(address)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClassName}
                >
                  <Navigation aria-hidden="true" className="size-4" />
                  {t("directions")}
                </a>
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
