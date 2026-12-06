"use client";

import { useTranslations } from "next-intl";
import { type FormEvent, useId, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { isValidUsername, normalizeUsername } from "@/lib/username";

// The landing form (US-01): a GitHub login and a year, current year first. The Wrapped
// route checks the rest (unknown user, year before the account). Provisional look (#62).
export function WrappedForm({ years }: { years: number[] }) {
  const t = useTranslations("Home");
  const router = useRouter();
  const id = useId();
  const [invalid, setInvalid] = useState(false);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const login = normalizeUsername(String(form.get("username") ?? ""));
    if (!isValidUsername(login)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    router.push(`/${login}/${form.get("year")}`);
  }

  const field =
    "type-text rounded-full border-2 border-key bg-transparent px-5 py-3 text-lg text-white outline-none focus-visible:ring-4 focus-visible:ring-key/40";

  return (
    <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-username`} className="type-text font-bold">
          {t("usernameLabel")}
        </label>
        <input
          id={`${id}-username`}
          name="username"
          required
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          placeholder={t("usernamePlaceholder")}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? `${id}-error` : undefined}
          onChange={() => setInvalid(false)}
          className={field}
        />
        <p
          id={`${id}-error`}
          aria-live="polite"
          className="type-text text-sm text-key"
        >
          {invalid ? t("invalidUsername") : ""}
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-year`} className="type-text font-bold">
          {t("yearLabel")}
        </label>
        <select
          id={`${id}-year`}
          name="year"
          defaultValue={years[0]}
          className={field}
        >
          {years.map((year) => (
            <option key={year} value={year} className="bg-ground">
              {year}
            </option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        className="type-text mt-2 rounded-full bg-key px-6 py-3 text-lg font-bold text-ground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-key/40"
      >
        {t("submit")}
      </button>
    </form>
  );
}
