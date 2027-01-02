"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "./button";
import { Form } from "./form";
import { useToast } from "./toast";

type DialogProps = {
  title: string;
  isWide?: boolean; // for something to read, like a PDF: it fills almost the whole screen
  onClose: () => void;
  children: React.ReactNode;
};

// The browser's own <dialog> handles the Escape key and keeps the focus inside
export function Dialog({ title, isWide = false, onClose, children }: DialogProps) {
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
      className={`m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-hidden rounded-box bg-white text-ink shadow-menu backdrop:bg-ink/40 ${isWide ? "max-w-7xl" : "max-w-xl"}`}
    >
      <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-7">
          <h2 id={titleId} className="text-xl font-semibold text-balance">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-band"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className={`scroll-pt-6 scroll-pb-24 overflow-y-auto ${isWide ? "p-4 sm:p-5" : "p-5 sm:p-7"}`}>{children}</div>
      </div>
    </dialog>
  );
}

type FormDialogProps = DialogProps & {
  submitLabel: string;
  onSubmit: (data: FormData) => Promise<unknown>;
};

export function FormDialog({ title, onClose, onSubmit, children, submitLabel }: FormDialogProps) {
  const toast = useToast();

  async function submit(data: FormData) {
    await onSubmit(data); // an error stops here, and the form shows it
    toast("Saved");
  }

  return (
    <Dialog title={title} onClose={onClose}>
      <Form footer="dialog" onCancel={onClose} onSubmit={submit} submitLabel={submitLabel}>
        {children}
      </Form>
    </Dialog>
  );
}

type ConfirmProps = { title: string; message: string; onConfirm: () => Promise<unknown>; onClose: () => void };

export function DeleteDialog({ title, message, onConfirm, onClose }: ConfirmProps) {
  const toast = useToast();
  const [error, setError] = useState<string>();
  const [deleting, setDeleting] = useState(false);

  async function confirm() {
    setDeleting(true);
    setError(undefined);
    try {
      await onConfirm();
      toast("Deleted");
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
        <p role="alert" className="mt-4 rounded-box bg-danger-soft px-3 py-2 text-sm text-danger">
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
