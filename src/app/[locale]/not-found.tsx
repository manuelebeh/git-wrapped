import { getTranslations } from "next-intl/server";
import { ErrorPage } from "@/components/ErrorPage";
import { Link } from "@/i18n/navigation";

// Unknown user or invalid username (architecture §6).
export default async function NotFound() {
  const t = await getTranslations("Errors");
  return (
    <ErrorPage
      title={t("notFound.title")}
      action={<Link href="/">{t("backHome")}</Link>}
    >
      {t("notFound.message")}
    </ErrorPage>
  );
}
