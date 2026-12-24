# Amae Koromo web

Use Node 24 and npm 11. Run `npm ci` to install the locked dependencies, then `npm start` to start Vite with React Fast Refresh. The default port is 3000. Set `PORT` or `HOST` in `.env.local` to override it.

`npm ci` also installs the Husky pre-commit hook. On each commit, lint-staged formats staged files with Prettier and stages the formatting changes. The hook then runs `npm run lint` and `npm test`. A failure stops the commit.

| Command                | Purpose                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------ |
| `npm run format`       | Format the project with Prettier                                                           |
| `npm run format:check` | Check formatting without writing files                                                     |
| `npm run check`        | Type-check the app, Vite config and tests, then run Oxlint with warnings treated as errors |
| `npm test`             | Run the route, service worker and failed-import regression tests                           |
| `npm run build`        | Run checks and write production files to `build/`                                          |
| `npm run preview`      | Serve the production build locally, including its service worker                           |
| `npm run analyze`      | Build and write an interactive bundle report to `stats.html`                               |

## Build and deployment

- Keep runtime MUI imports scoped to individual components to minimize development startup work.
- `vite.config.ts` emits external scripts and hashed assets under `static/`, copies the HTML shell to `404.html`, and builds the Workbox service worker from the emitted asset list. Deploy the entire `build/` directory. Keep `index.html` and `service-worker.js` revalidatable.
- Keep the worker URL and scope unchanged when upgrading from Create React App. The worker recognizes the old `static/js/main.*` precache entry and reopens controlled app tabs at their current URLs during that migration. Later updates reload through `controllerchange`.
- Production dynamic imports retry up to five times, 100 ms apart. A failed load unregisters the stale worker and uses a fresh query parameter. If all attempts fail, the page reloads once, keeping existing filters and the URL fragment.
- `PUBLIC_URL` sets the asset base. The service worker requires a same-origin base. The app routes are rooted at `/`.
- Client settings use the `REACT_APP_` prefix, including `REACT_APP_CAP_API_ENDPOINT`. These values are public. Keep credentials out of them.
- Releases use the UTC build minute and the first seven characters of `COMMIT_REF` (or `unknown`). `SENTRY_DSN` overrides `REACT_APP_SENTRY_DSN`. Only production builds with `SENTRY_AUTH_TOKEN` upload source maps and associate commits. Configure `SENTRY_ORG`, `SENTRY_PROJECT` and, for self-hosted Sentry, `SENTRY_URL` in the build environment.
