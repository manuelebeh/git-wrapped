import { getTranslations } from "next-intl/server";
import { Enter } from "./Enter";
import { HeadToHeadForm } from "./HeadToHeadForm";

// The head to head strip, between the hero and the footer: a line of copy on the left, the two
// logins and the button on the right, framed by two thin rules.
export async function HeadToHead({ year }: { year: number }) {
  const t = await getTranslations("Home");
  return (
    <section
      aria-labelledby="head-to-head-title"
      className="grid gap-6 border-white/10 border-t py-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-center lg:gap-12 lg:py-10"
    >
      <Enter order={4}>
        <h2
          id="head-to-head-title"
          className="type-text text-xs font-bold uppercase tracking-[0.22em] text-white/60"
        >
          {t("vsEyebrow")}
        </h2>
        <p className="type-text mt-2 max-w-md text-pretty text-base text-white/75 sm:text-lg">
          {t("vsDescription", { year })}
        </p>
      </Enter>
      <Enter order={5} className="w-full">
        <HeadToHeadForm />
      </Enter>
    </section>
  );
}
