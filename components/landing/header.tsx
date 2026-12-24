import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark } from "./logo-mark";
import { PaletteButton } from "./palette-choice";
import { SignedInSwitch } from "./signed-in-switch";
import { localeLabels, locales, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

/** Основная кнопка-«таблетка», нежно-розовая. */
export const primaryButton =
  "bg-rose-btn text-white shadow-lg shadow-rose-btn/25 transition-[background-color,box-shadow,translate] duration-300 hover:bg-rose-btn-hover hover:shadow-xl hover:shadow-rose-btn/35 hover:-translate-y-0.5";

export function Logo({ lang, tone = "light" }: { lang: Locale; tone?: "light" | "dark" }) {
  const dark = tone === "dark";
  return (
    <Link href={`/${lang}`} className="group flex items-center gap-2.5" aria-label="Nasip">
      <LogoMark className="h-9 w-9 shadow-md shadow-rose/25 rounded-xl transition-transform duration-500 group-hover:scale-105 group-hover:-rotate-6" />
      <span className={`font-display text-[1.6rem] leading-none font-bold tracking-[-0.02em] ${dark ? "text-white" : "text-navy-2"}`}>
        Nasip
      </span>
    </Link>
  );
}

/**
 * Общая шапка сайта: одна и та же на главной и в кабинете. Логотип ведёт на главную,
 * в середине — разделы главной, справа — кнопки страницы (children).
 */
export function SiteHeader({ lang, dict, landing = false, children }: { lang: Locale; dict: Dictionary["nav"]; landing?: boolean; children: ReactNode }) {
  const links = [
    { hash: "#how", label: dict.how },
    { hash: "#family", label: dict.family },
    { hash: "#safety", label: dict.safety },
    { hash: "#faq", label: dict.faq },
  ];
  const linkClass = "text-sm font-semibold whitespace-nowrap text-navy/80 transition-colors hover:text-rose";

  return (
    <header className={`sticky top-0 border-b border-line bg-cream/85 backdrop-blur-xl ${landing ? "z-50" : "z-40"}`}>
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-3 px-4 sm:gap-4 sm:px-10">
        <Logo lang={lang} />

        {/* В кабинете справа больше кнопок — разделы показываем на экране пошире */}
        <nav className={`hidden items-center gap-8 standalone:hidden ${landing ? "lg:flex" : "xl:flex"}`} aria-label="Main">
          {links.map((l) =>
            landing ? (
              <a key={l.hash} href={l.hash} className={linkClass}>
                {l.label}
              </a>
            ) : (
              <Link key={l.hash} href={`/${lang}${l.hash}`} className={linkClass}>
                {l.label}
              </Link>
            ),
          )}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-3">{children}</div>
      </div>
      {landing ? <span className="scroll-progress absolute inset-x-0 bottom-0 h-[3px] bg-brand" aria-hidden="true" /> : null}
    </header>
  );
}

/** Шапка главной. Вошедшему вместо «Войти» и «Создать анкету» — «Мой кабинет». */
export function Header({ lang, dict }: { lang: Locale; dict: Dictionary["nav"] }) {
  return (
    <SiteHeader lang={lang} dict={dict} landing>
      <PaletteButton label={dict.paletteChange} />
      <nav aria-label={dict.langLabel} className="flex rounded-full border border-line bg-surface p-0.5 text-xs font-bold">
        {locales.map((l) => (
          <Link
            key={l}
            href={`/${l}`}
            hrefLang={l === "kg" ? "ky" : l}
            aria-current={l === lang ? "page" : undefined}
            className={`rounded-full px-2.5 py-1.5 transition-colors ${l === lang ? "bg-rose-btn text-white" : "text-muted hover:text-rose"}`}
          >
            {localeLabels[l]}
          </Link>
        ))}
      </nav>
      <SignedInSwitch
        user={
          <Link href={`/${lang}/cabinet`} className={`rounded-full px-3 py-2 text-xs font-bold whitespace-nowrap sm:px-5 sm:py-2.5 sm:text-sm ${primaryButton}`}>
            {/* На телефоне рядом логотип и язык — помещается только короткая подпись */}
            <span className="sm:hidden">{dict.cabinetShort}</span>
            <span className="hidden sm:inline">{dict.cabinet}</span>
          </Link>
        }
        guest={
          <>
            <Link
              href={`/${lang}/login`}
              className="rounded-full border-2 border-line bg-surface px-4 py-1.5 text-sm font-bold whitespace-nowrap text-navy transition-colors hover:border-rose hover:text-rose sm:px-5 sm:py-2"
            >
              {dict.login}
            </Link>
            {/* На телефоне «Создать анкету» — крупной кнопкой на первом экране, в шапке не помещается */}
            <Link href={`/${lang}/register`} className={`relative hidden overflow-hidden rounded-full px-5 py-2.5 text-sm font-bold whitespace-nowrap sm:block ${primaryButton}`}>
              <span className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-shine bg-linear-to-r from-transparent via-white/50 to-transparent" />
              <span className="relative">{dict.cta}</span>
            </Link>
          </>
        }
      />
    </SiteHeader>
  );
}
