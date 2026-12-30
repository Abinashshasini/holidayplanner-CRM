"use client";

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
            <TopBar />
            <main className="px-3 pt-6 pb-20 sm:px-6 lg:ml-60">
              <div className="mx-auto max-w-[88rem]">{children}</div>
            </main>
          </ToastProvider>
        </UserProvider>
      )}
    </DataView>
  );
}
