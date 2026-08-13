import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000",
  ),
  title: {
    default: "Expansion Draft Room",
    template: "%s | Expansion Draft Room",
  },
  description:
    "A factual, rules-based NBA expansion draft simulator. You make every pick.",
  openGraph: {
    title: "Build the NBA's Next Team",
    description:
      "Create an expansion franchise, explore the available player pool, and make every pick yourself.",
    type: "website",
    images: [{ url: "/og.png", width: 1728, height: 909, alt: "Build the NBA's Next Team — Expansion Draft Room" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Build the NBA's Next Team",
    description: "Data, not opinions. You are the expansion GM.",
    images: ["/og.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        {children}
      </body>
    </html>
  );
}
