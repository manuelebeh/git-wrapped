import type { ReactNode } from "react";

// Shared layout of the error pages (US-01): a heading, a message and one action.
export function ErrorPage({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action: ReactNode;
}) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="type-display text-3xl text-white">{title}</h1>
      {children ? <p className="max-w-prose">{children}</p> : null}
      <div className="underline underline-offset-4">{action}</div>
    </main>
  );
}
