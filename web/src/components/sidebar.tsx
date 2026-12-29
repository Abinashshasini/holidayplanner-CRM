"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { api, goToLogin } from "@/lib/api";
import { useUser } from "./user-context";

const sections = [
  {
    title: "Sales",
    links: [
      { href: "/enquiries", label: "Enquiries" },
      { href: "/customers", label: "Customers" },
    ],
  },
  {
    title: "Trip setup",
    links: [
      { href: "/cities", label: "Cities" },
      { href: "/places", label: "Places" },
      { href: "/day-templates", label: "Day templates" },
      { href: "/hotels", label: "Hotels" },
      { href: "/vehicles", label: "Vehicles" },
    ],
  },
  {
    title: "Admin",
    adminOnly: true,
    links: [
      { href: "/users", label: "Users" },
      { href: "/settings", label: "Settings" },
    ],
  },
];

export function Sidebar() {
  const user = useUser();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false); // only matters on a phone

  async function logout() {
    await api("/auth/logout", { method: "POST" }).catch(() => undefined);
    goToLogin();
  }

  return (
    <aside className="bg-lagoon-dark text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-56 lg:shrink-0 lg:flex-col lg:overflow-y-auto">
      <div className="flex items-center justify-between px-5 py-4">
        <Link href="/enquiries" className="text-lg font-bold tracking-tight">
          Holiday CRM
        </Link>
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className="min-h-9 rounded-md border border-white/30 px-3 text-sm lg:hidden"
        >
          Menu
        </button>
      </div>
      <div className={`${isOpen ? "flex" : "hidden"} flex-1 flex-col px-3 pb-4 lg:flex`}>
        <nav aria-label="Main" className="flex-1 space-y-5">
          {sections
            .filter((section) => !section.adminOnly || user.isAdmin)
            .map((section) => (
              <div key={section.title}>
                <p className="px-2 pb-1 text-xs text-white/65">{section.title}</p>
                {section.links.map(({ href, label }) => {
                  const isCurrent = pathname.startsWith(href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      aria-current={isCurrent ? "page" : undefined}
                      onClick={() => setIsOpen(false)}
                      className={`block rounded-md px-2 py-1.5 text-sm font-medium focus-visible:outline-marigold ${
                        isCurrent ? "bg-marigold text-lagoon-dark" : "text-white/90 hover:bg-white/10"
                      }`}
                    >
                      {label}
                    </Link>
                  );
                })}
              </div>
            ))}
        </nav>
        <div className="mt-6 border-t border-white/20 px-2 pt-4 text-sm">
          <p className="truncate font-semibold">{user.name}</p>
          <p className="mb-2 text-white/65">{user.isAdmin ? "Admin" : "Sales"}</p>
          <div className="flex gap-4">
            <Link href="/account" onClick={() => setIsOpen(false)} className="hover:underline">
              Password
            </Link>
            <button type="button" onClick={logout} className="hover:underline">
              Log out
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
