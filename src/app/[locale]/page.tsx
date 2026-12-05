import { getTranslations } from "next-intl/server";

// Landing: username and year, and how to include private contributions (US-01, US-02).
export default async function HomePage() {
  const t = await getTranslations("Home");
  return (
    <main className="flex flex-1 items-center justify-center">
      <h1 className="type-display text-5xl text-key">{t("title")}</h1>
    </main>
  );
}
