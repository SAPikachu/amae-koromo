import { expect, test, vi } from "vitest";

test("player filter translations are ready before the dialog first opens", async () => {
  vi.stubGlobal("sessionStorage", {});
  try {
    const { default: i18n } = await import("../src/i18n");
    await vi.waitFor(() => expect(i18n.isInitialized).toBe(true));
    await i18n.changeLanguage("en");

    // A missing namespace makes useTranslation suspend the entire player panel.
    expect(i18n.hasLoadedNamespace("form")).toBe(true);
    expect(i18n.exists("查找玩家", { ns: "form" })).toBe(true);
  } finally {
    vi.unstubAllGlobals();
  }
});
