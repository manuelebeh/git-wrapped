import type { Metadata, Viewport } from "next";
import { Archivo, Geist, Geist_Mono } from "next/font/google";
import { locale } from "next/root-params";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { IntroProvider } from "@/components/intro/IntroProvider";
import { routing } from "@/i18n/routing";
import "../globals.css";
import { siteUrl } from "@/lib/site";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});
// Display face (docs/design.md §3): variable weight and width (62% to 125%).
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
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
  return (
    <html
      lang={await locale()}
      className={`${geistSans.variable} ${geistMono.variable} ${archivo.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <NextIntlClientProvider>
          <IntroProvider>{children}</IntroProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
