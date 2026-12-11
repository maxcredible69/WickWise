"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Native dialog: surface-raised, radius-lg, shadow-pop. Escape and backdrop click close it. */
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
      className="ww-dialog"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby="ww-dialog-title"
    >
      <h2 id="ww-dialog-title" className="title">
        {title}
      </h2>
      <div className="ww-dialog__body">{children}</div>
    </dialog>
  );
}
