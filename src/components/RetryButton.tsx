"use client";

import { useRouter } from "next/navigation";

/** Forces a fresh server render for the current route instead of reusing the Router Cache. */
export function RetryButton({ label }: { label: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.refresh()}
      className="cursor-pointer"
    >
      {label}
    </button>
  );
}
