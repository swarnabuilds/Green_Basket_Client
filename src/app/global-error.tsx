"use client";

import type { CSSProperties } from "react";
import Link from "next/link";

const pageStyle: CSSProperties = {
  minHeight: "100vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "48px 20px",
  background:
    "radial-gradient(circle at 15% 10%, rgba(190, 242, 100, 0.28), transparent 42%), radial-gradient(circle at 85% 20%, rgba(16, 185, 129, 0.22), transparent 45%), linear-gradient(160deg, #f8fdf4 0%, #eefaf1 55%, #e2f7ea 100%)",
  color: "#0c3b2e",
  fontFamily:
    'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
};

const cardStyle: CSSProperties = {
  position: "relative",
  overflow: "hidden",
  width: "100%",
  maxWidth: 560,
  textAlign: "center",
  padding: "48px 28px",
  borderRadius: 40,
  border: "1px solid rgba(244, 63, 94, 0.22)",
  background: "rgba(255, 255, 255, 0.86)",
  boxShadow: "0 28px 70px rgba(6, 78, 59, 0.12)",
  backdropFilter: "blur(18px)",
};

const iconStyle: CSSProperties = {
  width: 76,
  height: 76,
  margin: "0 auto",
  display: "grid",
  placeItems: "center",
  borderRadius: 26,
  background: "linear-gradient(135deg, #f43f5e, #fb923c)",
  color: "#ffffff",
  fontSize: 34,
  fontWeight: 800,
  boxShadow: "0 18px 38px rgba(244, 63, 94, 0.28)",
};

const primaryButtonStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  height: 48,
  padding: "0 26px",
  borderRadius: 999,
  border: "none",
  background: "#0c3b2e",
  color: "#ffffff",
  fontSize: 14,
  fontWeight: 700,
  textDecoration: "none",
  cursor: "pointer",
  boxShadow: "0 14px 30px rgba(6, 78, 59, 0.18)",
};

const secondaryButtonStyle: CSSProperties = {
  ...primaryButtonStyle,
  background: "#ffffff",
  color: "#0c3b2e",
  border: "1px solid rgba(12, 59, 46, 0.14)",
  boxShadow: "0 8px 18px rgba(6, 78, 59, 0.06)",
};

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>
        <style>{`
          @keyframes gb-bob {
            0%, 100% { transform: translateY(0) rotate(-2deg); }
            50% { transform: translateY(-7px) rotate(2deg); }
          }
          @keyframes gb-pulse {
            0%, 100% { opacity: 0.55; transform: scale(1); }
            50% { opacity: 0.9; transform: scale(1.08); }
          }
          .gb-global-icon { animation: gb-bob 4.2s ease-in-out infinite; }
          .gb-global-glow { animation: gb-pulse 5s ease-in-out infinite; }
          @media (prefers-reduced-motion: reduce) {
            .gb-global-icon, .gb-global-glow { animation: none; }
          }
        `}</style>
        <main style={pageStyle}>
          <div style={cardStyle}>
            <div
              aria-hidden
              className="gb-global-glow"
              style={{
                position: "absolute",
                top: -90,
                left: "50%",
                width: 260,
                height: 260,
                marginLeft: -130,
                borderRadius: "50%",
                background: "rgba(251, 146, 60, 0.22)",
                filter: "blur(48px)",
                pointerEvents: "none",
              }}
            />
            <div style={{ position: "relative" }}>
              <div className="gb-global-icon" style={iconStyle}>
                !
              </div>
              <p
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  margin: "22px 0 0",
                  padding: "6px 14px",
                  borderRadius: 999,
                  background: "rgba(244, 63, 94, 0.10)",
                  color: "#e11d48",
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: "0.16em",
                  textTransform: "uppercase",
                }}
              >
                Unexpected error
              </p>
              <h1
                style={{
                  margin: "12px 0 0",
                  fontSize: 30,
                  lineHeight: 1.15,
                  fontWeight: 800,
                  letterSpacing: "-0.02em",
                  color: "#0c3b2e",
                }}
              >
                Something slipped off the shelf
              </h1>
              <p
                style={{
                  margin: "12px auto 0",
                  maxWidth: 420,
                  fontSize: 14,
                  lineHeight: 1.65,
                  color: "#5b7268",
                }}
              >
                An unexpected error interrupted GreenBasket. Your basket is safe
                — try again, or head back home while we restock.
              </p>
              {error?.digest && (
                <p
                  style={{
                    display: "inline-block",
                    margin: "14px 0 0",
                    padding: "4px 12px",
                    borderRadius: 999,
                    border: "1px solid rgba(12, 59, 46, 0.12)",
                    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                    fontSize: 10,
                    fontWeight: 600,
                    color: "#5b7268",
                  }}
                >
                  Reference: {error.digest}
                </p>
              )}
              <div
                style={{
                  marginTop: 28,
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "center",
                  gap: 12,
                }}
              >
                <button type="button" onClick={reset} style={primaryButtonStyle}>
                  Try again
                </button>
                <Link href="/" style={secondaryButtonStyle}>
                  Back to home
                </Link>
                <Link href="/dashboard" style={secondaryButtonStyle}>
                  Go to dashboard
                </Link>
              </div>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
