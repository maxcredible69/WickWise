"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Native dialog in shadcn style. Escape and backdrop click close it. */
export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="ui-dialog"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby="ui-dialog-title"
    >
      <h2 id="ui-dialog-title">{title}</h2>
      <div className="ui-dialog__body">{children}</div>
    </dialog>
  );
}
