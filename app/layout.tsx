import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import ToastContainer from "@/components/ui/Toast";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Habit Garden — Grow Your Habits",
  description:
    "A gamified habit tracker where every completed habit helps your virtual garden grow. Build streaks, earn XP, and unlock beautiful plants.",
  keywords: ["habit tracker", "gamification", "garden", "productivity", "streaks"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="bg-garden-50 text-gray-900 antialiased">
        {children}
        <ToastContainer />
      </body>
    </html>
  );
}
