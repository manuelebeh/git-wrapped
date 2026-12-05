import { getTranslations } from "next-intl/server";

// Shown while GitHub data is fetched (route-level Suspense via loading.tsx).
export async function StoryLoading() {
  const t = await getTranslations("Story");
  return (
    <main className="flex flex-1 items-center justify-center">
      <p className="animate-pulse">{t("loading")}</p>
    </main>
  );
}
