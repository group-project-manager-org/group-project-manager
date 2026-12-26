import {ClerkProvider} from "@clerk/nextjs";
import type { Metadata } from "next";
import localFont from "next/font/local";
import { Anton, Patrick_Hand } from "next/font/google";
import { Analytics } from '@vercel/analytics/next';
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

// Condensed display face for big uppercase headings.
const display = Anton({ subsets: ["latin"], weight: "400", variable: "--font-display" });

// Handwriting for the notebook-paper task cards.
const hand = Patrick_Hand({ subsets: ["latin"], weight: "400", variable: "--font-hand" });

export const metadata: Metadata = {
  title: "Whatcha due in?",
  description: "Assign tasks. Track progress. Hit the deadline.",
  // What chat apps show when a link is shared.
  openGraph: {
    title: "Whatcha due in?",
    description: "Assign tasks. Track progress. Hit the deadline.",
    siteName: "Whatcha due in?",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${display.variable} ${hand.variable} antialiased`}
      >
        <ClerkProvider>
          {children}
        </ClerkProvider>
        <Analytics />
      </body>
    </html>
  );
}
