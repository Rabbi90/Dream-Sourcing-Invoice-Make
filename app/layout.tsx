import type { Metadata } from "next";
import { cookies } from "next/headers";
import { isTheme, THEME_COOKIE } from "@/lib/theme";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dream Sourcing Invoice Maker",
  description: "Create branded bills and delivery challans from reusable templates.",
  other: {
    "codex-preview": "development",
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const saved = (await cookies()).get(THEME_COOKIE)?.value;
  return (
    <html lang="en" data-theme={isTheme(saved) ? saved : "day"}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
