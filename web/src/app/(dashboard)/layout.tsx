"use client";

import { DataView } from "@/components/list";
import { Sidebar } from "@/components/sidebar";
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
          <div className="min-h-dvh lg:flex">
            <Sidebar />
            <main className="min-w-0 flex-1 p-4 sm:p-8">
              <div className="mx-auto max-w-6xl">{children}</div>
            </main>
          </div>
        </UserProvider>
      )}
    </DataView>
  );
}
