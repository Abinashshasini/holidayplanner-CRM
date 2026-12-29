"use client";

import { createContext, useContext } from "react";
import type { SessionUser } from "@/lib/types";

const UserContext = createContext<SessionUser | null>(null);

export const UserProvider = UserContext;

// Only hides buttons. The API is what really stops a sales user.
export function useUser() {
  const user = useContext(UserContext);
  if (!user) throw new Error("useUser must be used inside the dashboard");
  return { ...user, isAdmin: user.role === "admin" };
}
