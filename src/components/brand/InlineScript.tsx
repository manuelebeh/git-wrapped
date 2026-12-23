"use client";

// A script that runs while the HTML is parsed, before the first paint (Next's guide
// "preventing flash before hydration"). On the client it is inert, so React does not warn.
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      // biome-ignore lint/security/noDangerouslySetInnerHtml: a constant of ours, no user data
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
