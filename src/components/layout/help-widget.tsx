"use client";

import {
  CalendarCheck,
  CircleHelp,
  LocateFixed,
  Mail,
  MessageCircle,
  Phone,
  Search,
  SendHorizontal,
  X,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Popover, Tabs } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import { supportContact } from "@/features/contact/office";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type TipKey = "home" | "search" | "doctor" | "nearYou" | "account" | "default";

function tipFor(pathname: string): TipKey {
  if (pathname === "/") return "home";
  if (pathname.startsWith("/doctors/")) return "doctor";
  if (pathname.startsWith("/doctors")) return "search";
  if (pathname.startsWith("/near-you")) return "nearYou";
  if (pathname.startsWith("/account")) return "account";
  return "default";
}

const guides: ReadonlyArray<{ key: "find" | "book" | "near"; href: string; icon: LucideIcon }> = [
  { key: "find", href: "/doctors", icon: Search },
  { key: "book", href: "/faq", icon: CalendarCheck },
  { key: "near", href: "/near-you", icon: LocateFixed },
];

const questionKeys = [
  "book",
  "cancel",
  "account",
  "reminders",
  "payment",
  "privacy",
  "demo",
  "reviews",
] as const;

type QuestionKey = (typeof questionKeys)[number];

type ChatMessage = { id: number; from: "bot" | "user"; text: string; escalate?: boolean };

function tokens(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 3);
}

