import { getTranslations } from "next-intl/server";
import { CruiseCanvas } from "../intro/WarpCanvas";
import { StoryFrame } from "./StoryFrame";

// Shown while GitHub data is fetched (route-level Suspense via loading.tsx).
export async function StoryLoading() {
  const t = await getTranslations("Story");
  return (
    <StoryFrame>
      <main
        data-story-pending=""
        className="relative flex h-full items-center justify-center p-[6cqw]"
      >
        <CruiseCanvas />
        <p className="type-display-light text-headline relative animate-pulse text-center">
          {t("loading")}
        </p>
      </main>
    </StoryFrame>
  );
}
