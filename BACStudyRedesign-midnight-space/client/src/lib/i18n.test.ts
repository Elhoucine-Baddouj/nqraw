import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { appLocale, errorText, getAppLanguage, setAppLanguage, t } from "./i18n";

const storage = new Map<string, string>();
const documentElement = { lang: "en" };

beforeEach(() => {
  storage.clear();
  documentElement.lang = "en";
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  vi.stubGlobal("document", { documentElement });
});

afterEach(() => vi.unstubAllGlobals());

describe("application language", () => {
  it("defaults to English and keeps existing wording unchanged", () => {
    expect(getAppLanguage()).toBe("en");
    expect(appLocale()).toBe("en-US");
    expect(t("Settings")).toBe("Settings");
  });

  it("persists French, updates the document language, and translates interface text", () => {
    setAppLanguage("fr");

    expect(getAppLanguage()).toBe("fr");
    expect(storage.get("bac-language")).toBe("fr");
    expect(documentElement.lang).toBe("fr");
    expect(appLocale()).toBe("fr-FR");
    expect(t("Settings")).toBe("Paramètres");
    expect(t("Mathematics")).toBe("Sciences mathématiques");
    expect(t("5 remaining")).toBe("5 éléments restants");
    expect(t("The ZIP exceeds the 50 MB limit.")).toBe("L’archive ZIP dépasse la limite de 50 Mo.");
    expect(errorText("Database is not available.")).toBe("La base de données n’est pas disponible.");
    expect(errorText("A new unsupported backend failure")).toBe("Une erreur est survenue. Veuillez réessayer.");
  });

  it("returns to English when the user changes the selector back", () => {
    setAppLanguage("fr");
    setAppLanguage("en");

    expect(getAppLanguage()).toBe("en");
    expect(storage.get("bac-language")).toBe("en");
    expect(documentElement.lang).toBe("en");
    expect(t("Settings")).toBe("Settings");
  });
});
