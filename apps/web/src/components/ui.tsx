import { Search, Sprout, X } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn, status } from "@/lib/format";

export function Card({ className, ...p }: ComponentProps<"div">) {
  return <div className={cn("rounded-xl border border-border bg-surface-raised shadow-[0_1px_3px_rgba(15,38,24,0.04)] transition-shadow duration-200 hover:shadow-[0_6px_18px_rgba(15,38,24,0.06)]", className)} {...p} />;
}

export function Button({ variant = "primary", className, ...p }: ComponentProps<"button"> & { variant?: "primary" | "secondary" | "icon" }) {
  const styles = {
    primary: "bg-primary text-on-primary hover:bg-primary-hover hover:shadow-sm px-5 shadow-xs",
    secondary: "border border-border bg-surface-raised hover:border-primary/30 hover:bg-surface px-5",
    icon: "border border-border bg-surface-raised hover:border-primary/30 hover:bg-surface w-11",
  }[variant];
  return (
    <button
      className={cn("inline-flex h-10 items-center justify-center gap-2 rounded-lg text-body-sm font-medium transition-all duration-150 hover:-translate-y-px active:translate-y-0 outline-focus focus-visible:outline-2", styles, className)}
      {...p}
    />
  );
}

export type BadgeTone = "success" | "warning" | "info" | "danger" | "neutral";
const badgeTones: Record<BadgeTone, string> = {
  success: "bg-success-subtle text-on-success-subtle",
  warning: "bg-warning-subtle text-on-warning-subtle",
  info: "bg-info-subtle text-on-info-subtle",
  danger: "bg-danger-subtle text-on-danger-subtle",
  neutral: "bg-neutral-subtle text-fg",
};
const badgeDots: Record<BadgeTone, string> = {
  success: "bg-success",
  warning: "bg-warning",
  info: "bg-info",
  danger: "bg-danger",
  neutral: "bg-muted",
};
export function Badge({ tone, dot = false, className, children }: { tone: BadgeTone; dot?: boolean; className?: string; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium leading-none", badgeTones[tone], className)}>
      {dot ? <span className={cn("size-1.5 shrink-0 rounded-full", badgeDots[tone])} /> : null}
      {children}
    </span>
  );
}

