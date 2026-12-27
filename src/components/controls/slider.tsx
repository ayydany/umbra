import { useId, useRef, type CSSProperties } from "react";

import { Button } from "../button";

/**
 * A labelled slider from 0 to 1, made of whatever the site's look makes its
 * controls of.
 */
export function Slider({
  label,
  value,
  resetTo,
  onChange,
}: {
  label: string;
  value: number;
  /** Adds a Reset to this value, shown while the slider is anywhere else. */
  resetTo?: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="grid gap-1.5">
      <div className="flex justify-between text-sm">
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        <span className="flex items-center gap-3">
          {resetTo !== undefined && value !== resetTo && (
            <Button
              variant="secondary"
              size="small"
              aria-label={`Reset ${label.toLowerCase()}`}
              className="-my-1"
              onClick={() => {
                onChange(resetTo);
                // This button is about to go: hand its focus to the slider.
                input.current?.focus();
              }}
            >
              Reset
            </Button>
          )}
          <span className="text-subtext tabular-nums">
            {Math.round(value * 100)}
          </span>
        </span>
      </div>
      <input
        ref={input}
        id={id}
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        // Browsers have no selector for how full a slider is.
        style={{ "--level": value } as CSSProperties}
        className="control-slider w-full cursor-pointer"
      />
    </div>
  );
}
