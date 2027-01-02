"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { helpLink, isCurrentPage, mainLinks, setupLinks, type NavLink } from "@/lib/nav";
import { useInbox } from "./inbox";
import { useUser } from "./user-context";

type Props = {
  isOpen: boolean; // on a phone it slides in. On a computer it is always there.
  onClose: () => void;
};

export function Sidebar({ isOpen, onClose }: Props) {
  const { isAdmin } = useUser();
  const pathname = usePathname();
  const inbox = useInbox();
  const waiting = inbox.waiting + inbox.newForMe;

  const links = (items: NavLink[]) => (
    <ul className="space-y-0.5 p-3">
      {items.map(({ href, label, icon: Icon }) => {
        const isCurrent = isCurrentPage(pathname, href);
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onClose}
              aria-current={isCurrent ? "page" : undefined}
              className={`flex h-10 items-center gap-3 rounded-box px-3 outline-primary-light! text-[0.9375rem] ${isCurrent ? "bg-white font-medium text-ink" : "text-white/85 hover:bg-white/10 hover:text-white"}`}
            >
              <Icon aria-hidden className={`size-5 ${isCurrent ? "text-primary" : ""}`} strokeWidth={1.75} />
              {label}
              {href === "/enquiries" && waiting > 0 && (
                <span className="ml-auto grid h-6 min-w-6 place-items-center rounded-full bg-primary px-1.5 text-xs font-semibold text-white tabular-nums">
                  {waiting}
                  <span className="sr-only"> {isAdmin ? "to give to a person" : "new for you"}</span>
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      {isOpen && <div aria-hidden className="fixed inset-0 z-30 bg-ink/40 lg:hidden" />}
      <div
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col bg-ink transition-transform duration-200 lg:visible lg:translate-x-0 lg:shadow-none ${isOpen ? "shadow-menu" : "invisible -translate-x-full"}`}
      >
        <Link
          href="/home"
          onClick={onClose}
          className="flex h-16 shrink-0 items-center border-b border-white/15 px-5 outline-primary-light!"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- an SVG needs no resizing */}
          <img src="/logo-light.svg" alt="Holiday Planner" width={138} height={44} />
        </Link>
        <nav aria-label="Main" className="flex-1 divide-y divide-white/15 overflow-y-auto">
          {links(mainLinks)}
          {isAdmin && (
            <div>
              <p className="-mb-1 px-6 pt-4 text-sm text-primary-light">Setup</p>
              {links(setupLinks)}
            </div>
          )}
          {links([helpLink])}
        </nav>
      </div>
    </>
  );
}
