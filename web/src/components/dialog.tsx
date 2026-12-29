"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "./button";
import { Form } from "./form";

type DialogProps = { title: string; onClose: () => void; children: React.ReactNode };

// The browser's own <dialog> handles the Escape key and keeps the focus inside
export function Dialog({ title, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-xl rounded-xl bg-white p-6 text-ink shadow-xl backdrop:bg-lagoon-dark/40"
    >
      <h2 id={titleId} className="mb-4 text-lg font-bold text-balance">
        {title}
      </h2>
      {children}
    </dialog>
  );
}

type FormDialogProps = DialogProps & {
  submitLabel: string;
  onSubmit: (data: FormData) => Promise<unknown>;
};

export function FormDialog({ title, onClose, children, ...form }: FormDialogProps) {
  return (
    <Dialog title={title} onClose={onClose}>
      <Form onCancel={onClose} {...form}>
        {children}
      </Form>
    </Dialog>
  );
}

type ConfirmProps = { title: string; message: string; onConfirm: () => Promise<unknown>; onClose: () => void };

export function DeleteDialog({ title, message, onConfirm, onClose }: ConfirmProps) {
  const [error, setError] = useState<string>();
  const [deleting, setDeleting] = useState(false);

  async function confirm() {
    setDeleting(true);
    setError(undefined);
    try {
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Dialog title={title} onClose={onClose}>
      <p className="text-sm text-muted">{message}</p>
      {error && (
        <p role="alert" className="mt-4 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="danger" onClick={confirm} disabled={deleting}>
          {deleting ? "Deleting…" : "Delete"}
        </Button>
      </div>
    </Dialog>
  );
}
