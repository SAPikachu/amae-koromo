import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

const scope = "https://example.org/";

test("passes the full ordered manifest to Workbox even on browsers with native APIs", async () => {
  const shell = { url: "/index.html", revision: null };
  const font = { url: "/static/roboto-latin-400-normal-abc.woff2", revision: null };
  const polyfill = { url: "/static/polyfill-ab_c-123.js", revision: null };
  const worker = Object.assign(new EventTarget(), {
    registration: { scope },
    location: new URL(scope + "service-worker.js"),
    __WB_MANIFEST: [shell, font, polyfill],
    URLSearchParams,
    Set,
    fetch,
  });
  vi.stubGlobal("self", worker);
  vi.stubGlobal("location", worker.location);
  const { PrecacheController } = await import("workbox-precaching");
  const addToCacheList = vi.spyOn(PrecacheController.prototype, "addToCacheList");
  await import("../src/service-worker");
  expect(addToCacheList).toHaveBeenCalledWith([shell, font, polyfill]);
  addToCacheList.mockRestore();
});

test.each([
  ["static/js/main.449b46cf.js", true],
  ["static/index-old.js", false],
  [null, false],
] as const)("activation with previous entry %s", async (entry, legacy) => {
  const urls = new Set([scope + "index.html"]);
  if (entry) urls.add(scope + entry);
  const cache = {
    keys: async () => Array.from(urls, (url) => new Request(url)),
    delete: async (request: Request) => urls.delete(request.url),
  };
  const tab = {
    url: scope + "player/123?limit=5#tab",
    navigate: vi.fn(async () => {}),
  };
  const asset = { url: scope + "favicon2/manifest.json", navigate: vi.fn() };
  const clients = { claim: vi.fn(async () => {}), matchAll: async () => [tab, asset] };
  const worker = Object.assign(new EventTarget(), {
    registration: { scope },
    location: new URL(scope + "service-worker.js"),
    __WB_MANIFEST: [{ url: "/index.html", revision: null }],
    caches: { open: async () => cache },
    clients,
    __WB_DISABLE_DEV_LOGS: true,
  });
  vi.stubGlobal("self", worker);
  vi.stubGlobal("caches", worker.caches);
  vi.stubGlobal("location", worker.location);
  await import("../src/service-worker");

  const pending: Promise<unknown>[] = [];
  worker.dispatchEvent(
    Object.assign(new Event("activate"), {
      waitUntil: (task: Promise<unknown>) => pending.push(task),
    })
  );
  await Promise.all(pending);
  expect(urls).toEqual(new Set([scope + "index.html"]));
  expect(clients.claim).toHaveBeenCalledOnce();
  expect(asset.navigate).not.toHaveBeenCalled();
  expect(tab.navigate).toHaveBeenCalledTimes(legacy ? 1 : 0);
  if (legacy) expect(tab.navigate).toHaveBeenCalledWith(tab.url);
});

test("only a replacement controller reloads the app, even before window load", async () => {
  vi.stubEnv("PROD", true);
  const reload = vi.fn();
  const location = Object.assign(new URL(scope), { reload });
  const workers = Object.assign(new EventTarget(), { controller: null as object | null });
  vi.stubGlobal("navigator", { serviceWorker: workers });
  vi.stubGlobal("window", Object.assign(new EventTarget(), { location }));
  vi.stubGlobal("document", { readyState: "loading" });
  const { register } = await import("../src/serviceWorkerRegistration");
  register();
  workers.controller = {};
  workers.dispatchEvent(new Event("controllerchange"));
  expect(reload).not.toHaveBeenCalled();
  workers.controller = {};
  workers.dispatchEvent(new Event("controllerchange"));
  workers.dispatchEvent(new Event("controllerchange"));
  expect(reload).toHaveBeenCalledOnce();
});
