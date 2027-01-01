"use client";

import { useTranslations } from "next-intl";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { useIntro } from "@/components/intro/IntroProvider";
import { isValidUsername, normalizeUsername } from "@/lib/username";
import { selectedYear, yearsBetween } from "@/lib/year";

/** Wait after the last keystroke before asking which years the account has. */
const LOOKUP_DELAY_MS = 400;

// The landing form (US-01): a GitHub login and a year, current year first. `defaultYear` is
// selected: the current year, or in January the one that just ended (vsYear). The list holds
// only these until a valid login is typed: then the years since that account was created are
// fetched (a light query, cached) and fill the list. The Wrapped route checks the rest
// (unknown user, year before the account). Provisional look (#62).
export function WrappedForm({
  years,
  defaultYear,
}: {
  years: number[];
  defaultYear: number;
}) {
  const t = useTranslations("Home");
  const intro = useIntro();
  const id = useId();
  const [invalid, setInvalid] = useState(false);
  const current = years[0];
  const [available, setAvailable] = useState(() =>
    yearsBetween(defaultYear, current),
  );
  const [picked, setPicked] = useState<number | null>(null);
  const year = selectedYear(available, picked, defaultYear);
  const [login, setLogin] = useState("");
  // First year already asked for, by login: typing the same name again costs nothing.
  const known = useRef(new Map<string, number>());

  useEffect(() => {
    const name = normalizeUsername(login);
    if (!isValidUsername(name)) {
      setAvailable(yearsBetween(defaultYear, current));
      return;
    }
    const cached = known.current.get(name.toLowerCase());
    if (cached !== undefined) {
      setAvailable(yearsBetween(cached, current));
      return;
    }
    // The last account may be too recent for the default year: do not keep its list meanwhile.
    setAvailable((list) =>
      list.includes(defaultYear) ? list : yearsBetween(defaultYear, current),
    );
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/account/${name}`, {
          signal: controller.signal,
        });
        if (!response.ok)
          return setAvailable(yearsBetween(defaultYear, current));
        const { firstYear } = (await response.json()) as { firstYear: number };
        known.current.set(name.toLowerCase(), firstYear);
        setAvailable(yearsBetween(firstYear, current));
      } catch {
        // Offline or aborted: the list stays as it is, and the route checks the year.
      }
    }, LOOKUP_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [login, current, defaultYear]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const login = normalizeUsername(String(form.get("github") ?? ""));
    if (!isValidUsername(login)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    const chosen = String(form.get("year"));
    intro.start({ login, year: chosen, href: `/${login}/${chosen}` });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex w-full flex-col">
      <div className="flex flex-col gap-2 rounded-3xl border border-white/15 bg-white/[0.04] p-2 shadow-[0_20px_60px_-30px_rgb(0_0_0/0.8)] backdrop-blur-md transition-colors hover:border-white/30 focus-within:border-key focus-within:ring-4 focus-within:ring-key/40 sm:flex-row sm:items-center sm:rounded-full">
        <label htmlFor={`${id}-handle`} className="sr-only">
          {t("usernameLabel")}
        </label>
        <div className="flex min-w-0 flex-1 items-center gap-1 pl-5">
          <span
            aria-hidden="true"
            className="type-text shrink-0 text-lg text-white/40"
          >
            github.com/
          </span>
          <input
            id={`${id}-handle`}
            name="github"
            required
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            placeholder={t("usernamePlaceholder")}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? `${id}-error` : undefined}
            onChange={(event) => {
              setInvalid(false);
              setLogin(event.target.value);
            }}
            className="type-text min-w-[9ch] flex-1 bg-transparent py-3 text-lg text-white outline-none placeholder:text-white/30"
          />
        </div>
        <label htmlFor={`${id}-year`} className="sr-only">
          {t("yearLabel")}
        </label>
        <div className="relative sm:border-l sm:border-white/15">
          <select
            id={`${id}-year`}
            name="year"
            value={year}
            onChange={(event) => setPicked(Number(event.target.value))}
            className="type-text w-full cursor-pointer appearance-none bg-transparent py-3 pr-10 pl-5 text-lg text-white outline-none sm:w-auto"
          >
            {available.map((option) => (
              <option key={option} value={option} className="bg-ground">
                {option}
              </option>
            ))}
          </select>
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-white/60"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m5 8 5 5 5-5" />
          </svg>
        </div>
        <button
          type="submit"
          className="type-text group inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-lg font-bold text-ground shadow-[0_8px_40px_-8px_var(--key)] transition hover:-translate-y-px hover:brightness-105 active:translate-y-0 active:scale-[0.98] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-key/40"
        >
          {t("submit")}
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="size-5 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 10h12m-5-5 5 5-5 5" />
          </svg>
        </button>
      </div>
      <p
        id={`${id}-error`}
        aria-live="polite"
        className={
          invalid ? "type-text mt-4 px-5 text-sm text-white" : undefined
        }
      >
        {invalid ? t("invalidUsername") : ""}
      </p>
    </form>
  );
}
