"use client";

import { useEffect, useState } from "react";

export type PdfFile = { file: File; url: string };

// A phone and Windows refuse some characters in a file name
const cleanName = (name: string) =>
  name
    .replace(/[^\p{L}\p{M}\p{N} ._-]/gu, " ")
    .replace(/ +/g, " ")
    .trim() + ".pdf";

// Makes a PDF in the browser. The library is big, so it is loaded only when a page needs it.
// "load" must be a function outside the component, or the PDF is made again and again.
export function usePdf<T>(data: T, name: string, load: (data: T) => Promise<React.ReactElement>) {
  const [result, setResult] = useState<PdfFile>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let url: string | undefined;
    let isCurrent = true;

    async function make() {
      const [{ pdf }, element] = await Promise.all([import("@react-pdf/renderer"), load(data)]);
      const blob = await pdf(element as Parameters<typeof pdf>[0]).toBlob();
      if (!isCurrent) return;
      const file = new File([blob], cleanName(name), { type: "application/pdf" });
      url = URL.createObjectURL(file);
      setResult({ file, url });
    }

    make().catch((err) => {
      console.error(err);
      if (isCurrent) setFailed(true);
    });
    return () => {
      isCurrent = false;
      if (url) URL.revokeObjectURL(url); // gives the memory back
    };
  }, [data, name, load]);

  return { pdf: result, failed };
}

export function downloadPdf({ file, url }: PdfFile) {
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
}

// "shared": the phone sent the file itself. "downloaded": a computer cannot hand a file to
// WhatsApp, so the PDF is saved and the chat is opened. "closed": they changed their mind.
export async function sendPdf(pdf: PdfFile, phone: string, text: string): Promise<"shared" | "downloaded" | "closed"> {
  const isPhone = window.matchMedia("(pointer: coarse)").matches;
  if (isPhone && navigator.canShare?.({ files: [pdf.file] })) {
    try {
      await navigator.share({ files: [pdf.file], text });
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return "closed";
      throw err;
    }
  }
  downloadPdf(pdf);
  window.open(`https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  return "downloaded";
}

export const ATTACH_NOTICE = "The PDF is in your downloads. Attach it in the WhatsApp chat that just opened.";
