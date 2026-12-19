import { getFormatter, getTranslations } from "next-intl/server";
import { CREATORS, REPO_URL, repoStats } from "@/lib/github/repo-stats";

const avatar = (login: string) =>
  `https://avatars.githubusercontent.com/${login}?size=64`;

const pill =
  "type-text inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 py-2 text-[0.9375rem] text-white/80 backdrop-blur transition-colors hover:border-white/40 hover:text-white";

// Who is behind the project, and its GitHub stars once the repository is public (#62).
// Provisional look, built on the existing tokens only; the final look is JP's.
export async function Community() {
  const [t, format, stats] = await Promise.all([
    getTranslations("Home"),
    getFormatter(),
    repoStats(),
  ]);
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      {stats && (
        <a
          href={REPO_URL}
          target="_blank"
          rel="noreferrer"
          className={`${pill} cursor-pointer px-5 transition hover:-translate-y-px motion-reduce:transition-none`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="size-[1.125rem] fill-key"
          >
            <path d="M8 .25a.75.75 0 0 1 .67.42l1.88 3.8 4.2.61a.75.75 0 0 1 .42 1.28l-3.04 2.96.72 4.18a.75.75 0 0 1-1.09.79L8 12.32l-3.76 1.97a.75.75 0 0 1-1.09-.79l.72-4.18L.83 6.36a.75.75 0 0 1 .42-1.28l4.2-.61L7.33.67A.75.75 0 0 1 8 .25Z" />
          </svg>
          {t("star")}
          <span className="font-bold text-white">
            {format.number(stats.stars)}
          </span>
          <span className="sr-only">{t("newTab")}</span>
        </a>
      )}
      <div className={`${pill} pr-5 pl-2`}>
        <ul className="flex -space-x-1">
          {CREATORS.map((login) => (
            <li key={login}>
              <a
                href={`https://github.com/${login}`}
                target="_blank"
                rel="noreferrer"
                title={login}
                className="block cursor-pointer"
              >
                {/* biome-ignore lint/performance/noImgElement: a 28 px avatar, already sized by GitHub */}
                <img
                  src={avatar(login)}
                  alt={`${login} ${t("newTab")}`}
                  width={28}
                  height={28}
                  decoding="async"
                  className="size-7 rounded-full border-2 border-ground bg-ground"
                />
              </a>
            </li>
          ))}
        </ul>
        <span>
          {t("madeBy")}
          {stats && stats.contributors > 0 && (
            <>
              {" "}
              <span className="text-white/60">
                {t("contributors", { count: stats.contributors })}
              </span>
            </>
          )}
        </span>
      </div>
    </div>
  );
}
