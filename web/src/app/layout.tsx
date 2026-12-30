import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// The same font as holidayplanner.agency
const overused = localFont({
  variable: "--font-overused",
  src: [
    { path: "./fonts/OverusedGrotesk-400.woff2", weight: "400" },
    { path: "./fonts/OverusedGrotesk-500.woff2", weight: "500" },
    { path: "./fonts/OverusedGrotesk-600.woff2", weight: "600" },
    { path: "./fonts/OverusedGrotesk-700.woff2", weight: "700" },
  ],
});

export const metadata: Metadata = {
  title: "Holiday Planner CRM",
  description: "Enquiries, quotes and trip setup",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={overused.variable}>
      <body>{children}</body>
    </html>
  );
}
