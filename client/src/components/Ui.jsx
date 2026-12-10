import { useEffect, useRef } from "react";
import { AlertCircle, CheckCircle2, LoaderCircle, Waypoints, X } from "lucide-react";

export function Brand() {
  return <div className="flex items-center gap-2.5 font-semibold tracking-tight"><span className="brand-icon"><Waypoints size={19} /></span> FlowLock<span className="text-muted font-normal">Kanban</span></div>;
}

export function Feedback({ tone = "loading", children }) {
  const Icon = tone === "error" ? AlertCircle : tone === "success" ? CheckCircle2 : LoaderCircle;
  return <div className={`feedback feedback-${tone}`} role={tone === "error" ? "alert" : "status"}><Icon size={16} className={tone === "loading" ? "spin" : ""} /> <span>{children}</span></div>;
}

export function EmptyState({ icon: Icon, title, children }) {
  return <div className="empty-state"><Icon size={23} /><h2 className="text-sm font-semibold text-ink">{title}</h2>{children}</div>;
}

export function Modal({ title, children, onClose, busy = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} aria-label={title} className="modal" onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}>
      <header className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        <button type="button" className="icon-button" aria-label="Close dialog" disabled={busy} onClick={onClose}><X size={17} /></button>
      </header>
      {children}
    </dialog>
  );
}

export function ConfirmDialog({ title, children, onClose, onConfirm, busy, error }) {
  return (
    <Modal title={title} onClose={onClose} busy={busy}>
      <p className="text-muted text-sm leading-relaxed">{children}</p>
      {error && <Feedback tone="error">{error}</Feedback>}
      <div className="dialog-actions">
        <button type="button" className="btn" disabled={busy} onClick={onClose}>Cancel</button>
        <button type="button" className="btn danger" disabled={busy} onClick={onConfirm}>{busy ? "Deleting…" : "Delete"}</button>
      </div>
    </Modal>
  );
}
