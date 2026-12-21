"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { RecapBento } from "@/components/replay/RecapBento";
import { usePrefersReducedMotion } from "@/components/story/use-prefers-reduced-motion";
import { Link } from "@/i18n/navigation";
import type { WrappedStats } from "@/lib/stats/types";

type Side = "left" | "right";

// The details of the duel: a tile per profile. Opening one shows that person's recap cards;
// only one is open at a time.
export function VsProfiles({
  left,
  right,
  year,
}: {
  left: WrappedStats;
  right: WrappedStats;
  year: number;
}) {
  const t = useTranslations("Vs");
  const reduced = usePrefersReducedMotion();
  const id = useId();
  const [open, setOpen] = useState<Side | null>(null);
  const sides: [Side, WrappedStats][] = [
    ["left", left],
    ["right", right],
  ];
  const opened = open === "left" ? left : open === "right" ? right : null;
  const panelId = `${id}-panel`;

  return (
    <section aria-labelledby="profiles-title" className="flex flex-col gap-6">
      <div className="text-center">
        <h2
          id="profiles-title"
          className="type-text text-xs font-bold uppercase tracking-[0.22em] text-white/60"
        >
          {t("profilesTitle")}
        </h2>
        <p className="type-text mt-3 text-white/70">{t("profilesHint")}</p>
      </div>

      <div className="mx-auto grid w-full max-w-3xl gap-3 sm:grid-cols-2">
        {sides.map(([side, stats]) => {
          const active = open === side;
          return (
            <button
              key={side}
              type="button"
              aria-expanded={active}
              aria-controls={panelId}
              onClick={() => setOpen(active ? null : side)}
              className={`group flex items-center gap-4 rounded-3xl border bg-white/[0.04] p-4 text-left backdrop-blur-sm transition-colors hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-key focus-visible:outline-offset-2 ${
                active ? "border-key" : "border-white/15 hover:border-white/35"
              }`}
            >
              <Image
                src={stats.avatarUrl}
                alt=""
                width={112}
                height={112}
                className="size-14 shrink-0 rounded-2xl object-cover ring-1 ring-white/40"
              />
              <span className="min-w-0 flex-1">
                <span className="type-text block truncate text-base font-bold text-white">
                  @{stats.username}
                </span>
                <span className="type-text block text-sm text-white/60">
                  {t("profileOpen")}
                </span>
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className={`size-5 shrink-0 text-white/70 transition-transform duration-300 ${
                  active ? "rotate-180" : ""
                }`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m3.5 6 4.5 4.5L12.5 6" />
              </svg>
            </button>
          );
        })}
      </div>

      <div id={panelId}>
        <AnimatePresence mode="wait" initial={false}>
          {opened ? (
            <motion.div
              key={opened.username}
              initial={reduced ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -12 }}
              transition={{
                duration: reduced ? 0 : 0.45,
                ease: [0.25, 0.9, 0.35, 1],
              }}
              className="flex flex-col gap-6"
            >
              <RecapBento
                stats={opened}
                label={t("recapLabel", { login: opened.username })}
              />
              <Link
                href={`/${opened.username}/${year}`}
                className="type-text self-start text-sm font-bold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white"
              >
                {t("profileStory", { login: opened.username })}
              </Link>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </section>
  );
}
