import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

const ConfirmContext = createContext(null);

// Global confirm-dialog host: a single modal instance mounted once, exposing
// confirm(message) => Promise<boolean> to any component via useConfirm().
// Replaces window.confirm() so destructive actions (close position, delete
// transaction/alert, remove from a list) get a styled dialog instead of the
// browser's native prompt.
export function ConfirmProvider({ children }) {
  const [request, setRequest] = useState(null);
  const resolveRef = useRef(null);
  const confirmButtonRef = useRef(null);

  const confirm = useCallback((message, options = {}) => {
    return new Promise((resolve) => {
      resolveRef.current = resolve;
      setRequest({
        title: options.title ?? "Confirm removal",
        message,
        danger: options.danger ?? true,
        confirmLabel: options.confirmLabel ?? "Remove",
      });
    });
  }, []);

  const settle = useCallback((result) => {
    resolveRef.current?.(result);
    resolveRef.current = null;
    setRequest(null);
  }, []);

  useEffect(() => {
    if (!request) return;
    confirmButtonRef.current?.focus();

    function handleKeyDown(e) {
      if (e.key === "Escape") settle(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [request, settle]);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {request ? (
        <div className="confirm-backdrop" onMouseDown={() => settle(false)}>
          <div
            className="confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="confirm-header">
              <h3 id="confirm-title">{request.title}</h3>
              <button type="button" className="confirm-close" aria-label="Cancel" onClick={() => settle(false)}>
                ×
              </button>
            </div>
            <p id="confirm-message">{request.message}</p>
            <div className="confirm-actions">
              <button type="button" className="confirm-cancel" onClick={() => settle(false)}>
                Cancel
              </button>
              <button
                type="button"
                ref={confirmButtonRef}
                className={request.danger ? "confirm-danger" : "confirm-ok"}
                onClick={() => settle(true)}
              >
                {request.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error("useConfirm must be used within a ConfirmProvider");
  return confirm;
}
