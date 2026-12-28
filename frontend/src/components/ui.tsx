import { useEffect, useRef, type ReactNode } from 'react';
import type { Ticket } from '../types';
import { STATE_LABELS } from '../types';

export const PriorityBadge = ({ p }: { p: number }) => (
  <span className={`badge p${p}`} aria-label={`Priority ${p}`}>
    P{p}
  </span>
);
export const StateBadge = ({ s }: { s: Ticket['state'] }) => (
  <span className="badge state">{STATE_LABELS[s]}</span>
);
export function SlaBadge({ ticket }: { ticket: Ticket }) {
  const s = ticket.sla;
  if (s.paused) return <span className="badge near">SLA paused</span>;
  if (s.resolution_breached) return <span className="badge breached">SLA breached</span>;
  if (s.state === 'near_breach') return <span className="badge near">SLA at risk</span>;
  if (s.state === 'met') return <span className="badge ok">SLA met</span>;
  return <span className="badge ok">SLA on track</span>;
}
export const Avatar = ({ name }: { name: string }) => (
  <span className="avatar" aria-hidden="true">
    {name
      .split(' ')
      .map((w) => w[0])
      .slice(0, 2)
      .join('')}
  </span>
);
export function Skeletons({ n = 5 }: { n?: number }) {
  return (
    <div className="grid" aria-busy="true" aria-label="Loading">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="skeleton" style={{ height: 44 }} />
      ))}
    </div>
  );
}
export const Empty = ({ title, hint }: { title: string; hint?: string }) => (
  <div className="empty">
    <div className="big" aria-hidden="true">
      ○
    </div>
    <p>
      <strong>{title}</strong>
    </p>
    {hint && <p>{hint}</p>}
  </div>
);
export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) ref.current?.focus();
  }, [open]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    if (open) window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onCancel]);
  if (!open) return null;
  return (
    <div className="dialog-back" onClick={onCancel}>
      <div
        className="dialog"
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{ marginTop: 0 }}>{title}</h2>
        <p className="muted">{body}</p>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="btn secondary" onClick={onCancel}>
            Cancel
          </button>
          <button ref={ref} className="btn danger" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (open) window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="dialog-back" onClick={onClose}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="spread">
          <h2 style={{ margin: 0 }}>{title}</h2>
          <button className="btn ghost small" onClick={onClose} aria-label="Close dialog">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
export const PageHead = ({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) => (
  <div className="topbar">
    <div>
      <h1>{title}</h1>
      {subtitle && <p className="subtitle">{subtitle}</p>}
    </div>
    {actions && <div className="row">{actions}</div>}
  </div>
);
