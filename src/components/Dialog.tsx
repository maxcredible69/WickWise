"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

/** Native dialog. Escape and a click on the backdrop close it. Styles: shell.css (wd-dialog). */
export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="wd-dialog"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby={titleId}
    >
      <h2 id={titleId}>{title}</h2>
      <div className="wd-dialog__body">{children}</div>
    </dialog>
  );
}
