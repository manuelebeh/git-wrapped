"use client";

import { useTranslations } from "next-intl";
import { ErrorPage } from "@/components/ErrorPage";

// Route-level error boundary matching the site theme.
export default function LocaleError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("Errors");
  return (
    <ErrorPage
      title={t("error.title")}
      action={
        <button type="button" onClick={reset} className="cursor-pointer">
          {t("error.retry")}
        </button>
      }
    >
      {t("error.message")}
    </ErrorPage>
  );
}
