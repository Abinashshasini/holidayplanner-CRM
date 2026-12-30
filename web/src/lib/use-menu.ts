"use client";

import { useEffect, useRef, useState } from "react";

// Something that opens under a button. A click outside or the Escape key closes it.
export function useMenu<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setIsOpen(false);
    const onPress = (event: PointerEvent) => !ref.current?.contains(event.target as Node) && setIsOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPress);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPress);
    };
  }, [isOpen]);

  return { ref, isOpen, setIsOpen };
}
