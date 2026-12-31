import { useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { translate, type AppLanguage, type TranslationKey } from "@/lib/i18n";

export function useTranslation() {
  const { user } = useAuth();
  const language: AppLanguage = user?.language === "hi" ? "hi" : "en";

  const t = useCallback(
    (key: TranslationKey) => translate(language, key),
    [language]
  );

  return { t, language };
}
