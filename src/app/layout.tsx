import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import { ConfirmProvider } from "@/components/ConfirmDialog";
import { AppShell } from "@/components/AppShell";
import { RegisterSW } from "@/components/RegisterSW";
import { ThemeProvider } from "@/components/ThemeProvider";
import { StoreProvider } from "@/context/StoreContext";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "YarnTime — crochet & knitting tracker",
  description:
    "Track crochet and knitting projects, log sessions with a stopwatch, and keep patterns handy across devices.",
  applicationName: "YarnTime",
  appleWebApp: {
    capable: true,
    // default avoids iOS eating the first tap near the top nav
    statusBarStyle: "default",
    title: "YarnTime",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  // Runtime theme toggle replaces this with a single non-media tag.
  themeColor: "#faf7f1",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

const themeBootScript = `
(function () {
  try {
    var dark = localStorage.getItem("yarntime-theme") === "dark";
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
    var color = dark ? "#121612" : "#faf7f1";
    document.documentElement.style.backgroundColor = color;
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) {
      m.parentNode && m.parentNode.removeChild(m);
    });
    var meta = document.createElement("meta");
    meta.setAttribute("name", "theme-color");
    meta.setAttribute("content", color);
    document.head.insertBefore(meta, document.head.firstChild);
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body
        className={`${fraunces.variable} ${dmSans.variable} antialiased font-sans`}
      >
        <RegisterSW />
        <ThemeProvider>
          <ConfirmProvider>
            <StoreProvider>
              <AppShell>{children}</AppShell>
            </StoreProvider>
          </ConfirmProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
