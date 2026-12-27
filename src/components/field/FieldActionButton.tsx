"use client";

import {
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { FieldCompassSpinner } from "@/components/field/FieldActionMarks";

export type FieldActionPhase = "idle" | "pending" | "success" | "error";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> & {
  variant?: "primary" | "ghost" | "destructive";
  idleLabel: ReactNode;
  pendingLabel?: ReactNode;
  successLabel?: ReactNode;
  errorLabel?: ReactNode;
  phase?: FieldActionPhase;
  successMs?: number;
  onAction?: () => void | Promise<void>;
  onClick?: ButtonHTMLAttributes<HTMLButtonElement>["onClick"];
};

function FieldButtonCheck() {
  return (
    <svg className="field-button-check" viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
      <path
        className="field-ink-check"
        d="M3.2 8.3 6.4 11.4 12.8 4.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FieldActionButton({
  variant = "primary",
  idleLabel,
  pendingLabel,
  successLabel,
  errorLabel,
  phase,
  successMs = 1400,
  onAction,
  onClick,
  className,
  disabled,
  type = "button",
  ...rest
}: Props) {
  const [internalPhase, setInternalPhase] = useState<FieldActionPhase>("idle");
  const settleRef = useRef<number | null>(null);
  const current = phase ?? internalPhase;
  const busy = current === "pending";

  useEffect(
    () => () => {
      if (settleRef.current != null) window.clearTimeout(settleRef.current);
    },
    [],
  );

  const settle = (next: FieldActionPhase) => {
    setInternalPhase(next);
    if (settleRef.current != null) window.clearTimeout(settleRef.current);
    if (next === "success" || next === "error") {
      settleRef.current = window.setTimeout(() => {
        setInternalPhase("idle");
        settleRef.current = null;
      }, successMs);
    }
  };

  const label =
    current === "pending"
      ? (pendingLabel ?? idleLabel)
      : current === "success"
        ? (successLabel ?? idleLabel)
        : current === "error"
          ? (errorLabel ?? idleLabel)
          : idleLabel;

  return (
    <button
      {...rest}
      type={type}
      disabled={disabled || busy}
      data-phase={current}
      className={`field-action-btn field-action-btn-${variant} ${className ?? ""}`}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || type === "submit" || !onAction || busy) return;
        settle("pending");
        void Promise.resolve()
          .then(() => onAction())
          .then(() => settle("success"))
          .catch(() => settle("error"));
      }}
    >
      {current === "pending" ? <FieldCompassSpinner /> : null}
      {current === "success" ? <FieldButtonCheck /> : null}
      <span className="field-action-btn-label">{label}</span>
    </button>
  );
}
