"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";

function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

type ButtonVariant = "primary" | "ghost" | "outline" | "danger" | "subtle";

export function Button({
  variant = "outline",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  const styles: Record<ButtonVariant, string> = {
    primary:
      "bg-jade-500 text-ink-950 font-semibold hover:bg-jade-400 disabled:bg-ink-700 disabled:text-mist-500",
    ghost: "text-mist-300 hover:text-mist-100 hover:bg-ink-800",
    outline:
      "border border-jade-500/25 bg-ink-850/70 text-mist-100 hover:border-jade-500/50 hover:bg-ink-800",
    danger: "border border-danger-500/40 text-danger-500 hover:bg-danger-500/10",
    subtle: "bg-ink-800 text-mist-300 hover:bg-ink-700 hover:text-mist-100",
  };
  return (
    <button
      {...props}
      className={cx(
        "tap inline-flex items-center justify-center gap-2 rounded-xl px-4 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        styles[variant],
        className,
      )}
    />
  );
}

export function SectionTitle({
  children,
  hint,
}: {
  children: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="text-xs font-semibold tracking-[0.18em] text-mist-500 uppercase">
        {children}
      </h2>
      {hint ? <span className="text-xs text-mist-500">{hint}</span> : null}
    </div>
  );
}

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("surface rounded-xl2 p-4", className)}>{children}</div>
  );
}

