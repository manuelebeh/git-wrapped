"use client";

import { useEffect, useId, useRef, useState } from "react";

// A small menu of language links, opening upwards from the footer. Escape or a click
// outside closes it; each entry is a real link, so it works with the keyboard and without
// script once rendered. Provisional look for JP (#62).
export function LocaleMenu({
  label,
  current,
  options,
}: {
  /** Accessible name of the button, with the current language in it. */
  label: string;
  current: string;
  options: { locale: string; name: string; href: string }[];
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const active = options.find((option) => option.locale === current);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative -mr-3">
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className="type-text inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-3 text-sm text-white/60 transition-colors hover:bg-white/5 hover:text-white aria-expanded:bg-white/5 aria-expanded:text-white"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <circle cx="10" cy="10" r="7.5" />
          <path d="M2.5 10h15M10 2.5c2 2.2 3 4.7 3 7.5s-1 5.3-3 7.5c-2-2.2-3-4.7-3-7.5s1-5.3 3-7.5Z" />
        </svg>
        {active?.name ?? current}
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className={`size-4 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m5 12 5-5 5 5" />
        </svg>
      </button>
      <ul
        id={menuId}
        hidden={!open}
        className="type-text absolute right-0 bottom-full mb-2 min-w-44 rounded-xl bg-ground p-1.5 text-sm shadow-[0_20px_60px_-20px_rgb(0_0_0/0.9)] ring-1 ring-white/10"
      >
        {options.map((option) => {
          const selected = option.locale === current;
          return (
            <li key={option.locale}>
              <a
                href={option.href}
                hrefLang={option.locale}
                lang={option.locale}
                aria-current={selected ? "page" : undefined}
                className={`flex min-h-11 items-center justify-between gap-4 rounded-lg px-3 transition-colors ${
                  selected
                    ? "text-white"
                    : "text-white/60 hover:bg-white/5 hover:text-white"
                }`}
              >
                {option.name}
                {selected ? (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    className="size-4 text-key"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m3.5 8.5 3 3 6-7" />
                  </svg>
                ) : null}
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
