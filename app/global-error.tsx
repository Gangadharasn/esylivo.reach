"use client";

// Last-resort error screen when even the root layout fails. Must render its own <html>.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, background: "#f6f7fb" }}>
        <div style={{ textAlign: "center", padding: 24 }}>
          <h1 style={{ fontSize: 24, margin: 0, color: "#0f172a" }}>Something went wrong</h1>
          <p style={{ color: "#64748b" }}>Please try again in a moment.</p>
          <button
            onClick={reset}
            style={{ marginTop: 12, padding: "10px 18px", borderRadius: 12, border: 0, background: "#ea580c", color: "#fff", fontWeight: 600, cursor: "pointer" }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
