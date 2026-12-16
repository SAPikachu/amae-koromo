import { afterEach, expect, test, vi } from "vitest";
import { retryChunk } from "../src/utils/retryChunk";

afterEach(() => {
  vi.unstubAllGlobals();
});

test("preserves application errors", async () => {
  const error = new Error("Module initialization failed");
  await expect(retryChunk(new URL("./missing.js", import.meta.url), error)).rejects.toBe(error);
});

test.each([false, true])(
  "retries failed imports and reloads at most once (already reloaded = %s)",
  async (reloaded) => {
    const unregister = vi.fn();
    vi.stubGlobal("navigator", { serviceWorker: { getRegistration: async () => ({ unregister }) } });
    const replace = vi.fn();
    vi.stubGlobal("location", {
      href: "https://example.org/player/123?limit=5" + (reloaded ? "&t=1" : "") + "#tab",
      replace,
    });
    const url = new URL("./missing.js", import.meta.url);
    await expect(retryChunk(url, new TypeError("Failed to fetch dynamically imported module"))).rejects.toThrow(
      "after 5 retries"
    );
    expect(unregister).toHaveBeenCalledTimes(6);
    expect(url.searchParams.has("t")).toBe(true);
    expect(replace).toHaveBeenCalledTimes(reloaded ? 0 : 1);
    if (!reloaded)
      expect(replace.mock.calls[0][0].href).toMatch(/^https:\/\/example.org\/player\/123\?limit=5&t=\d+#tab$/);
  }
);
