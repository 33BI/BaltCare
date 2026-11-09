import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { countryCodes } from "@/lib/countries";
import { LogoMark } from "./logo-mark";

const linkClassName =
  "inline-flex min-h-10 items-center text-sm text-white/85 transition-colors hover:text-white hover:underline";

export async function SiteFooter() {
  const [footer, countries, brand] = await Promise.all([
    getTranslations("Footer"),
    getTranslations("Countries"),
    getTranslations("Brand"),
  ]);

  return (
    <footer className="gradient-brand relative mt-8 overflow-hidden text-white">
      <svg
        aria-hidden="true"
        viewBox="0 0 400 400"
        className="pointer-events-none absolute -right-24 -bottom-24 size-96 opacity-10"
      >
        <circle cx="200" cy="200" r="190" fill="none" stroke="#ddf5ee" strokeWidth="2" />
        <circle cx="200" cy="200" r="120" fill="none" stroke="#ddf5ee" strokeWidth="2" />
        <path
          d="M200 140v120M140 200h120"
          stroke="#ffffff"
          strokeWidth="16"
          strokeLinecap="round"
        />
      </svg>
      <div className="relative mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3 lg:grid-cols-[1.7fr_1fr_1fr_1fr_1fr] lg:gap-8 lg:px-8">
        <div className="space-y-3 md:col-span-3 lg:col-span-1">
          <Link
            href="/"
            aria-label={brand("name")}
            className="press inline-flex items-center gap-3 text-xl font-semibold"
          >
            <LogoMark className="size-10" />
            {brand("name")}
          </Link>
          <p className="text-sm text-white/80">{brand("tagline")}</p>
          <p className="max-w-prose pt-2 text-sm text-white/80">{footer("disclaimer")}</p>
          <p className="text-sm font-semibold text-on-dark">{footer("emergency")}</p>
        </div>

        <nav aria-labelledby="footer-explore" className="space-y-2">
          <h2
            id="footer-explore"
            className="text-sm font-semibold tracking-wide text-on-dark uppercase"
          >
            {footer("explore")}
          </h2>
          <ul>
            <li>
              <Link href="/doctors" className={linkClassName}>
                {footer("browse")}
              </Link>
            </li>
            <li>
              <Link href="/specialties" className={linkClassName}>
                {footer("areas")}
              </Link>
            </li>
            <li>
              <Link href="/near-you" className={linkClassName}>
                {footer("nearYou")}
              </Link>
            </li>
            <li>
              <Link href="/clinics" className={linkClassName}>
                {footer("clinicDirectory")}
              </Link>
            </li>
            <li>
              <Link href="/faq" className={linkClassName}>
                {footer("help")}
              </Link>
            </li>
            <li>
              <Link href="/careers" className={linkClassName}>
                {footer("careers")}
              </Link>
            </li>
            <li>
              <Link href="/contact" className={linkClassName}>
                {footer("contactLink")}
              </Link>
            </li>
            <li>
              <Link href="/#how-heading" className={linkClassName}>
                {footer("steps")}
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-labelledby="footer-patients" className="space-y-2">
          <h2
            id="footer-patients"
            className="text-sm font-semibold tracking-wide text-on-dark uppercase"
          >
            {footer("patients")}
          </h2>
          <ul>
            <li>
              <Link href="/register" className={linkClassName}>
                {footer("register")}
              </Link>
            </li>
            <li>
              <Link href="/login" className={linkClassName}>
                {footer("login")}
              </Link>
            </li>
            <li>
              <Link href="/account/appointments" className={linkClassName}>
                {footer("bookings")}
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-labelledby="footer-clinics" className="space-y-2">
          <h2
            id="footer-clinics"
            className="text-sm font-semibold tracking-wide text-on-dark uppercase"
          >
            {footer("forClinics")}
          </h2>
          <ul>
            <li>
              <Link href="/for-professionals" className={linkClassName}>
                {footer("partnerInfo")}
              </Link>
            </li>
            <li>
              <Link href="/login" className={linkClassName}>
                {footer("clinicLogin")}
              </Link>
            </li>
          </ul>
        </nav>

        <div className="space-y-2">
          <h2 className="text-sm font-semibold tracking-wide text-on-dark uppercase">
            {countries("heading")}
          </h2>
          <ul className="text-sm text-white/85">
            {countryCodes.map((code) => (
              <li key={code} className="flex min-h-10 items-center">
                {countries(code)}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/15">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 text-xs text-white/75 sm:px-6 lg:px-8">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{footer("rights", { year: new Date().getFullYear() })}</span>
            <span aria-hidden="true" className="hidden h-3 w-px bg-white/30 sm:inline-block" />
            <span>{footer("madeIn")}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
