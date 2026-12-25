"use client";

// Root-level error boundary when the root layout itself fails.
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          backgroundColor: "#0a0b1e",
          color: "#ffffff",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <main
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "1rem",
            padding: "1.5rem",
            textAlign: "center",
          }}
        >
          <h1 style={{ fontSize: "1.875rem", margin: 0 }}>
            Something went wrong
          </h1>
          <p style={{ maxWidth: "65ch", margin: 0, opacity: 0.8 }}>
            We could not load Git Wrapped right now. Give it another go in a
            moment.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              cursor: "pointer",
              background: "transparent",
              border: 0,
              color: "#ffffff",
              font: "inherit",
              textDecoration: "underline",
              textUnderlineOffset: "4px",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
