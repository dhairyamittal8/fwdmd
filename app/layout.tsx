import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Nav from "@/components/nav";
import TextSize from "@/components/text-size";
import { UiLangProvider } from "@/components/ui-lang";
import { Footer, SkipLink } from "@/components/site-chrome";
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
  title: "FwdMD",
  description: "Check health WhatsApp forwards against trusted sources such as WHO, the NHS, India's health ministry and published fact-checks.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background min-h-screen flex flex-col`}
      >
        <UiLangProvider>
          <SkipLink />
          <TextSize />
          <Nav />
          <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 pb-24">
            {children}
          </main>
          <Footer />
        </UiLangProvider>
      </body>
    </html>
  );
}
