import { TRANSLATIONS, translate, type TranslationKey } from "@/lib/i18n";

describe("bilingual i18n dictionary", () => {
  test("every English key has a non-empty Hindi translation", () => {
    const keys = Object.keys(TRANSLATIONS.en) as TranslationKey[];
    expect(keys.length).toBeGreaterThan(20);

    for (const key of keys) {
      expect(TRANSLATIONS.hi[key]).toBeTruthy();
      expect(translate("hi", key)).toBe(TRANSLATIONS.hi[key]);
      expect(translate("en", key)).toBe(TRANSLATIONS.en[key]);
    }
  });

  test("falls back to English for unknown language codes", () => {
    expect(translate("fr", "vaultTitle")).toBe(TRANSLATIONS.en.vaultTitle);
    expect(translate(undefined, "addMoney")).toBe(TRANSLATIONS.en.addMoney);
  });
});
