/** A row of buttons of which one is chosen. */
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap items-center gap-2"
    >
      <span className="text-subtext w-24 text-xs font-semibold tracking-widest uppercase">
        {label}
      </span>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="border-border hover:bg-surface aria-pressed:bg-accent aria-pressed:text-on-accent aria-pressed:border-accent cursor-pointer rounded-lg border px-3 py-1 text-sm font-semibold transition"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
