import type { Metadata, Viewport } from "next";
import { Geist, Space_Grotesk } from "next/font/google";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Six Degrees of Obscurity | A daily connection game",
  description:
    "Two things that seem unrelated. Thirty seconds to bridge them. The rarer your connection, the higher you score. A new puzzle every day.",
  openGraph: {
    title: "Six Degrees of Obscurity",
    description: "Bridge two unrelated things. The rarer the link, the better.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#07080b",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${spaceGrotesk.variable} bg-background h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
