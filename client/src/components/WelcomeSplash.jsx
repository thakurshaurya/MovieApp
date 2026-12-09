import { useEffect, useState } from "react";
import BrandLogo from "./BrandLogo";

export default function WelcomeSplash() {
  const [fading, setFading] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), 850);
    const hideTimer = setTimeout(() => setHidden(true), 1250);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (hidden) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        background: "radial-gradient(circle at 50% 40%, #0a192f 0%, #03060c 70%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 18,
        opacity: fading ? 0 : 1,
        transition: "opacity 0.4s ease",
        pointerEvents: fading ? "none" : "auto"
      }}
      aria-label="Welcome to Antartic"
    >
      <BrandLogo variant="mark" size={76} />
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: "0.22em", color: "#f8fafc" }}>
          ANT<span style={{ color: "#38bdf8" }}>A</span>RTIC
        </div>
        <div style={{ fontSize: 11, letterSpacing: "0.26em", color: "#7dd3fc", marginTop: 6, fontWeight: 700 }}>
          STREAM · WATCH · ENJOY
        </div>
      </div>
    </div>
  );
}
