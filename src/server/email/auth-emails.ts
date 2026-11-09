import { createTranslator } from "next-intl";
import type en from "../../../messages/en.json";
import { isLocale, defaultLocale, type Locale } from "@/i18n/routing";
import { sendEmail } from "./mailer";

type AuthEmailKind = "verify" | "reset";

type AuthEmailInput = {
  kind: AuthEmailKind;
  to: string;
  name: string;
  url: string;
  preferredLanguage: string;
};

async function loadMessages(locale: Locale) {
  const loaded = (await import(`../../../messages/${locale}.json`)) as { default: typeof en };
  return loaded.default;
}

export async function sendAuthEmail(input: AuthEmailInput): Promise<void> {
  const locale = isLocale(input.preferredLanguage) ? input.preferredLanguage : defaultLocale;
  const t = createTranslator({
    locale,
    messages: await loadMessages(locale),
    namespace: `Email.${input.kind}`,
  });

  await sendEmail({
    to: input.to,
    subject: t("subject"),
    text: [t("greeting", { name: input.name }), "", t("body"), "", input.url, "", t("ignore")].join(
      "\n",
    ),
  });
}
