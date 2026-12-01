import { ChevronDown, Inbox } from "lucide-react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="cl-header">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions && <div className="cl-header-actions">{actions}</div>}
    </header>
  );
}

export type BadgeTone =
  | "green"
  | "amber"
  | "blue"
  | "purple"
  | "red"
  | "gray"
  | "";

export function StatusBadge({
  tone = "gray",
  children,
}: {
  tone?: BadgeTone;
  children: ReactNode;
}) {
  return (
    <span className="cl-chip" data-tone={tone}>
      {children}
    </span>
  );
}

export function StatCard({
  label,
  tone,
  value,
  description,
  onClick,
  pressed,
  disabled,
}: {
  label: string;
  tone: BadgeTone;
  value: ReactNode;
  description: ReactNode;
  onClick?: () => void;
  pressed?: boolean;
  disabled?: boolean;
}) {
  const content = (
    <>
      <StatusBadge tone={tone}>{label}</StatusBadge>
      <strong>{value}</strong>
      <small>{description}</small>
    </>
  );
  return onClick ? (
    <button
      type="button"
      className="cl-box cl-stat"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
    >
      {content}
    </button>
  ) : (
    <div className="cl-box cl-stat">{content}</div>
  );
}

export function FilterBar({
  label,
  children,
  actions,
}: {
  label: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section aria-label={label}>
      <div className="cl-filters">{children}</div>
      {actions && <div className="cl-filter-actions">{actions}</div>}
    </section>
  );
}

export function AdminSelect({
  className,
  ...props
}: ComponentPropsWithoutRef<"select">) {
  return (
    <span className="cl-select">
      <select
        {...props}
        className={["cl-select-control", className].filter(Boolean).join(" ")}
      />
      <ChevronDown size={18} aria-hidden="true" className="cl-select-chevron" />
    </span>
  );
}

export function DataCard({
  as: Tag = "section",
  className,
  ...props
}: ComponentPropsWithoutRef<"section"> & {
  as?: "section" | "article";
}) {
  return (
    <Tag
      {...props}
      className={["cl-box", className].filter(Boolean).join(" ")}
    />
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="cl-empty">
      <Inbox size={26} aria-hidden="true" />
      {children}
    </div>
  );
}
