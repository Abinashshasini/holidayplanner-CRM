import { Car, CalendarDays, CircleHelp, FileText, Home, Hotel, Inbox, MapPin, Settings, UserCog, Users, type LucideIcon } from "lucide-react";

export type NavLink = { href: string; label: string; icon: LucideIcon };

// Used every day, so always in view
export const mainLinks: NavLink[] = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/enquiries", label: "Enquiries", icon: Inbox },
  { href: "/quotes", label: "Quotes", icon: FileText },
  { href: "/customers", label: "Customers", icon: Users },
];

// Hotels, prices and people. Only an admin changes these, so only an admin sees the menu.
export const setupLinks: NavLink[] = [
  { href: "/hotels", label: "Hotels", icon: Hotel },
  { href: "/vehicles", label: "Vehicles", icon: Car },
  { href: "/day-templates", label: "Ready-made days", icon: CalendarDays },
  { href: "/places", label: "Cities and places", icon: MapPin },
  { href: "/users", label: "Users", icon: UserCog },
  { href: "/settings", label: "Settings", icon: Settings },
];

export const helpLink: NavLink = { href: "/help", label: "Help", icon: CircleHelp };

export const isCurrentPage = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);
