import * as serviceWorker from "./serviceWorkerRegistration";
import { retryChunk } from "./utils/retryChunk";

declare global {
  interface Window {
    dataLayer: IArguments[];
    GoogleAnalyticsObject: string;
  }
}

function loadScript(src: string) {
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  document.head.appendChild(script);
}

window.__loadGa = function () {
  if (window.ga) return window.ga;

  window.dataLayer ??= [];
  function gtag(..._args: unknown[]) {
    window.dataLayer.push(arguments);
  }
  gtag("js", new Date());
  gtag("config", "G-3M94EBS8XE");
  loadScript("https://www.googletagmanager.com/gtag/js?id=G-3M94EBS8XE");

  window.GoogleAnalyticsObject = "ga";
  const ga = Object.assign(
    function (..._args: unknown[]) {
      ga.q.push(arguments);
    },
    { q: [] as IArguments[], l: Date.now() }
  );
  window.ga = ga as UniversalAnalytics.ga;
  loadScript("https://www.google-analytics.com/analytics.js");
  ga("create", "UA-155269742-1", "auto");
  return window.ga;
};

if (import.meta.env.PROD) {
  window.retryChunk = retryChunk;
  serviceWorker.register();
}
const init = () => import("./bootstrap");

if (!Object.values || !window.URLSearchParams || !window.fetch || !window.Set) {
  import("./utils/polyfill").then(init);
} else {
  init();
}
