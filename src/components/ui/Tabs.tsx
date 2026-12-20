export interface TabItem<T extends string> {
  value: T;
  label: string;
}

export interface TabsProps<T extends string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  className = '',
}: TabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap gap-2 border-b border-line pb-2 ${className}`.trim()}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={`min-h-[44px] rounded-md px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
              active
                ? 'bg-primary text-primary-ink'
                : 'bg-surface text-ink border border-line hover:bg-surface-2'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
