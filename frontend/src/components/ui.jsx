import { CheckCircle, X } from "@phosphor-icons/react";

export function Toast({ message, close }) {
  return (
    <div className="toast" role="status" aria-live="polite">
      <CheckCircle weight="fill" />
      <span>{message}</span>
      <button className="icon" type="button" aria-label="Dismiss notification" onClick={close}>
        <X />
      </button>
    </div>
  );
}
