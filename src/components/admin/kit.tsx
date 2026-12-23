"use client";
import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import clsx from "clsx";

export type ActionResult = { ok: boolean; message: string } | null;
type Action = (prev: ActionResult, fd: FormData) => Promise<ActionResult>;

/** A form bound to a server action that shows its success / error message. */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess,
  confirm: confirmText,
}: {
  action: Action;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  confirm?: string;
}) {
  const [state, formAction] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form
      ref={ref}
      action={formAction}
      className={className}
      onSubmit={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault();
      }}
    >
      {children}
      {state?.message && (
        <p className={clsx("mt-2 rounded-lg px-3 py-2 text-xs", state.ok ? "bg-forest/10 text-forest" : "bg-red-50 text-red-700")} role="status">
          {state.message}
        </p>
      )}
    </form>
  );
}

export function Submit({ children, variant = "primary", className }: { children: React.ReactNode; variant?: "primary" | "outline" | "danger" | "ghost"; className?: string }) {
  const { pending } = useFormStatus();
  const styles = {
    primary: "btn-primary",
    outline: "btn-outline",
    danger: "btn border border-red-200 text-red-700 hover:bg-red-50",
    ghost: "btn-ghost",
  };
  return (
    <button className={clsx(styles[variant], "px-4 py-2", className)} disabled={pending}>
      {pending ? "Saving…" : children}
    </button>
  );
}