/**
 * Native <dialog> gives focus trapping, Escape handling and top-layer stacking
 * for free, which matters more here than a bespoke animation.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  description,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className="m-0 max-h-[86dvh] w-full max-w-xl rounded-t-3xl border border-jade-500/20 bg-ink-900 p-0 text-mist-100 backdrop:bg-black/70 sm:mx-auto sm:my-auto sm:rounded-3xl mt-auto"
      style={{ marginTop: "auto", marginInline: "auto" }}
    >
      <div className="flex max-h-[86dvh] flex-col">
        <header className="sticky top-0 z-10 border-b border-jade-500/10 bg-ink-900/95 px-5 pt-4 pb-3 backdrop-blur">
          <div
            aria-hidden
            className="mx-auto mb-3 h-1 w-10 rounded-full bg-mist-500/40 sm:hidden"
          />
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-lg">{title}</h2>
              {description ? (
                <p className="mt-0.5 text-xs text-mist-500">{description}</p>
              ) : null}
            </div>
            <Button variant="ghost" onClick={onClose} aria-label="Close">
              ✕
            </Button>
          </div>
        </header>
        <div className="overflow-y-auto px-5 pt-4 pb-[calc(1.25rem+var(--safe-bottom))]">
          {children}
        </div>
      </div>
    </dialog>
  );
}

export interface Option {
  id: string;
  label: string;
  sublabel?: string;
  meta?: string;
  disabled?: boolean;
}

/** Bottom-sheet picker with search — the mobile replacement for a dropdown. */
export function SheetPicker({
  label,
  value,
  options,
  onChange,
  searchable = true,
  multiple = false,
  values,
  onChangeMultiple,
  description,
  renderTrigger,
}: {
  label: string;
  value?: string;
  options: Option[];
  onChange?: (id: string) => void;
  searchable?: boolean;
  multiple?: boolean;
  values?: string[];
  onChangeMultiple?: (ids: string[]) => void;
  description?: string;
  renderTrigger?: (selected: string) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selectedIds = multiple ? (values ?? []) : value ? [value] : [];
  const selectedLabel = multiple
    ? selectedIds
        .map((id) => options.find((o) => o.id === id)?.label ?? id)
        .join(", ") || "None selected"
    : (options.find((o) => o.id === value)?.label ?? "Select");

  const filtered = query
    ? options.filter((o) =>
        `${o.label} ${o.sublabel ?? ""} ${o.meta ?? ""}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      )
    : options;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="tap flex w-full items-center justify-between gap-3 rounded-xl border border-jade-500/20 bg-ink-850/70 px-4 py-3 text-left transition-colors hover:border-jade-500/40"
      >
        <span className="min-w-0">
          <span className="block text-[0.68rem] font-semibold tracking-[0.14em] text-mist-500 uppercase">
            {label}
          </span>
          <span className="mt-0.5 block truncate text-sm text-mist-100">
            {renderTrigger ? renderTrigger(selectedLabel) : selectedLabel}
          </span>
        </span>
        <span aria-hidden className="text-mist-500">
          ▾
        </span>
      </button>

      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        title={label}
        description={description}
      >
        {searchable ? (
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search…"
            aria-label={`Search ${label}`}
            className="tap mb-3 w-full rounded-xl border border-jade-500/20 bg-ink-850 px-4 text-sm outline-none placeholder:text-mist-500 focus:border-jade-500/50"
          />
        ) : null}
        <ul className="space-y-1.5">
          {filtered.map((option) => {
            const active = selectedIds.includes(option.id);
            return (
              <li key={option.id}>
                <button
                  type="button"
                  disabled={option.disabled}
                  aria-pressed={active}
                  onClick={() => {
                    if (multiple) {
                      const next = active
                        ? selectedIds.filter((id) => id !== option.id)
                        : [...selectedIds, option.id];
                      onChangeMultiple?.(next);
                    } else {
                      onChange?.(option.id);
                      setOpen(false);
                    }
                  }}
                  className={cx(
                    "tap flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors disabled:opacity-40",
                    active
                      ? "border-jade-500/60 bg-jade-500/10"
                      : "border-transparent bg-ink-850/60 hover:bg-ink-800",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-mist-100">
                      {option.label}
                    </span>
                    {option.sublabel ? (
                      <span className="mt-0.5 block truncate text-xs text-mist-500">
                        {option.sublabel}
                      </span>
                    ) : null}
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    {option.meta ? (
                      <span className="rounded-full bg-ink-800 px-2 py-0.5 text-[0.62rem] tracking-wide text-mist-400 uppercase">
                        {option.meta}
                      </span>
                    ) : null}
                    {active ? (
                      <span aria-hidden className="text-jade-400">
                        ✓
                      </span>
                    ) : null}
                  </span>
                </button>
              </li>
            );
          })}
          {!filtered.length ? (
            <li className="py-6 text-center text-sm text-mist-500">
              Nothing matches “{query}”.
            </li>
          ) : null}
        </ul>
        {multiple ? (
          <Button
            variant="primary"
            className="mt-4 w-full"
            onClick={() => setOpen(false)}
          >
            Done
          </Button>
        ) : null}
      </BottomSheet>
    </>
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; label: string; sublabel?: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div>
      <span className="mb-2 block text-[0.68rem] font-semibold tracking-[0.14em] text-mist-500 uppercase">
        {label}
      </span>
      <div
        role="radiogroup"
        aria-label={label}
        className="scroll-hide flex gap-1.5 overflow-x-auto rounded-xl bg-ink-850/70 p-1.5"
      >
        {options.map((option) => (
          <button
            key={option.id}
            role="radio"
            aria-checked={value === option.id}
            onClick={() => onChange(option.id)}
            className={cx(
              "tap shrink-0 rounded-lg px-3.5 text-sm whitespace-nowrap transition-colors",
              value === option.id
                ? "bg-jade-500 font-semibold text-ink-950"
                : "text-mist-400 hover:bg-ink-800 hover:text-mist-100",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Toggle({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4 py-1.5">
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="block text-sm text-mist-100">{label}</span>
        {description ? (
          <span className="mt-0.5 block text-xs text-mist-500">{description}</span>
        ) : null}
      </label>
      <button
        id={id}
        role="switch"
        type="button"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cx(
          "relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-40",
          checked ? "bg-jade-500" : "bg-ink-700",
        )}
      >
        <span
          className={cx(
            "absolute top-1 h-5 w-5 rounded-full bg-ink-950 transition-all",
            checked ? "left-6" : "left-1",
          )}
        />
      </button>
    </div>
  );
}

export type StatusKind =
  | "queued"
  | "rendering"
  | "rendered"
  | "failed"
  | "review"
  | "paused";

const STATUS_STYLE: Record<StatusKind, { label: string; className: string }> = {
  queued: { label: "Queued", className: "bg-ink-700 text-mist-300" },
  rendering: { label: "Rendering", className: "bg-jade-500/20 text-jade-300" },
  rendered: { label: "Rendered", className: "bg-jade-500 text-ink-950" },
  failed: { label: "Failed", className: "bg-danger-500/20 text-danger-500" },
  review: { label: "Needs review", className: "bg-warn-500/20 text-warn-500" },
  paused: { label: "Paused", className: "bg-ink-700 text-mist-400" },
};

export function StatusBadge({ status }: { status: StatusKind }) {
  const style = STATUS_STYLE[status];
  return (
    <span
      className={cx(
        "rounded-full px-2 py-0.5 text-[0.62rem] font-semibold tracking-wide uppercase",
        style.className,
      )}
    >
      {style.label}
    </span>
  );
}

export function Progress({
  value,
  label,
}: {
  value: number;
  label?: string;
}) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div>
      {label ? (
        <div className="mb-1.5 flex justify-between text-xs text-mist-400">
          <span>{label}</span>
          <span>{pct}%</span>
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? "Progress"}
        className="h-1.5 w-full overflow-hidden rounded-full bg-ink-800"
      >
        <div
          className="h-full rounded-full bg-jade-500 transition-[width] duration-200"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/**
 * Error surface following the spec's content guidelines: plain language, an
 * explicit next action, and technical detail hidden behind an expander.
 */
export function ErrorNotice({
  title,
  message,
  action,
  actionLabel,
  details,
  tone = "error",
}: {
  title: string;
  message: string;
  action?: () => void;
  actionLabel?: string;
  details?: string;
  tone?: "error" | "warning" | "info";
}) {
  const palette = {
    error: "border-danger-500/40 bg-danger-500/10 text-danger-500",
    warning: "border-warn-500/40 bg-warn-500/10 text-warn-500",
    info: "border-jade-500/30 bg-jade-500/10 text-jade-300",
  }[tone];

  return (
    <div className={cx("rounded-xl border p-3.5", palette)} role="alert">
      <p className="text-sm font-semibold">{title}</p>
      <p className="mt-1 text-xs text-mist-300">{message}</p>
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        {action && actionLabel ? (
          <Button variant="subtle" className="h-9 px-3 text-xs" onClick={action}>
            {actionLabel}
          </Button>
        ) : null}
        <a
          href="/help"
          className="text-xs text-mist-400 underline underline-offset-4 hover:text-mist-100"
        >
          Contact support
        </a>
      </div>
      {details ? (
        <details className="mt-2">
          <summary className="cursor-pointer text-xs text-mist-500">
            Technical details
          </summary>
          <pre className="mt-1.5 overflow-x-auto rounded-lg bg-ink-950/60 p-2 text-[0.68rem] whitespace-pre-wrap text-mist-400">
            {details}
          </pre>
        </details>
      ) : null}
    </div>
  );
}
