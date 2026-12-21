"use client";

import { useTranslations } from "next-intl";
import { type FormEvent, useId, useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { isValidUsername, normalizeUsername } from "@/lib/username";

type Field = "left" | "right";
/** What is wrong, and the field it is about (the one that gets focus and aria-invalid). */
type FieldError = { kind: "invalid" | "same"; field: Field } | null;

const PILL =
  "flex min-w-0 flex-1 items-center gap-1.5 rounded-full border border-white/40 bg-white/[0.04] px-5 backdrop-blur-md transition-colors hover:border-white/70 focus-within:border-key";

// The landing's head to head form: two logins and a jump to /vs/{left}/{right}.
export function HeadToHeadForm() {
  const t = useTranslations("Home");
  const router = useRouter();
  const id = useId();
  const [error, setError] = useState<FieldError>(null);
  const leftInput = useRef<HTMLInputElement>(null);
  const rightInput = useRef<HTMLInputElement>(null);
  const inputs = { left: leftInput, right: rightInput };

  function fail(next: NonNullable<FieldError>) {
    setError(next);
    inputs[next.field].current?.focus();
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const left = normalizeUsername(String(form.get("left") ?? ""));
    const right = normalizeUsername(String(form.get("right") ?? ""));
    if (!isValidUsername(left)) {
      fail({ kind: "invalid", field: "left" });
      return;
    }
    if (!isValidUsername(right)) {
      fail({ kind: "invalid", field: "right" });
      return;
    }
    if (left.toLowerCase() === right.toLowerCase()) {
      fail({ kind: "same", field: "right" });
      return;
    }
    setError(null);
    router.push(`/vs/${left}/${right}`);
  }

  const field =
    "type-text min-w-[6ch] flex-1 bg-transparent py-3 text-base text-white outline-none placeholder:text-white/35 sm:text-lg";
  const errorId = `${id}-error`;
  const message =
    error?.kind === "invalid"
      ? t("invalidUsername")
      : error?.kind === "same"
        ? t("vsSameUser")
        : "";
  const invalid = (field: Field) => ({
    "aria-invalid": error?.field === field || undefined,
    "aria-describedby": error?.field === field ? errorId : undefined,
  });

  return (
    <form onSubmit={onSubmit} noValidate className="w-full">
      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
        <div className={PILL}>
          <label
            htmlFor={`${id}-left`}
            className="type-text shrink-0 cursor-text text-xs font-bold uppercase tracking-[0.16em] text-white/60"
          >
            {t("vsYouLabel")}
            <span className="sr-only">, {t("vsUsernameHint")}</span>
          </label>
          <span
            aria-hidden="true"
            className="type-text ml-1 text-base text-white/45 sm:text-lg"
          >
            @
          </span>
          <input
            ref={inputs.left}
            id={`${id}-left`}
            name="left"
            required
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="next"
            placeholder={t("vsYouPlaceholder")}
            {...invalid("left")}
            onChange={() => setError(null)}
            className={field}
          />
        </div>
        <span
          aria-hidden="true"
          className="type-text shrink-0 text-center text-xs font-bold uppercase tracking-[0.2em] text-white/55"
        >
          {t("vsVersus")}
        </span>
        <div className={PILL}>
          <label
            htmlFor={`${id}-right`}
            className="type-text shrink-0 cursor-text text-xs font-bold uppercase tracking-[0.16em] text-white/60"
          >
            {t("vsFriendLabel")}
            <span className="sr-only">, {t("vsUsernameHint")}</span>
          </label>
          <span
            aria-hidden="true"
            className="type-text ml-1 text-base text-white/45 sm:text-lg"
          >
            @
          </span>
          <input
            ref={inputs.right}
            id={`${id}-right`}
            name="right"
            required
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            placeholder={t("vsFriendPlaceholder")}
            {...invalid("right")}
            onChange={() => setError(null)}
            className={field}
          />
        </div>
        <button
          type="submit"
          className="type-text group inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-base font-bold text-ground shadow-[0_8px_40px_-8px_var(--key)] transition hover:-translate-y-px hover:brightness-105 active:translate-y-0 active:scale-[0.98] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-key/40 sm:text-lg"
        >
          {t("vsCompare")}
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
        id={errorId}
        aria-live="polite"
        className={error ? "type-text mt-3 px-2 text-sm text-white" : undefined}
      >
        {message}
      </p>
    </form>
  );
}
