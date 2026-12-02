import type { Metadata, Viewport } from "next";
import { A11yProvider } from "@/components/A11yProvider";
import { themeScript } from "@/lib/theme";
// Self-hosted fonts (no request to Google at runtime or build time).
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource-variable/newsreader/index.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://sydney-patel.vercel.app"),
  title: "Sydney Patel — Software Engineer",
  description:
      "Software engineer and Cornell Tech M.Eng student building full-stack and AI projects that are easy to use.",
  openGraph: {
    title: "Sydney Patel",
    description: "Software engineer and Cornell Tech M.Eng student building full-stack and AI projects that are easy to use.",
    url: "/",
    type: "website",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#F7F3EA",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <A11yProvider>{children}</A11yProvider>
      </body>
    </html>
  );
}
