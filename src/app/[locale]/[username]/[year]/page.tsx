import { getTranslations } from "next-intl/server";

// The Wrapped: public GitHub data, read with the server token and cached (docs/architecture.md §4).
export default async function WrappedPage({
  params,
}: PageProps<"/[locale]/[username]/[year]">) {
  const { username, year } = await params;
  const t = await getTranslations("Story");
  return (
    <main className="flex flex-1 items-center justify-center">
      <p>{t("comingSoon", { username, year })}</p>
    </main>
  );
}
