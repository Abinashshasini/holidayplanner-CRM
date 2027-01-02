"use client";

import { KeyRound, LogOut, Menu, Plus } from "lucide-react";
import Link from "next/link";
import { api, goToLogin } from "@/lib/api";
import { useMenu } from "@/lib/use-menu";
import { Avatar } from "./avatar";
import { ButtonLink } from "./button";
import { useInbox } from "./inbox";
import { SearchBox } from "./search-box";
import { Sidebar } from "./sidebar";
import { useUser } from "./user-context";

const menu = "absolute top-full z-10 mt-2 rounded-box bg-white py-2 text-ink shadow-menu";
const menuRow = "flex w-full items-center gap-4 px-4 py-3 text-left text-sm hover:bg-band";

async function logout() {
  await api("/auth/logout", { method: "POST" }).catch(() => undefined);
  goToLogin();
}

function UserMenu() {
  const user = useUser();
  const { ref, isOpen, setIsOpen } = useMenu();
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-label="Your account"
        onClick={() => setIsOpen(!isOpen)}
        className="block rounded-full"
      >
        <Avatar name={user.name} size="size-10 text-sm" />
      </button>
      {isOpen && (
        <div className={`${menu} right-0 w-56`}>
          <p className="border-b border-line px-4 pt-2 pb-3 text-sm">
            <span className="block truncate font-medium">{user.name}</span>
            <span className="text-muted">{user.isAdmin ? "Admin" : "Sales"}</span>
          </p>
          <Link href="/account" onClick={() => setIsOpen(false)} className={`${menuRow} mt-2`}>
            <KeyRound aria-hidden className="size-4.5 text-muted" strokeWidth={1.75} />
            Change password
          </Link>
          <button type="button" onClick={logout} className={menuRow}>
            <LogOut aria-hidden className="size-4.5 text-muted" strokeWidth={1.75} />
            Log out
          </button>
        </div>
      )}
    </div>
  );
}

// The bar on top, and the menu on the left
export function TopBar() {
  const { ref, isOpen, setIsOpen } = useMenu(); // the phone menu
  const inbox = useInbox();

  return (
    <>
      <header className="sticky top-0 z-20 bg-white px-3 shadow-card sm:px-6 lg:ml-60">
        <div className="flex h-16 items-center gap-3">
          <button
            type="button"
            aria-label="Open the menu"
            onClick={() => setIsOpen(true)}
            className="relative -ml-1 grid size-11 place-items-center rounded-full hover:bg-band lg:hidden"
          >
            <Menu className="size-6" />
            {/* The number is inside the closed menu, so this dot says that there is one */}
            {inbox.waiting + inbox.newForMe > 0 && (
              <span aria-hidden className="absolute top-1.5 right-1.5 size-3 rounded-full border-2 border-white bg-primary" />
            )}
          </button>
          <span className="mr-auto text-lg font-semibold md:hidden">Holiday Planner</span>
          <SearchBox className="mr-auto hidden w-full max-w-md md:block" />
          <ButtonLink href="/quotes/new" aria-label="New quote" className="max-sm:size-11 max-sm:p-0!">
            <Plus aria-hidden className="size-5 text-primary" />
            <span className="hidden sm:inline">New quote</span>
          </ButtonLink>
          <UserMenu />
        </div>
      </header>
      {/* On a phone there is no room beside the buttons, so the search gets its own line. It scrolls away with the page. */}
      <SearchBox className="z-10 mx-3 mt-3 -mb-3 sm:mx-6 md:hidden" />
      <div ref={ref}>
        <Sidebar isOpen={isOpen} onClose={() => setIsOpen(false)} />
      </div>
    </>
  );
}
