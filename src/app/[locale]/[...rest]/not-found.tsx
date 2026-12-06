import { getTranslations } from "next-intl/server";
import { ErrorPage } from "@/components/ErrorPage";
import { Link } from "@/i18n/navigation";

// A path that matches no page (the unknown user has its own page, ../not-found.tsx).
export default async function PageNotFound() {
  const t = await getTranslations("Errors");
  return (
    <ErrorPage
      title={t("pageNotFound.title")}
      action={<Link href="/">{t("backHome")}</Link>}
    >
      {t("pageNotFound.message")}
    </ErrorPage>
  );
}
