export default function BrandLogo({ variant = "horizontal", size = 34, showSubtitle = false }) {
  return (
    <span
      className="antartic-brand-logo"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        lineHeight: 1,
        userSelect: "none"
      }}
    >
      {/* Mountain & Penguin Icy-Blue Emblem */}
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        style={{ flexShrink: 0, filter: "drop-shadow(0 0 10px rgba(56, 189, 248, 0.45))" }}
      >
        <defs>
          <linearGradient id="icePeakGrad" x1="32" y1="6" x2="32" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E0F7FF" />
            <stop offset="50%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
          <linearGradient id="iceSweepGrad" x1="8" y1="52" x2="56" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.2" />
            <stop offset="50%" stopColor="#7DD3FC" />
            <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.2" />
          </linearGradient>
        </defs>

        {/* Left & Right Jagged Ice Mountains */}
        <path d="M6 48L20 20L30 38L16 48H6Z" fill="#0369A1" opacity="0.85" />
        <path d="M58 48L45 22L35 38L48 48H58Z" fill="#0369A1" opacity="0.85" />

        {/* Central Snow-Capped Peak */}
        <path d="M16 48L32 8L48 48H16Z" fill="url(#icePeakGrad)" />
        <path d="M32 8L40 28L34 25L32 30L27 24L32 8Z" fill="#FFFFFF" opacity="0.92" />

        {/* Penguin Silhouette */}
        <path
          d="M32.5 21C29.8 21 28.2 22.8 28.2 25.3C28.2 26.6 28.7 27.7 29.4 28.6C27.2 31.2 25.8 35.8 26.2 42.5C26.3 44.5 27.6 46 30 46H35.5C37.6 46 38.8 44.2 38.5 41.2C38.1 36.2 36.2 31.4 34.4 28.5C35.2 27.6 36.4 26.8 37.8 26.5C36.8 25.2 35.8 24.4 35.3 23.8C35 22.1 34 21 32.5 21Z"
          fill="#040812"
        />
        {/* Penguin White Belly */}
        <path
          d="M32.8 30.2C31.2 30.2 30.2 33.8 30.4 39.2C30.5 42.4 31.7 44.6 33.6 44.6C35.2 44.6 36.1 42.2 35.8 38.6C35.5 34.2 34.3 30.2 32.8 30.2Z"
          fill="#F0F9FF"
        />

        {/* Curved Ice Horizon */}
        <path
          d="M8 51C22 45.5 42 45.5 56 51"
          stroke="url(#iceSweepGrad)"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </svg>

      {variant === "horizontal" && (
        <span style={{ display: "flex", flexDirection: "column" }}>
          <span
            style={{
              fontFamily: "Manrope, sans-serif",
              fontWeight: 800,
              fontSize: Math.round(size * 0.54),
              letterSpacing: "0.14em",
              color: "#F8FAFC",
              display: "inline-flex",
              alignItems: "center"
            }}
          >
            ANT
            <span style={{ color: "#38BDF8" }}>A</span>
            RTIC
          </span>
          {showSubtitle && (
            <span
              style={{
                fontSize: 9,
                letterSpacing: "0.28em",
                color: "#7DD3FC",
                fontWeight: 700,
                marginTop: 3
              }}
            >
              STREAM · WATCH · ENJOY
            </span>
          )}
        </span>
      )}
    </span>
  );
}
