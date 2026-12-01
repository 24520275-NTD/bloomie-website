import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp, Inbox } from "lucide-react";
import { Children, isValidElement, useId, useRef, useState } from "react";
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

type AdminSelectProps = Pick<
  ComponentPropsWithoutRef<"select">,
  "children" | "disabled" | "name" | "required" | "value" | "defaultValue"
> & { onValueChange?: (value: string) => void };

export function AdminSelect({
  children,
  disabled,
  name,
  required,
  value,
  defaultValue,
  onValueChange,
}: AdminSelectProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const errorId = useId();
  const [invalid, setInvalid] = useState(false);
  const options = Children.toArray(children).flatMap((option) => {
    if (
      !isValidElement<ComponentPropsWithoutRef<"option">>(option) ||
      option.type !== "option"
    )
      return [];
    const { value, children: label, disabled } = option.props;
    return [{ value: String(value ?? label), label, disabled }];
  });
  const placeholder = options.find(
    (option) => option.value === "" && option.disabled,
  );
  // Radix reserves the empty string for its placeholder. The selectable empty
  // filter options are unnamed, so their internal value never enters FormData.
  const emptyFilter = "__bloomie_empty_filter__";
  const toPickerValue = (value: string) =>
    value === "" && !placeholder ? emptyFilter : value;

  return (
    <span
      className="cl-select"
      onInvalid={(event) => {
        event.preventDefault();
        setInvalid(true);
        trigger.current?.focus();
      }}
    >
      <Select.Root
        name={name}
        required={required}
        disabled={disabled}
        value={value === undefined ? undefined : toPickerValue(String(value))}
        defaultValue={toPickerValue(
          String(
            defaultValue ??
              options.find((option) => !option.disabled)?.value ??
              "",
          ),
        )}
        onValueChange={(next) => {
          setInvalid(false);
          onValueChange?.(next === emptyFilter ? "" : next);
        }}
      >
        <Select.Trigger
          ref={trigger}
          className="cl-select-control"
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? errorId : undefined}
        >
          <Select.Value placeholder={placeholder?.label} />
          <Select.Icon asChild>
            <ChevronDown size={18} aria-hidden="true" />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content
            className="cl-select-popup"
            position="popper"
            align="start"
            sideOffset={4}
            collisionPadding={8}
          >
            <Select.ScrollUpButton className="cl-select-scroll">
              <ChevronUp size={16} aria-hidden="true" />
            </Select.ScrollUpButton>
            <Select.Viewport className="cl-select-options">
              {options
                .filter((option) => option !== placeholder)
                .map((option) => (
                  <Select.Item
                    key={option.value}
                    value={toPickerValue(option.value)}
                    disabled={option.disabled}
                    className="cl-select-option"
                  >
                    <Select.ItemText>{option.label}</Select.ItemText>
                    <Select.ItemIndicator>
                      <Check size={16} aria-hidden="true" />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
            </Select.Viewport>
            <Select.ScrollDownButton className="cl-select-scroll">
              <ChevronDown size={16} aria-hidden="true" />
            </Select.ScrollDownButton>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
      {invalid && (
        <small id={errorId} className="cl-select-error" aria-hidden="true">
          Vui lòng chọn một mục.
        </small>
      )}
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
