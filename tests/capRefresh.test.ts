import { afterEach, expect, test, vi } from "vitest";

vi.mock("../src/utils/conf", () => ({ default: { apiSuffix: "api-test/v2/pl4/" } }));
vi.mock("cap-widget", () => ({
  default: class {
    token = "";
    solves = 0;

    async solve() {
      // cap-widget reuses an unexpired token until reset, even if the API rejected it.
      this.token ||= `token-${++this.solves}`;
      return { token: this.token };
    }

    reset() {
      this.token = "";
    }
  },
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

test("player record pagination refreshes CAP again when the API rejects a cached token", async () => {
  vi.stubGlobal("window", {});
  vi.stubEnv("REACT_APP_CAP_API_ENDPOINT", "/cap/");
  const attempts: (string | null)[] = [];
  vi.stubGlobal("fetch", async (url: string, options: RequestInit) => {
    const auth = new Headers(options.headers).get("authorization");
    attempts.push(auth);
    const required = url.includes("/1581808057999/") ? "Bearer token-2" : "Bearer token-1";
    return auth === required ? Response.json([]) : new Response("x-cap-token-required", { status: 429 });
  });

  const { apiGet } = await import("../src/data/source/api");
  await apiGet("player_records/39830/1797414599999/1262304000000?mode=12");
  await apiGet("player_records/39830/1581808057999/1262304000000?mode=12");
  expect(attempts).toEqual([null, "Bearer token-1", "Bearer token-1", "Bearer token-2"]);
});
