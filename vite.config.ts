import { createHash } from "node:crypto";
import { build, defineConfig, loadEnv, type Plugin, type Rolldown } from "vite";
import react from "@vitejs/plugin-react";
import { init, parse } from "es-module-lexer";
import MagicString from "magic-string";

// Keep Fontsource's local subsets and unicode ranges, without shipping a second font format.
function robotoWoff2(): Plugin {
  return {
    name: "roboto-woff2",
    enforce: "pre",
    transform(code, id) {
      if (!id.includes("/@fontsource/roboto/") || !id.endsWith(".css")) return;
      const css = new MagicString(code);
      css.replace(/,\s*url\([^)]+\.woff\)\s*format\(['"]woff['"]\)/g, "");
      return { code: css.toString(), map: css.generateMap({ hires: true }) };
    },
  };
}

// Wrap emitted dynamic imports, including the ones generated for locale JSON.
// Only the built chunk URL is known here. Keep the first import statically
// analyzable so Vite can still preload its dependencies.
function retryChunks(): Plugin {
  return {
    name: "retry-chunks",
    apply: "build",
    async renderChunk(code) {
      await init;
      const [imports] = parse(code);
      const output = new MagicString(code);
      for (const entry of imports) {
        if (entry.type === "dynamic" && entry.specifier?.endsWith(".js")) {
          output.appendLeft(
            entry.importEnd,
            `.catch(error => window.retryChunk(new URL(${JSON.stringify(entry.specifier)}, import.meta.url), error))`
          );
        }
      }
      if (output.hasChanged()) {
        return { code: output.toString(), map: output.generateMap({ hires: true }) };
      }
    },
  };
}

// Workbox installs in manifest order. Follow static imports from the homepage's
// lazy entry points without pulling every other route into the first group.
function precacheFiles(bundle: Rolldown.OutputBundle) {
  function priority(name: string) {
    const file = bundle[name];
    if (name.endsWith(".css")) return 0;
    if (file.type === "chunk") {
      if (file.isEntry) return 1;
      if (file.name === "bootstrap") return 2;
      if (file.name === "routes" || file.facadeModuleId?.includes("/src/locales/")) return 3;
      if (file.name === "datePicker") return 5;
      if (file.name === "polyfill") return 7;
    }
    if (/\/roboto-latin-(400|500|700)-normal-/.test(name) || name.endsWith(".jpg")) return 4;
    return name.endsWith(".woff2") ? 7 : 6;
  }

  const files = Object.keys(bundle).filter((name) => name.startsWith("static/") && !name.endsWith(".map"));
  const pending = new Set(files);
  const ordered: string[] = [];
  function add(name: string) {
    if (!pending.delete(name)) return;
    const file = bundle[name];
    ordered.push(name);
    if (file.type === "chunk") file.imports.forEach(add);
  }
  files.sort((a, b) => priority(a) - priority(b)).forEach(add);
  return ordered;
}

// Use the same set of hashed assets as the app, excluding source maps and
// deployment metadata. Only the HTML shell needs a separate revision.
function appShell(base: string): Plugin {
  return {
    name: "app-shell",
    apply: "build",
    enforce: "post",
    async generateBundle(_, bundle) {
      const html = bundle["index.html"];
      if (html.type !== "asset") throw new Error("Expected index.html");
      this.emitFile({ type: "asset", fileName: "404.html", source: html.source });
      const revision = createHash("sha256").update(html.source).digest("hex");
      const manifest = [
        { url: base + "index.html", revision },
        ...precacheFiles(bundle).map((name) => ({ url: base + name, revision: null })),
      ];
      const result = await build({
        configFile: false,
        publicDir: false,
        base,
        logLevel: "error",
        define: { "process.env.NODE_ENV": '"production"', "self.__WB_MANIFEST": JSON.stringify(manifest) },
        build: {
          write: false,
          sourcemap: true,
          lib: {
            name: "serviceWorker",
            entry: "src/service-worker.ts",
            formats: ["iife"],
            fileName: () => "service-worker.js",
          },
        },
      });
      for (const bundle of [result].flat()) {
        if (!("output" in bundle)) throw new Error("Unexpected watch build");
        for (const file of bundle.output) {
          this.emitFile({
            type: "asset",
            fileName: file.fileName,
            source: file.type === "chunk" ? file.code : file.source,
          });
        }
      }
    },
  };
}

export default defineConfig(async ({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const production = command === "build";
  const base = (env.PUBLIC_URL || "").replace(/\/$/, "") + "/";
  const timestamp = new Date().toISOString().replace(/\D/g, "").slice(0, 12);
  const release = production ? `${timestamp}-${(env.COMMIT_REF || "unknown").slice(0, 7)}` : "devel";

  return {
    base,
    envPrefix: "REACT_APP_",
    define: {
      "import.meta.env.REACT_APP_RELEASE": JSON.stringify(release),
      "import.meta.env.REACT_APP_SENTRY_DSN": JSON.stringify(env.SENTRY_DSN || env.REACT_APP_SENTRY_DSN || ""),
    },
    server: { port: Number(env.PORT || 3000), host: env.HOST, open: false },
    plugins: [
      react(),
      robotoWoff2(),
      retryChunks(),
      appShell(base),
      production &&
        !!env.RUN_ANALYZER &&
        (await import("rollup-plugin-visualizer")).visualizer({
          filename: "stats.html",
          gzipSize: true,
        }),
      production &&
        !!env.SENTRY_AUTH_TOKEN &&
        (await import("@sentry/vite-plugin")).sentryVitePlugin({
          authToken: env.SENTRY_AUTH_TOKEN,
          url: env.SENTRY_URL || undefined,
          org: env.SENTRY_ORG,
          project: env.SENTRY_PROJECT,
          release: { name: release, setCommits: { auto: true, ignoreMissing: true } },
          sourcemaps: { assets: "build/**/*.{js,js.map}" },
          telemetry: false,
        }),
    ],
    build: {
      outDir: "build",
      assetsDir: "static",
      assetsInlineLimit: (filePath: string) => (filePath.endsWith(".woff2") ? false : undefined),
      cssCodeSplit: false,
      sourcemap: true,
      reportCompressedSize: false,
      rolldownOptions: {
        output: {
          codeSplitting: {
            includeDependenciesRecursively: false,
            groups: [
              { name: "shared", test: /node_modules\//, minShareCount: 5 },
              { name: "react", test: /node_modules\/(react|react-dom|react-router|scheduler)\// },
              { name: "sentry", test: /node_modules\/@sentry\// },
            ],
          },
        },
      },
    },
  };
});
