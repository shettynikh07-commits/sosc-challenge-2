import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/fraunces";
import "./globals.css";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: {
    default: "OpenStart — find your first open-source fit",
    template: "%s | OpenStart",
  },
  description:
    "OpenStart helps students find beginner-friendly open-source repositories with explainable matches, readiness checks, and a first-contribution mission.",
  applicationName: "OpenStart",
  openGraph: {
    title: "OpenStart — find your first open-source fit",
    description:
      "A student-first open-source repository finder with explainable matches and a first-contribution mission.",
    type: "website",
  },
};

export const viewport = {
  themeColor: "#f5efe3",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <div className="site-shell">
          <SiteHeader />
          <div id="main-content">{children}</div>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
