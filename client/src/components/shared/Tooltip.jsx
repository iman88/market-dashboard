import { useState } from "react";

// Small floating tooltip anchored to its trigger, rather than the native
// `title` attribute — the browser's native tooltip renders at the cursor
// with no width constraint, so a longer explanation (e.g. how a metric is
// calculated) can stretch across most of the screen instead of wrapping
// into a compact box near what you're hovering.
export default function Tooltip({ text, children, className = "" }) {
  const [open, setOpen] = useState(false);

  return (
    <span
      className={`tooltip-wrapper ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      tabIndex={0}
    >
      {children}
      {open ? (
        <span className="tooltip-bubble" role="tooltip">
          {text}
        </span>
      ) : null}
    </span>
  );
}
