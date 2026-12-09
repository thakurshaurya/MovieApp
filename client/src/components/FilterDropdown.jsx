import { useEffect, useRef, useState } from "react";
import { ChevronDown, Check } from "lucide-react";

export default function FilterDropdown({
  label,
  icon: Icon,
  value,
  options = [],
  placeholder = "All",
  onChange,
  focusableClass = "",
  compact = false
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleKeyDown(e) {
      if (e.key === "Escape") setOpen(false);
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const selectedOption = options.find((opt) => String(opt.value) === String(value));
  const displayValue = selectedOption ? selectedOption.label : placeholder;
  const isActive = value !== "" && value !== undefined && value !== null;

  return (
    <div
      ref={wrapRef}
      style={{
        position: "relative",
        display: "inline-block",
        width: compact ? "auto" : "100%",
        minWidth: compact ? 0 : 175,
        zIndex: open ? 120 : "auto"
      }}
    >
      <button
        type="button"
        className={focusableClass}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          padding: compact ? "8px 13px" : "10px 15px",
          borderRadius: 12,
          background: open || isActive ? "rgba(15, 23, 42, 0.92)" : "rgba(10, 17, 30, 0.72)",
          border: `1px solid ${open ? "rgba(56, 189, 248, 0.55)" : isActive ? "rgba(56, 189, 248, 0.34)" : "rgba(148, 163, 184, 0.16)"}`,
          color: "#f8fafc",
          fontSize: compact ? 12.5 : 13.5,
          fontWeight: 600,
          backdropFilter: "blur(14px)",
          boxShadow: open ? "0 0 0 3px rgba(56, 189, 248, 0.12)" : "none",
          transition: "all 0.18s ease",
          cursor: "pointer",
          textAlign: "left"
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          {Icon && <Icon size={compact ? 13 : 14} style={{ color: "#38bdf8", flexShrink: 0 }} />}
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {compact && label && !isActive ? `${label}: ${displayValue}` : displayValue}
          </span>
        </span>
        <ChevronDown
          size={15}
          style={{
            color: open ? "#38bdf8" : "#94a3b8",
            flexShrink: 0,
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.18s ease"
          }}
        />
      </button>

      {open && (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: "calc(100% + 8px)",
            minWidth: "100%",
            width: compact ? 210 : "100%",
            maxHeight: 290,
            overflowY: "auto",
            background: "rgba(6, 12, 23, 0.96)",
            border: "1px solid rgba(56, 189, 248, 0.24)",
            borderRadius: 14,
            padding: 6,
            boxShadow: "0 20px 44px rgba(0, 0, 0, 0.78)",
            backdropFilter: "blur(18px)",
            zIndex: 130
          }}
        >
          {options.map((opt) => {
            const active = String(opt.value) === String(value);
            return (
              <button
                key={String(opt.value)}
                type="button"
                className={focusableClass}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  padding: "9px 12px",
                  borderRadius: 9,
                  border: "none",
                  background: active ? "rgba(56, 189, 248, 0.16)" : "transparent",
                  color: active ? "#f8fafc" : "#cbd5e1",
                  fontSize: 13,
                  fontWeight: active ? 700 : 500,
                  textAlign: "left",
                  cursor: "pointer"
                }}
              >
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {opt.label}
                </span>
                {active && <Check size={14} style={{ color: "#38bdf8", flexShrink: 0 }} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
