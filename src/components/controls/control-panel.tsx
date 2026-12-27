import type { ReactNode } from "react";

/** A panel for controls, made of whatever the site's look makes them of. */
export function ControlPanel({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`control-panel border-border bg-card shadow-card rounded-2xl border ${className}`}
    >
      {children}
    </div>
  );
}
