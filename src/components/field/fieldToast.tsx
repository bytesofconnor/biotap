"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  FieldCopySeal,
  FieldErrorMark,
  FieldStampMark,
  FieldSuccessSeal,
} from "@/components/field/FieldActionMarks";

export type FieldToastTone = "success" | "copy" | "destructive" | "error";

export type FieldToastInput = {
  message: string;
  tone?: FieldToastTone;
  durationMs?: number;
};

type FieldToastRecord = FieldToastInput & {
  id: number;
  tone: FieldToastTone;
};

type FieldToastContextValue = {
  showToast: (input: FieldToastInput | string) => void;
  dismissToast: () => void;
};

const FieldToastContext = createContext<FieldToastContextValue | null>(null);

const DEFAULT_DURATION_MS = 2800;

function normalizeToast(input: FieldToastInput | string): FieldToastInput {
  return typeof input === "string" ? { message: input, tone: "success" } : input;
}

function ToastGlyph({ tone }: { tone: FieldToastTone }) {
  if (tone === "copy") return <FieldCopySeal />;
  if (tone === "destructive") return <FieldStampMark />;
  if (tone === "error") return <FieldErrorMark />;
  return <FieldSuccessSeal />;
}

function FieldToastViewport({
  toast,
  onDismiss,
}: {
  toast: FieldToastRecord | null;
  onDismiss: () => void;
}) {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <div className="field-toast-slot" aria-live="polite" aria-relevant="additions text">
      {toast ? (
        <div
          key={toast.id}
          role="status"
          data-testid="field-toast"
          data-tone={toast.tone}
          className={`field-toast field-toast-${toast.tone}`}
        >
          <span className="field-toast-glyph" aria-hidden="true">
            <ToastGlyph tone={toast.tone} />
          </span>
          <p className="field-toast-message">{toast.message}</p>
          <button
            type="button"
            className="field-toast-dismiss"
            aria-label="Dismiss notification"
            onClick={onDismiss}
          >
            ×
          </button>
        </div>
      ) : null}
    </div>,
    document.body,
  );
}

export function FieldToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<FieldToastRecord | null>(null);
  const nextId = useRef(1);
  const timerRef = useRef<number | null>(null);

  const dismissToast = useCallback(() => {
    if (timerRef.current != null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (input: FieldToastInput | string) => {
      const next = normalizeToast(input);
      const record: FieldToastRecord = {
        id: nextId.current++,
        message: next.message,
        tone: next.tone ?? "success",
        durationMs: next.durationMs ?? DEFAULT_DURATION_MS,
      };
      if (timerRef.current != null) window.clearTimeout(timerRef.current);
      setToast(record);
      timerRef.current = window.setTimeout(() => {
        setToast((current) => (current?.id === record.id ? null : current));
        timerRef.current = null;
      }, record.durationMs);
    },
    [],
  );

  useEffect(() => () => {
    if (timerRef.current != null) window.clearTimeout(timerRef.current);
  }, []);

  const value = useMemo(() => ({ showToast, dismissToast }), [dismissToast, showToast]);

  return (
    <FieldToastContext.Provider value={value}>
      {children}
      <FieldToastViewport toast={toast} onDismiss={dismissToast} />
    </FieldToastContext.Provider>
  );
}

const NOOP_TOAST: FieldToastContextValue = {
  showToast: () => undefined,
  dismissToast: () => undefined,
};

export function useFieldToast(): FieldToastContextValue {
  return useContext(FieldToastContext) ?? NOOP_TOAST;
}
