import { ExpirationPlugin } from "workbox-expiration";
import { PrecacheController, PrecacheRoute } from "workbox-precaching";
import { registerRoute } from "workbox-routing";
import { StaleWhileRevalidate } from "workbox-strategies";

declare const self: ServiceWorkerGlobalScope;

// The Vite app-shell plugin injects the build manifest.
const shell = new URL(import.meta.env.BASE_URL + "index.html", self.location.href);
const precache = new PrecacheController();
precache.addToCacheList(self.__WB_MANIFEST);
registerRoute(new PrecacheRoute(precache));

self.addEventListener("install", (event) => {
  event.waitUntil(precache.install(event).then(() => self.skipWaiting()));
});

const fileExtensionRegexp = /\/[^/?]+\.[^/]+$/;
function isAppPath(pathname: string) {
  return !pathname.startsWith("/_") && !fileExtensionRegexp.test(pathname);
}

async function activate(event: ExtendableEvent) {
  // CRA reloads on "installed", so a tab can get the old HTML just before
  // Workbox removes its scripts. That tab can't run a controllerchange handler.
  const cache = await caches.open(precache.strategy.cacheName);
  const legacyMain = self.registration.scope + "static/js/main.";
  const upgradingFromCRA = (await cache.keys()).some(({ url }) => url.startsWith(legacyMain));

  await precache.activate(event);
  // Take the snapshot before claiming any previously uncontrolled pages.
  const legacyTabs = upgradingFromCRA ? await self.clients.matchAll({ type: "window" }) : [];
  await self.clients.claim();
  for (const tab of legacyTabs) {
    const url = new URL(tab.url);
    if (!isAppPath(url.pathname) && url.pathname !== shell.pathname) continue;
    // Navigation itself waits for activation. Awaiting it here would deadlock.
    void tab.navigate(tab.url).catch(() => {
      // The tab may have closed or already reloaded.
    });
  }
}

self.addEventListener("activate", (event) => event.waitUntil(activate(event)));

registerRoute(
  ({ request, url }) => request.mode === "navigate" && isAppPath(url.pathname),
  precache.createHandlerBoundToURL(shell.href)
);

// Cache public images that are outside the build manifest.
registerRoute(
  ({ url }) => url.origin === self.location.origin && url.pathname.endsWith(".png"),
  new StaleWhileRevalidate({
    cacheName: "images",
    plugins: [new ExpirationPlugin({ maxEntries: 50 })],
  })
);

// Older clients still request activation explicitly.
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    event.waitUntil(self.skipWaiting());
  }
});
