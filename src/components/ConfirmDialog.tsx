"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

type ConfirmOptions = {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
};

type ConfirmFn = (options: ConfirmOptions | string) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

type Pending = ConfirmOptions & {
  resolve: (value: boolean) => void;
};

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const pendingRef = useRef<Pending | null>(null);

  const confirm = useCallback<ConfirmFn>((options) => {
    const opts: ConfirmOptions =
      typeof options === "string" ? { message: options } : options;
    return new Promise<boolean>((resolve) => {
      const next: Pending = {
        title: opts.title ?? "Are you sure?",
        message: opts.message,
        confirmLabel: opts.confirmLabel ?? "Delete",
        cancelLabel: opts.cancelLabel ?? "Cancel",
        resolve,
      };
      pendingRef.current = next;
      setPending(next);
    });
  }, []);

  const close = useCallback((value: boolean) => {
    pendingRef.current?.resolve(value);
    pendingRef.current = null;
    setPending(null);
  }, []);

  useEffect(() => {
    if (!pending) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [pending]);

  const value = useMemo(() => confirm, [confirm]);

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      {pending && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto overscroll-contain bg-ink/40 px-4 py-6"
          role="presentation"
          onClick={() => close(false)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
            className="my-auto w-full max-w-sm rounded-2xl border border-sage/25 bg-cream p-5 shadow-[0_20px_50px_-20px_var(--shadow)]"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="confirm-title"
              className="font-[family-name:var(--font-fraunces)] text-xl text-ink"
            >
              {pending.title}
            </h2>
            <p id="confirm-message" className="mt-2 text-sm text-muted">
              {pending.message}
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => close(false)}
                className="btn-secondary rounded-xl px-4 py-2.5 text-base font-medium"
              >
                {pending.cancelLabel}
              </button>
              <button
                type="button"
                onClick={() => close(true)}
                className="rounded-xl bg-danger px-4 py-2.5 text-base font-medium text-cream transition hover:bg-danger/90"
              >
                {pending.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error("useConfirm must be used within ConfirmProvider");
  }
  return ctx;
}
