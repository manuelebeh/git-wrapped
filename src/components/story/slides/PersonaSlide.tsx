import { getFormatter, getTranslations } from "next-intl/server";
import { PersonaReveal } from "@/components/persona/PersonaReveal";
import { PERSONA_KEYS, personaLineValues } from "@/components/persona/personas";
import { displaySize } from "@/lib/design/fit";
import type { RawGitHubData } from "@/lib/github/types";
import type { WrappedStats } from "@/lib/stats/types";
import { Data, LiveAnnouncement, Waiting } from "../primitives";
import type { StorySlide } from "../Story";
import { WithCommitSample } from "../WithCommitSample";

// Slide 9 (US-12): the persona chosen by the rules of docs/stats.md §6, with its name and
// one line using the user's own number. The night owl and early bird need the commit
// sample, so the reveal waits for it. The pop shapes stand in for the background art.
export async function personaSlide(
  stats: WrappedStats,
  data: RawGitHubData,
): Promise<StorySlide | null> {
  if (!stats.persona) return null;
  const t = await getTranslations("Slides.persona");
  const format = await getFormatter();
  const progress = stats.inProgress ? "yes" : "no";

  return {
    id: "persona",
    chapter: "you",
    duration: 7500,
    label: t("intro", { progress }),
    content: (
      <WithCommitSample data={data} fallback={<Waiting />}>
        {(sampled) => {
          const persona = sampled.persona;
          if (!persona) return null;
          const name = t(`names.${persona.id}`);
          const values = personaLineValues(persona, sampled, format);
          const plainLine = t.markup(`lines.${persona.id}`, {
            ...values,
            data: (chunks) => chunks,
          });
          const longestWord = Math.max(
            ...name.split(/\s+/).map((w) => w.length),
          );
          return (
            <>
              <LiveAnnouncement
                slideId="persona"
                text={`${name}. ${plainLine}`}
              />
              <PersonaReveal
                id={persona.id}
                colour={PERSONA_KEYS[persona.id]}
                intro={t("intro", { progress })}
                name={name}
                nameSize={displaySize(longestWord, 13)}
                line={t.rich(`lines.${persona.id}`, {
                  ...values,
                  data: (chunks) => <Data>{chunks}</Data>,
                })}
              />
            </>
          );
        }}
      </WithCommitSample>
    ),
  };
}
