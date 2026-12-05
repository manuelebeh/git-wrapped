import { getTranslations } from "next-intl/server";
import { StoryFrame } from "./StoryFrame";

// Shown while GitHub data is fetched (route-level Suspense via loading.tsx).
export async function StoryLoading() {
  const t = await getTranslations("Story");
  return (
    <StoryFrame>
      <main className="flex h-full items-center justify-center p-[6cqw]">
        <p className="type-display-light text-headline animate-pulse text-center">
          {t("loading")}
        </p>
      </main>
    </StoryFrame>
  );
}
