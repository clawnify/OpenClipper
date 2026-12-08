// Shared control recipes and the shells every route needs (the toolbar, a
// dialog, an empty state). Every value here is a token: no raw hex, no fixed
// px, so an app or agency rebrands by overriding a custom property in
// styles.css and every control below reflows.
//
// Buttons: 28px tall, 8px corners, one SOLID (ink) action per screen.
// Everything else is secondary (white with a raised shadow ring) or ghost.

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

// shrink-0 + whitespace-nowrap: a label never wraps, so a 40px toolbar never overflows.
const btnBase =
  "inline-flex shrink-0 items-center gap-1.5 h-7 rounded-sm text-button whitespace-nowrap " +
  "disabled:opacity-50 disabled:pointer-events-none";

/** The one solid action on a screen. A leading icon sits 2px tighter. */
export const btnPrimary = `${btnBase} pl-1.5 pr-2 bg-primary text-on-primary hover:bg-primary-hover shadow-button`;
/** The default for everything else: white, edged by a shadow ring not a border. */
export const btnSecondary = `${btnBase} pl-1.5 pr-2 bg-surface text-foreground hover:bg-surface-sunken shadow-raised`;
/** Cancel, toolbar view-state chips, row actions. */
export const btnGhost = `${btnBase} px-2 text-muted hover:bg-surface-sunken hover:text-foreground`;
/** Destructive: tint at rest, fills solid on hover. */
export const btnDanger = `${btnBase} px-2 bg-danger-tint text-danger hover:bg-danger-solid hover:text-on-accent`;
/** Icon-only control (row actions, transport). Square, so it stays optical. */
export const btnIcon =
  "inline-grid place-items-center w-7 h-7 rounded-sm text-muted hover:bg-surface-sunken hover:text-foreground " +
  "disabled:opacity-40 disabled:pointer-events-none";

/** A stretched button centres its content: the tighter leading-icon padding is
 *  an optical correction that only applies when the button hugs its label. */
export const stretch = "w-full justify-center px-2";

/** A resting card: white, edged by an inset ring at 12px. Never a drop shadow. */
export const card = "rounded-md bg-surface shadow-edge";

/** A fact (layout, captions off): a quiet gray pill. Every pill is 20px with 13px text. */
export const chip = "inline-flex h-5 shrink-0 items-center rounded-xs bg-surface-sunken px-2 text-grid text-muted whitespace-nowrap";
/** A signal (a status): a tint fill with same-hue text at medium weight, no border. Add the tone. */
export const badge = "inline-flex h-5 shrink-0 items-center gap-1 rounded-full px-2 text-grid font-medium whitespace-nowrap";

/** A field label, a column header, a section title: 13px, sentence case. */
export const fieldLabel = "text-label text-muted";

/** A segmented control: a sunken track, the chosen segment raised white (never filled). */
export const segTrack = "inline-flex h-8 items-center gap-0.5 rounded-sm bg-surface-sunken p-0.5";
export const segItem = (on: boolean) =>
  `h-7 px-2.5 rounded-[6px] text-body-sm font-medium whitespace-nowrap disabled:opacity-50 ${
    on ? "bg-surface text-foreground shadow-raised" : "text-muted hover:text-foreground"
  }`;

// ── toolbar ─────────────────────────────────────────────────────────────────

/**
 * Every page opens with one 40px row: the title (14px / 600) with its count
 * beside it, and the actions at the right edge. Its bottom rule meets the
 * sidebar's brand row. On a phone the actions wrap under the title.
 */
export function Toolbar({
  title,
  meta,
  children,
}: {
  title: React.ReactNode;
  meta?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex min-h-10 shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-border bg-surface px-4 py-1 md:h-10 md:flex-nowrap md:px-6 md:py-0">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        {typeof title === "string" ? <h1 className="truncate text-toolbar-title">{title}</h1> : title}
        {meta}
      </div>
      {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
    </header>
  );
}

// ── tooltip ─────────────────────────────────────────────────────────────────

/**
 * The visible twin of an icon-only control's aria-label. Drawn in a portal at
 * the trigger, so it is never clipped by a card, and shown on keyboard focus as
 * well as hover (the native title is neither).
 */
export function Tooltip({ label, children }: { label: string; children: React.ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const show = () => {
    const rect = ref.current?.getBoundingClientRect();
    if (rect) setAt({ x: rect.left + rect.width / 2, y: rect.top });
  };
  const hide = () => setAt(null);
  return (
    <span ref={ref} className="inline-flex" onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}>
      {children}
      {at &&
        createPortal(
          <span
            role="tooltip"
            className="pointer-events-none fixed z-[60] -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-sm bg-surface px-2 py-1 text-fine text-foreground shadow-float"
            style={{ left: at.x, top: at.y - 6 }}
          >
            {label}
          </span>,
          document.body,
        )}
    </span>
  );
}

// ── empty state ─────────────────────────────────────────────────────────────

/** Never a bare "No data": say what this is and offer the way forward. An
 *  empty state is never inside a card — an empty card reads as broken. */
export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="grid place-items-center content-center gap-2 py-16 text-center">
      <div className="text-faint">{icon}</div>
      <div className="text-heading-3">{title}</div>
      <p className="max-w-sm text-body-sm text-muted">{body}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

// ── dialog ──────────────────────────────────────────────────────────────────

/** Keyboard hints live on the buttons — the cheapest way to teach the
 *  shortcuts that make a tool fast. */
export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <span className="ml-1 rounded-xs bg-surface-sunken px-1 text-fine text-muted">{children}</span>
  );
}

/**
 * Modal shell. The OVERLAY is the scroll container, so a tall body starts at
 * the top and scrolls to its footer instead of clipping both ends. Escape
 * closes; focus moves into the dialog on open.
 */
export function Dialog({
  title,
  icon,
  description,
  onClose,
  children,
  footer,
}: {
  title: string;
  icon?: React.ReactNode;
  description?: string;
  onClose: () => void;
  children?: React.ReactNode;
  footer: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    ref.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-overlay"
      onPointerDown={onClose}
      role="presentation"
    >
      <div className="flex min-h-full items-center justify-center p-4">
        <div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="w-full max-w-md rounded-lg bg-surface p-5 shadow-float"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <h2 className="flex items-center gap-2 text-heading-3">
            {icon}
            {title}
          </h2>
          {description && <p className="mt-1 text-body-sm text-muted">{description}</p>}
          {children}
          <div className="mt-4 flex justify-end gap-2">{footer}</div>
        </div>
      </div>
    </div>
  );
}

/** A destructive confirm NAMES the object and says what is lost. Never
 *  window.confirm — it cannot be styled, and an agent driving the browser
 *  cannot answer it. */
export function ConfirmDialog({
  title,
  body,
  confirmLabel = "Delete",
  onConfirm,
  onClose,
}: {
  title: string;
  body: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      title={title}
      description={body}
      onClose={onClose}
      footer={
        <>
          <button className={btnGhost} onClick={onClose}>
            Cancel <Kbd>esc</Kbd>
          </button>
          <button className={btnDanger} data-autofocus onClick={onConfirm}>
            {confirmLabel}
          </button>
        </>
      }
    />
  );
}
