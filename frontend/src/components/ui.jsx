import { CheckCircle, Info, X } from "@phosphor-icons/react";
import { useEffect } from "react";

export function Modal({ close, eyebrow, title, children, wide = false }) {
  useEffect(() => {
    const escape = event => event.key === "Escape" && close();
    addEventListener("keydown", escape);
    return () => removeEventListener("keydown", escape);
  }, [close]);
  return <div className="modal-backdrop" onMouseDown={close}>
    <section className={`modal ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-labelledby="dialog-title" onMouseDown={event => event.stopPropagation()}>
      <div className="modal-head"><div><p className="eyebrow">{eyebrow}</p><h2 id="dialog-title">{title}</h2></div><button type="button" className="icon" aria-label="Close dialog" onClick={close}><X /></button></div>
      {children}
    </section>
  </div>;
}

export function Toast({ message, close }) {
  useEffect(() => { const timer = setTimeout(close, 3200); return () => clearTimeout(timer); }, [message, close]);
  return <div className="toast" role="status"><CheckCircle weight="fill" /><span><strong>Change saved</strong><small>{message}</small></span><button onClick={close} aria-label="Dismiss notification"><X /></button></div>;
}

export const EmptyState = ({ title = "Nothing found", text = "Try changing your search or filters." }) => <div className="empty-state"><Info /><strong>{title}</strong><small>{text}</small></div>;
