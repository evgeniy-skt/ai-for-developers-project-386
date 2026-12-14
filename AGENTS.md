# AGENTS.md

See `CONTRIBUTING.md` for full setup, development, and verification commands.

## Verification

- Use `mise`, not the system Node.js. `mise install` also installs npm dependencies and Git hooks through `postinstall`.
- `mise run check` is the canonical verification command: `lint -> typecheck -> test`. GitHub Actions runs the same command on every push. `mise run build` is separate and is not part of `check`.
- Root `npm test` runs only the API e2e smoke test in `apps/api/test/*.e2e-spec.ts`; it does not run web tests or production builds. Wire future test suites into `mise run check` instead of adding separate CI commands.
- Run npm installs from the repository root so there is only one `package-lock.json`.

## Local development

- Start services through mise daemons. The API port is `3100`, and the web port is `5173`; running Nest directly without mise falls back to `3000`.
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
