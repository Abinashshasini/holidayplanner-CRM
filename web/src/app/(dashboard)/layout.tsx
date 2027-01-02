"use client";

import { Suspense } from "react";
import { InboxProvider } from "@/components/inbox";
import { DataView } from "@/components/list";
import { ToastProvider } from "@/components/toast";
import { TopBar } from "@/components/top-bar";
import { UserProvider } from "@/components/user-context";
import type { SessionUser } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Not logged in? Then api() sends the browser to /login.
  const me = useApi<SessionUser>("/auth/me");

  return (
    <DataView state={me}>
      {(user) => (
        <UserProvider value={user}>
          <ToastProvider>
            <InboxProvider>
              <TopBar />
              <main className="px-3 pt-6 pb-20 sm:px-6 lg:ml-60">
                {/* Next.js needs <Suspense> around pages that read the ?query part of the address */}
                <div className="mx-auto max-w-[88rem]">
                  <Suspense>{children}</Suspense>
                </div>
              </main>
            </InboxProvider>
          </ToastProvider>
        </UserProvider>
      )}
    </DataView>
  );
}
