import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { locale } from "next/root-params";
import { type AbstractIntlMessages, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { IntroProvider } from "@/components/intro/IntroProvider";
import { pickMessages } from "@/i18n/pick-messages";
import { routing } from "@/i18n/routing";
import "../globals.css";
import { siteUrl } from "@/lib/site";

// Mona Sans, the only face (docs/design.md §3), through next/font: self-hosted, preloaded,
// with a size-adjusted fallback so the swap does not shift the layout. Variable file: width
// and weight axes. Licence: src/fonts/OFL.txt.
const monaSans = localFont({
  src: "../../fonts/MonaSansVF.woff2",
  variable: "--font-mona",
  weight: "200 900",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({
    locale: await locale(),
    namespace: "Metadata",
  });
  return {
    // Absolute URLs for link previews (og:image).
    metadataBase: new URL(siteUrl()),
    title: t("siteName"),
    description: t("siteDescription"),
  };
}

export const viewport: Viewport = {
  themeColor: "#0a0b1e",
  colorScheme: "dark",
  viewportFit: "cover",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function RootLayout({
  children,
}: LayoutProps<"/[locale]">) {
  const messages = await getMessages();
  const clientMessages = pickMessages(messages, [
    "Story",
    "Errors",
  ]) as AbstractIntlMessages;
  return (
    <html
      lang={await locale()}
      className={`${monaSans.variable} h-full antialiased`}
      // The landing's opening marks <html> before hydration (LogoSplash.tsx).
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <NextIntlClientProvider messages={clientMessages}>
          <IntroProvider>{children}</IntroProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
