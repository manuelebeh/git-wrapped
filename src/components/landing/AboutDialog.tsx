"use client";

import { type ReactNode, useId, useRef } from "react";

// "About and privacy", out of the landing's single screen: a quiet link that opens a native
// modal dialog (Escape, focus trap and the top layer come with it). A click on the backdrop
// closes it too. Provisional look for JP (#62).
export function AboutDialog({
  title,
  closeLabel,
  children,
}: {
  title: string;
  closeLabel: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="type-text min-h-11 cursor-pointer text-sm text-white/60 underline decoration-white/20 underline-offset-4 transition-colors hover:text-white hover:decoration-white/60"
      >
        {title}
      </button>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: Escape closes a modal dialog natively */}
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
        className="m-auto w-[min(100%-3rem,34rem)] rounded-xl bg-ground p-0 text-white opacity-100 shadow-[0_40px_120px_-30px_rgb(0_0_0/0.9)] ring-1 ring-white/10 transition-opacity duration-300 backdrop:bg-black/60 backdrop:backdrop-blur-sm starting:open:opacity-0 motion-reduce:transition-none"
      >
        <div className="type-text flex flex-col gap-4 p-8 text-white/70">
          <div className="flex items-start justify-between gap-6">
            <h2 id={titleId} className="type-display text-xl text-white">
              {title}
            </h2>
            <button
              type="button"
              aria-label={closeLabel}
              onClick={() => dialog.current?.close()}
              className="-mt-2 -mr-3 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              >
                <path d="M5 5l14 14M19 5L5 19" />
              </svg>
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}
