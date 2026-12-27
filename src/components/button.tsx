import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary";
  size?: "touch" | "medium" | "small";
};

const variants = {
  primary: "control-button bg-accent text-on-accent hover:opacity-90",
  secondary:
    "control-button border-border bg-card text-text border hover:bg-surface",
};

const sizes = {
  /** Tall enough for a thumb, for rows of short labels. */
  touch: "min-h-11 rounded-lg px-2 text-sm",
  medium: "rounded-lg px-4 py-2 text-sm",
  small: "rounded-md px-2.5 py-1 text-xs",
};

export function Button({
  variant = "primary",
  size = "medium",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      className={`cursor-pointer font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    />
  );
}
