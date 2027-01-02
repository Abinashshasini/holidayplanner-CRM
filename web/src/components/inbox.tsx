"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect } from "react";
import { useApi } from "@/lib/use-api";

type Counts = {
  waiting: number; // enquiries that an admin still has to give to a person
  newForMe: number; // given to me, and I did not open them yet
};
type Inbox = Counts & { refresh: () => void };

const InboxContext = createContext<Inbox>({ waiting: 0, newForMe: 0, refresh: () => undefined });

// The numbers in the menu and on Home. Call refresh() after you give an enquiry to someone.
export const useInbox = () => useContext(InboxContext);

const SECONDS = 60;

export function InboxProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data, reload } = useApi<Counts>("/enquiries/inbox");

  // Asks again on every page, and every minute for someone who leaves the page open
  useEffect(() => {
    reload();
    const timer = setInterval(() => {
      if (!document.hidden) reload();
    }, SECONDS * 1000);
    return () => clearInterval(timer);
  }, [pathname, reload]);

  return <InboxContext value={{ waiting: data?.waiting ?? 0, newForMe: data?.newForMe ?? 0, refresh: reload }}>{children}</InboxContext>;
}
