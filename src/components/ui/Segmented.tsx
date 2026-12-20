export interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
}

export interface SegmentedProps<T extends string | number> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
}: SegmentedProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap rounded-md border border-line bg-surface-2 p-1 gap-1 ${className}`.trim()}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(opt.value)}
            className={`min-h-[44px] min-w-[44px] rounded-sm px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
              selected
                ? 'bg-primary text-primary-ink'
                : 'bg-transparent text-ink hover:bg-surface'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
