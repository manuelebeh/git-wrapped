import { getTranslations } from "next-intl/server";

// Landing: username input (public mode) + "Sign in with GitHub" (connected mode).
export default async function HomePage() {
  const t = await getTranslations("Home");
  return (
    <main className="flex flex-1 items-center justify-center">
      <h1 className="text-5xl font-bold">{t("title")}</h1>
    </main>
  );
}