export function HelpWidget({ variant = "floating" }: { variant?: "floating" | "tab" }) {
  const t = useTranslations("Help");
  const faq = useTranslations("Faq");
  const pathname = usePathname();
  const tip = tipFor(pathname);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const counter = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  if (pathname.startsWith("/admin") || pathname.startsWith("/clinic/")) {
    return null;
  }

  function push(entries: Array<Omit<ChatMessage, "id">>) {
    setMessages((current) => [
      ...current,
      ...entries.map((entry) => ({ ...entry, id: (counter.current += 1) })),
    ]);
  }

  function askKey(key: QuestionKey) {
    push([
      { from: "user", text: faq(`items.${key}.question`) },
      { from: "bot", text: faq(`items.${key}.answer`) },
    ]);
  }

  function askFree(text: string) {
    const words = new Set(tokens(text));
    let best: { key: QuestionKey; score: number } | null = null;
    for (const key of questionKeys) {
      const haystack = tokens(`${faq(`items.${key}.question`)} ${faq(`items.${key}.answer`)}`);
      const score = haystack.filter((word) => words.has(word)).length;
      if (score > 0 && (!best || score > best.score)) {
        best = { key, score };
      }
    }
    if (best) {
      push([
        { from: "user", text },
        { from: "bot", text: faq(`items.${best.key}.answer`) },
      ]);
    } else {
      push([
        { from: "user", text },
        { from: "bot", text: t("chat.noAnswer"), escalate: true },
      ]);
    }
  }

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={t("open")}
          className={
            variant === "tab"
              ? "press flex min-h-16 w-full flex-col items-center justify-center gap-1 text-xs font-semibold text-ink-muted transition-colors hover:text-navy"
              : "press fixed right-6 bottom-24 z-40 hidden size-12 items-center justify-center rounded-full border border-line bg-surface text-navy shadow-pop transition-colors hover:bg-mint lg:inline-flex"
          }
        >
          <CircleHelp
            aria-hidden="true"
            className={variant === "tab" ? "size-6 stroke-[1.7]" : "size-5 text-teal-strong"}
          />
          <span className={variant === "tab" ? "" : "sr-only"}>{t("button")}</span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          align="end"
          sideOffset={10}
          collisionPadding={16}
          className="menu-pop z-50 flex max-h-[min(36rem,calc(100dvh-7rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-pop"
        >
          <div className="flex items-start justify-between gap-3 border-b border-line p-4">
            <h2 className="text-lg font-semibold text-navy">{t("title")}</h2>
            <Popover.Close
              aria-label={t("close")}
              className="press -m-2 inline-flex size-11 items-center justify-center rounded-full text-ink-muted hover:bg-mint"
            >
              <X aria-hidden="true" className="size-4" />
            </Popover.Close>
          </div>

          <Tabs.Root defaultValue="guide" className="flex min-h-0 flex-1 flex-col">
            <Tabs.List aria-label={t("title")} className="grid grid-cols-2 gap-1 p-2">
              {(["guide", "chat"] as const).map((value) => (
                <Tabs.Trigger
                  key={value}
                  value={value}
                  className="press inline-flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-ink-muted transition-colors data-[state=active]:bg-brand data-[state=active]:text-white"
                >
                  {value === "chat" ? (
                    <MessageCircle aria-hidden="true" className="size-4" />
                  ) : (
                    <CircleHelp aria-hidden="true" className="size-4" />
                  )}
                  {t(`tabs.${value}`)}
                </Tabs.Trigger>
              ))}
            </Tabs.List>

            <Tabs.Content value="guide" className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
              <p className="rounded-xl bg-mint p-3 text-sm text-navy">{t(`tips.${tip}`)}</p>
              <ul className="space-y-1">
                {guides.map(({ key, href, icon: Icon }) => (
                  <li key={key}>
                    <Popover.Close asChild>
                      <Link
                        href={href}
                        className="press flex min-h-12 items-center gap-3 rounded-xl px-2 text-navy transition-colors hover:bg-mint"
                      >
                        <span className="inline-flex size-9 items-center justify-center rounded-lg bg-mint text-teal-strong">
                          <Icon aria-hidden="true" className="size-5" />
                        </span>
                        <span className="text-sm">
                          <span className="block font-semibold">{t(`guides.${key}.title`)}</span>
                          <span className="block text-ink-muted">{t(`guides.${key}.text`)}</span>
                        </span>
                      </Link>
                    </Popover.Close>
                  </li>
                ))}
              </ul>
              <Popover.Close asChild>
                <Link
                  href="/faq"
                  className="inline-flex min-h-11 items-center text-sm font-semibold text-teal-strong hover:underline"
                >
                  {t("allHelp")}
                </Link>
              </Popover.Close>
            </Tabs.Content>

            <Tabs.Content value="chat" className="flex min-h-0 flex-1 flex-col">
              <div
                role="log"
                aria-live="polite"
                aria-label={t("chat.log")}
                className="min-h-40 flex-1 space-y-3 overflow-y-auto p-4"
              >
                <p className="rounded-xl bg-mint p-3 text-sm text-navy">{t("chat.greeting")}</p>
                <p className="text-xs text-ink-muted">{t("chat.notice")}</p>
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      "flex",
                      message.from === "user" ? "justify-end" : "justify-start",
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[85%] space-y-2 rounded-2xl px-3 py-2 text-sm",
                        message.from === "user" ? "bg-brand text-white" : "bg-sky text-ink",
                      )}
                    >
                      <p className="max-w-none">{message.text}</p>
                      {message.escalate ? (
                        <Popover.Close asChild>
                          <Link
                            href="/contact"
                            className="inline-flex min-h-11 items-center font-semibold text-teal-strong hover:underline"
                          >
                            {t("chat.contactPage")}
                          </Link>
                        </Popover.Close>
                      ) : null}
                    </div>
                  </div>
                ))}
                <div ref={endRef} />
              </div>

              <div className="space-y-3 border-t border-line p-3">
                <ul className="flex gap-2 overflow-x-auto pb-1" aria-label={t("chat.suggestions")}>
                  {questionKeys.map((key) => (
                    <li key={key} className="shrink-0">
                      <button
                        type="button"
                        onClick={() => askKey(key)}
                        className="press inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-3 text-xs font-semibold text-navy transition-colors hover:bg-mint"
                      >
                        {faq(`items.${key}.question`)}
                      </button>
                    </li>
                  ))}
                </ul>
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    const value = draft.trim();
                    if (value !== "") {
                      askFree(value.slice(0, 200));
                      setDraft("");
                    }
                  }}
                  className="flex gap-2"
                >
                  <label htmlFor="help-chat-input" className="sr-only">
                    {t("chat.placeholder")}
                  </label>
                  <input
                    id="help-chat-input"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    maxLength={200}
                    autoComplete="off"
                    placeholder={t("chat.placeholder")}
                    className="min-h-11 min-w-0 flex-1 rounded-control border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-muted"
                  />
                  <button
                    type="submit"
                    aria-label={t("chat.send")}
                    className="press inline-flex size-11 shrink-0 items-center justify-center rounded-control bg-brand text-white hover:bg-brand-hover"
                  >
                    <SendHorizontal aria-hidden="true" className="size-5" />
                  </button>
                </form>
                <div>
                  <p className="mb-1 text-xs font-semibold text-ink-muted">{t("chat.talkTitle")}</p>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={`mailto:${supportContact.email}`}
                      className="press inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-3 text-xs font-semibold text-navy hover:bg-mint"
                    >
                      <Mail aria-hidden="true" className="size-4" />
                      {t("chat.email")}
                    </a>
                    <a
                      href={`tel:${supportContact.phone.replace(/\s/g, "")}`}
                      className="press inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-3 text-xs font-semibold text-navy hover:bg-mint"
                    >
                      <Phone aria-hidden="true" className="size-4" />
                      {t("chat.call")}
                    </a>
                  </div>
                </div>
              </div>
            </Tabs.Content>
          </Tabs.Root>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
