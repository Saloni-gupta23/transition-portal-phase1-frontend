// components/doi-gantt/StatusIcon.tsx
// Renders the correct shape for each status key:
//   circle  — blocked / progress / done / empty
//   ▲ black — golive
//   ▲ teal  — milestone

import { STATUS_COLORS, type StatusDotKey } from "./constants";

interface StatusIconProps {
  status: StatusDotKey;
  /** Legend mode: slightly larger + label beside it */
  size?: number;
}

export function StatusIcon({ status, size = 12 }: StatusIconProps) {
  const cfg = STATUS_COLORS[status];

  if (status === "golive" || status === "milestone") {
    // Solid upward-pointing triangle via SVG
    const s = size + 2;
    return (
      <svg
        width={s}
        height={s}
        viewBox="0 0 12 12"
        role="img"
        aria-label={cfg.label}
        style={{ display: "inline-block", flexShrink: 0 }}
      >
        <title>{cfg.label}</title>
        <polygon points="6,1 11,11 1,11" fill={cfg.bg} />
      </svg>
    );
  }

  // Circle for all other states
  return (
    <span
      title={cfg.label}
      style={{
        display: "inline-block",
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: "50%",
        backgroundColor: cfg.bg,
        border: `2px solid ${cfg.border}`,
      }}
    />
  );
}