export function Progress({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="h-2 w-28 overflow-hidden rounded-full bg-neutral-subtle">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.min(100, value)}%` }} />
      </div>
      <span className="num text-caption font-medium text-muted">{value}%</span>
    </div>
  );
}

export function StatCard({
  label,
  value,
  note,
  trend,
  icon,
  progress,
  valueClassName,
  notePill,
  footer,
}: {
  label: string;
  value: ReactNode;
  note: string;
  trend?: "up" | "down";
  icon?: ReactNode;
  progress?: number;
  valueClassName?: string;
  notePill?: boolean;
  footer?: ReactNode;
}) {
  return (
    <Card className="group flex flex-col justify-between p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-[0_10px_24px_rgba(31,122,62,0.08)]">
      <div>
        <div className="flex items-center gap-2.5">
          {icon ? (
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-subtle text-primary transition-all duration-200 group-hover:scale-105 group-hover:bg-primary group-hover:text-on-primary">
              {icon}
            </span>
          ) : null}
          <p className="text-body-sm font-medium text-muted transition-colors duration-200 group-hover:text-fg">{label}</p>
        </div>
        <p className={cn("num mt-3 font-heading text-h1 font-semibold tracking-tight text-fg", valueClassName)}>{value}</p>
        {trend || notePill ? (
          <p
            className={cn(
              "mt-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-caption font-medium",
              trend ? "bg-primary-subtle text-primary" : "border border-border bg-surface text-muted",
            )}
          >
            {trend === "up" ? "▲ " : trend === "down" ? "▼ " : null}
            {note}
          </p>
        ) : (
          <p className="mt-2.5 text-caption text-muted">{note}</p>
        )}
      </div>
      {footer ? <div className="mt-3">{footer}</div> : null}
      {typeof progress === "number" ? (
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-neutral-subtle">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
          />
        </div>
      ) : null}
    </Card>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="font-heading text-h1 font-semibold tracking-tight text-fg">{title}</h1>
        {subtitle ? <p className="mt-1 text-body-sm text-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-3">{actions}</div> : null}
    </div>
  );
}

export function StatusBadge({ value, dot = false }: { value: string | null | undefined; dot?: boolean }) {
  const [label, tone] = status(value);
  return <Badge tone={tone} dot={dot}>{label}</Badge>;
}

/** Table with the design's header band; pass rows as children. */
export function Table({ head, children, className }: { head: ReactNode[]; children: ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className="w-full text-left">
        <thead className="border-y border-border bg-surface text-caption font-medium text-muted">
          <tr>{head.map((h, i) => <th key={i} className="whitespace-nowrap px-5 py-3 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
export function Tr({ className, ...p }: ComponentProps<"tr">) {
  return <tr className={cn("border-b border-border/70 transition-colors last:border-0", className)} {...p} />;
}
export function Td({ className, ...p }: ComponentProps<"td">) {
  return <td className={cn("px-5 py-4 align-middle text-body-sm", className)} {...p} />;
}

export function CardHeader({ title, subtitle, action }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 p-5">
      <div>
        <h2 className="font-heading text-h3 font-semibold tracking-tight text-fg">{title}</h2>
        {subtitle ? <p className="mt-1 text-caption text-muted">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Loading({ label = "Loading…", className }: { label?: string; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 p-8 text-body-sm text-muted", className)} role="status">
      <span className="size-4 animate-spin rounded-full border-2 border-border border-t-primary" />
      {label}
    </div>
  );
}

export function ErrorNote({ error, className }: { error: { message: string } | null | undefined; className?: string }) {
  if (!error) return null;
  return <p role="alert" className={cn("rounded-m bg-danger-subtle px-4 py-3 text-body-sm text-on-danger-subtle", className)}>{error.message}</p>;
}

export function Notice({ children, tone = "success", className }: { children: ReactNode; tone?: "success" | "info" | "warning"; className?: string }) {
  const t = { success: "bg-success-subtle text-on-success-subtle", info: "bg-info-subtle text-on-info-subtle", warning: "bg-warning-subtle text-on-warning-subtle" }[tone];
  return <p role="status" className={cn("rounded-m px-4 py-3 text-body-sm", t, className)}>{children}</p>;
}

export function Empty({ title, body, action }: { title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <p className="font-heading text-h3">{title}</p>
      {body ? <p className="max-w-md text-body-sm text-muted">{body}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

export function Field({ label, error, hint, children, className }: { label: string; error?: string | null; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-body-sm">{label}</span>
      {children}
      {error ? <span className="text-caption text-danger">{error}</span> : hint ? <span className="text-caption text-muted">{hint}</span> : null}
    </label>
  );
}

const control = "h-11 w-full rounded-m border border-border bg-surface-raised px-3 text-body-sm outline-focus focus-visible:outline-2 disabled:opacity-60";
export function Input({ className, ...p }: ComponentProps<"input">) {
  return <input className={cn(control, className)} {...p} />;
}
export function Select({ className, ...p }: ComponentProps<"select">) {
  return <select className={cn(control, "pr-8", className)} {...p} />;
}
export function Textarea({ className, ...p }: ComponentProps<"textarea">) {
  return <textarea className={cn(control, "h-auto min-h-24 py-2", className)} {...p} />;
}

export function Chip({ active, className, ...p }: ComponentProps<"button"> & { active?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-body-sm font-medium transition-all duration-150 hover:-translate-y-px outline-focus focus-visible:outline-2",
        active ? "border-primary bg-primary-subtle text-primary shadow-2xs" : "border-border bg-surface-raised text-fg hover:border-primary/35 hover:bg-surface",
        className,
      )}
      {...p}
    />
  );
}

export function Avatar({ initials, className }: { initials: string; className?: string }) {
  return <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full border border-primary/15 bg-primary-subtle text-caption font-semibold text-primary shadow-2xs", className)}>{initials}</span>;
}

export function initialsOf(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-6" onClick={onClose} role="presentation">
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className={cn("mt-10 w-full rounded-l bg-surface-raised shadow-l", wide ? "max-w-3xl" : "max-w-lg")}>
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="font-heading text-h3">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-m px-2 text-h3 text-muted hover:text-fg" aria-label="Close">×</button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

/** Kg pooled against kg required, as a labelled bar. */
export function PoolBar({ value, total }: { value: number; total: number }) {
  const pct = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
  return (
    <div>
      <div className="h-2.5 overflow-hidden rounded-full bg-neutral-subtle">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>
      <p className="num mt-2 text-caption text-muted">{pct}% pooled</p>
    </div>
  );
}

const CROP_GLYPHS: Record<string, string> = {
  chilli: "🌶️",
  chili: "🌶️",
  tomato: "🍅",
  onion: "🧅",
  potato: "🥔",
  maize: "🌽",
  corn: "🌽",
  carrot: "🥕",
  garlic: "🧄",
  cucumber: "🥒",
  eggplant: "🍆",
  brinjal: "🍆",
  mango: "🥭",
  banana: "🍌",
  grape: "🍇",
  wheat: "🌾",
  rice: "🌾",
};

/** Small rounded crop visual badge matching the dashboard requirements table. */
export function CropThumb({ code = "", name, className }: { code?: string; name: string; className?: string }) {
  const hay = `${code} ${name}`.toLowerCase();
  const glyph = Object.entries(CROP_GLYPHS).find(([k]) => hay.includes(k))?.[1] ?? null;
  return (
    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-surface text-base shadow-2xs transition-transform duration-150 group-hover/row:scale-105", className)}>
      {glyph ? <span aria-hidden="true">{glyph}</span> : <Sprout size={16} className="text-primary" />}
    </span>
  );
}

/** Inline search input with clear button for portal headers. */
export function SearchInput({
  value,
  onChange,
  placeholder,
  ariaLabel,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        className="h-10 w-56 rounded-lg border border-border bg-surface-raised pr-8 pl-9 text-body-sm text-fg placeholder:text-muted/80 transition-colors focus:border-primary focus:outline-none sm:w-64"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-muted hover:text-fg"
        >
          <X size={14} />
        </button>
      ) : null}
    </div>
  );
}

/** Underline tab bar shared across dashboard and portal list cards. */
export function UnderlineTabs<T extends string>({
  items,
  value,
  onChange,
  className,
}: {
  items: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-5 border-b border-border px-5", className)}>
      {items.map((item) => {
        const active = value === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={cn(
              "border-b-2 pb-2.5 text-body-sm transition-colors",
              active ? "border-primary font-medium text-fg" : "border-transparent text-muted hover:text-fg",
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
