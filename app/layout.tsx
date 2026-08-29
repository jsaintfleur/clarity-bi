import type { Metadata } from "next";
import "./globals.css";
import "./geography.css";

export const metadata: Metadata = {
  title: "VenturePath — From Business Idea to Launch Plan",
  description: "Turn your small-business idea into an industry-informed launch plan, unit economics, sales targets, and an investor-ready path.",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body>{children}</body></html>;
}
