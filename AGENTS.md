# AGENTS.md

See `CONTRIBUTING.md` for full setup, development, and verification commands.

## Verification

- Use `mise`, not the system Node.js. `mise install` also installs npm dependencies and Git hooks through `postinstall`.
- `mise run check` is the canonical verification command: `lint -> typecheck -> test`. GitHub Actions runs the same command on every push. `mise run build` is separate and is not part of `check`.
- From a new worktree root: `mise trust`, `MISE_CEILING_PATHS="${PWD%/*}" mise install --locked`, then `mise run check`. The ceiling keeps mise from running the parent checkout's install hook. Start Docker and install Google Chrome first. Tests need no `.env`, running daemons or existing database.
- `mise run test` runs API and browser tests in `apps/api/test/*.e2e-spec.ts`, then web component tests. Focus with `mise exec -- npm run test:e2e -w @calendar/api -- test/owner.browser.e2e-spec.ts` or `mise exec -- npm test -w @calendar/web -- src/App.spec.tsx`.
- Inside a Vitest test use `await startApi(isoUtc)` from `apps/api/test/support/api.ts` or `await startBrowser(isoUtc)` from `support/browser.ts`. Each gets a migrated PostgreSQL database and free loopback ports. Use `api.http`, `api.db`, `api.setTime(isoUtc)`, `api.restart()` and Playwright's `page.clock`. Cleanup is automatic. Keep test keys, URLs and request bodies out of logs and assertion diffs.
- Run npm installs from the repository root so there is only one `package-lock.json`.

## Local development

- For local development configure the root `.env` per `CONTRIBUTING.md`. Run `mise exec -- npm run migrate -w @calendar/api` before `mise daemons start`. Add new SQL files under `apps/api/migrations/` in lexical order, e.g. `025-week.sql`. Never edit applied migrations.
- API and web bind to `127.0.0.1` on ports `3100` and `5173`. Vite proxies `/api/v1` to Nest. Use only fictional data.
- Use `mise daemons status` and `mise daemons logs api` / `mise daemons logs web` to inspect running services.

## Codebase specifics

- Follow `apps/api/AGENTS.md` for API work. The API is ESM: relative TypeScript imports end in `.js`, tests use Vitest/`vi`, and `__dirname` is unavailable.
- The web app uses TypeScript 7: `baseUrl` is removed, so keep the `@/*` alias in `paths` without re-adding it. `apps/web/vite.config.ts` uses `import.meta.dirname` for Vite's native config loader.

## Repository constraints

- Commits must follow Conventional Commits. `hk` runs lint on pre-commit, the full `check` task on pre-push, and commit-message validation on commit-msg.
- Do not edit, delete, or rename `.github/workflows/hexlet-check.yml`; it is managed by Hexlet. Put project checks in `.github/workflows/ci.yml`.
- When changing pinned mise tools, update both `mise.toml` and `mise.lock`; the regeneration command is documented in `CONTRIBUTING.md`.

## Agent skills

### Issue tracker

Issues and specs are tracked in GitHub Issues in `evgeniy-skt/ai-for-developers-project-386`; use the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Use the five canonical label strings without renaming. See `docs/agents/triage-labels.md`.

### Domain docs

Use the single-context layout: root `GLOSSARY.md` and `docs/adr/`. See `docs/agents/domain.md`.
