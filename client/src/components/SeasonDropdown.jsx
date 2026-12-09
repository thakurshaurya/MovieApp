import { useEffect, useRef, useState } from "react";
import { ChevronDown, Check } from "lucide-react";

export default function SeasonDropdown({ seasons = [], selectedSeason, onSelect, focusableClass = "" }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const current = seasons.find((s) => s.season_number === selectedSeason);
  const label = `Season ${current?.season_number ?? selectedSeason}`;

  return (
    <div ref={wrapRef} style={{ position: "relative", display: "inline-block" }}>
      <button
        type="button"
        className={focusableClass}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 10,
          padding: "9px 16px",
          borderRadius: 999,
          background: "rgba(15, 23, 42, 0.78)",
          border: "1px solid rgba(56, 189, 248, 0.28)",
          color: "#f8fafc",
          fontSize: 13,
          fontWeight: 700,
          backdropFilter: "blur(12px)",
          transition: "all 0.2s ease"
        }}
      >
        <span>{label}</span>
        <ChevronDown
          size={15}
          style={{
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.2s ease",
            color: "#38bdf8"
          }}
        />
      </button>

      {open && (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: "calc(100% + 8px)",
            minWidth: 190,
            maxHeight: 280,
            overflowY: "auto",
            background: "rgba(7, 13, 24, 0.94)",
            border: "1px solid rgba(56, 189, 248, 0.22)",
            borderRadius: 12,
            padding: 6,
            boxShadow: "0 18px 40px rgba(0, 0, 0, 0.7)",
            backdropFilter: "blur(16px)",
            zIndex: 60
          }}
        >
          {seasons.map((s) => {
            const active = s.season_number === selectedSeason;
            return (
              <button
                key={s.id || s.season_number}
                type="button"
                className={focusableClass}
                onClick={() => {
                  onSelect(s.season_number);
                  setOpen(false);
                }}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  padding: "9px 12px",
                  borderRadius: 8,
                  border: "none",
                  background: active ? "rgba(56, 189, 248, 0.16)" : "transparent",
                  color: active ? "#f8fafc" : "#cbd5e1",
                  fontSize: 13,
                  fontWeight: active ? 700 : 500,
                  textAlign: "left",
                  cursor: "pointer"
                }}
              >
                <span>Season {s.season_number}</span>
                {active && <Check size={14} style={{ color: "#38bdf8", flexShrink: 0 }} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
