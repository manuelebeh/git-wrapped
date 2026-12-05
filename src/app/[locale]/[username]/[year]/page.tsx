import { getTranslations } from "next-intl/server";

// Single URL for both modes:
// - viewer signed in as `username` → full Wrapped, fetched with their token (never shared-cached)
// - anyone else → public Wrapped (shared cache), which is also what the link/OG card shows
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
