"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { hasWebGL } from "../three/Universe3D";
import { InlineScript } from "./InlineScript";
import { Logo } from "./Logo";
import { endSplash, SEEN_KEY, seenThisVisit, splashDone } from "./splash-state";

// The landing's opening (docs/design.md §12). The logo appears in 3D out of a blur, in its
// colours, settles in the middle of the screen and turns white there, then turns into the flat white mark,
// which flies to its place in the header, and the title comes in. While this is mounted,
// `data-splash` holds back the landing's entrance (globals.css, .logo-splash), from the server
// HTML on.

const LogoScene = dynamic(() => import("./LogoScene"), { ssr: false });

/** How long the 3D logo may take to settle before the page shows anyway, in ms. */
const PATIENCE = 8000;
/** The swap from the 3D logo to the flat one, then the flight to the header, in ms. */
const SWAP = 200;
const FLIGHT = 600;

// Marks the page before its first paint, so a later load of the visit shows it at once.
const SKIP_IF_SEEN = `try{if(sessionStorage.getItem("${SEEN_KEY}")!==null)document.documentElement.dataset.logoSeen=""}catch{}`;

export function LogoSplash() {
  const [done, setDone] = useState(splashDone);
  const [width, setWidth] = useState(0);
  const [settled, setSettled] = useState(false);
  const flight = useRef<HTMLDivElement>(null);

  const finish = useCallback(() => {
    setDone(true);
    endSplash();
  }, []);
  const settle = useCallback(() => setSettled(true), []);

  useEffect(() => {
    if (done) return;
    // Zero width: the splash is not displayed (reduced motion, or an old browser).
    const box = flight.current?.getBoundingClientRect();
    if (!box?.width || seenThisVisit() || !hasWebGL()) return finish();
    setWidth(box.width);
    const patience = window.setTimeout(finish, PATIENCE);
    // Anyone who starts to use the page has seen enough.
    window.addEventListener("pointerdown", finish);
    window.addEventListener("keydown", finish);
    return () => {
      window.clearTimeout(patience);
      window.removeEventListener("pointerdown", finish);
      window.removeEventListener("keydown", finish);
    };
  }, [done, finish]);

  useEffect(() => {
    const mover = flight.current;
    const slot = document.querySelector("[data-logo-slot]");
    if (!settled || done) return;
    if (!mover || !slot) return finish();
    const from = mover.getBoundingClientRect();
    const to = slot.getBoundingClientRect();
    const x = to.left + to.width / 2 - (from.left + from.width / 2);
    const y = to.top + to.height / 2 - (from.top + from.height / 2);
    const animation = mover.animate(
      [
        { transform: "none" },
        {
          transform: `translate(${x}px, ${y}px) scale(${to.width / from.width})`,
        },
      ],
      {
        delay: SWAP,
        duration: FLIGHT,
        easing: "cubic-bezier(0.6, 0, 0.2, 1)",
        fill: "forwards",
      },
    );
    // A cancelled animation rejects: the cleanup below, nothing to report.
    animation.finished.then(finish, () => {});
    return () => animation.cancel();
  }, [settled, done, finish]);

  if (done) return null;
  return (
    <>
      <InlineScript html={SKIP_IF_SEEN} />
      <div
        data-splash=""
        // Once the script runs it releases the page itself: the CSS safety net steps aside.
        data-live={width ? "" : undefined}
        aria-hidden="true"
        className="logo-splash pointer-events-none fixed inset-0 z-50 items-center justify-center"
      >
        {width ? (
          <div
            className={`absolute inset-0 transition-opacity duration-200 ${settled ? "opacity-0" : ""}`}
          >
            <LogoScene width={width} onSettled={settle} />
          </div>
        ) : null}
        {/* The flat logo waits, unseen, where the 3D one comes to rest, then flies. */}
        <div
          ref={flight}
          className={`w-[min(42vw,12rem)] transition-opacity duration-200 ${settled ? "" : "opacity-0"}`}
        >
          <Logo className="block w-full" />
        </div>
      </div>
    </>
  );
}
