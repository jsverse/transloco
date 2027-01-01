# Transloco Agent Skills

[Agent Skills](https://skills.sh/) that teach AI coding agents how to work with [Transloco](https://github.com/jsverse/transloco), the internationalization (i18n) library for Angular. Each skill gives short, version-aware guidance checked against the source code in this repository. For everything else it links to the [documentation](https://jsverse.gitbook.io/transloco/) instead of copying it.

## Available Skills

| Skill | Responsible for | Not responsible for |
| --- | --- | --- |
| [`transloco-core`](./transloco-core) | Everyday API usage: `TranslocoService`, the structural directive/pipe/attribute directive, signals (`translateSignal`), config, scopes & lazy loading, testing, SSR caveats. | Plugins, migrations, key extraction. |
| [`transloco-plugins`](./transloco-plugins) | Runtime plugins: locale (l10n), messageformat (ICU), persist-lang, persist-translations, preload-langs. CLI commands for builds and CI: `transloco validate`, `optimize`, `scoped-libs`. | Core translation API. |
| [`transloco-migration`](./transloco-migration) | Migrating from ngx-translate or Angular's built-in i18n with `transloco migrate`, and upgrading between Transloco major versions (e.g. v8 to v9). | Day-to-day usage once on the target version. |
| [`transloco-keys-manager`](./transloco-keys-manager) | The `transloco` CLI setup, `transloco.config.ts`, and the key commands: `extract`, `find`, `join`, `split`, marking dynamic keys. | Runtime translation behavior. |

## Architecture

Each skill is a self-contained directory following the [`skills` CLI](https://github.com/vercel-labs/skills) discovery convention (`skills/<name>/SKILL.md`):

```text
skills/
├── transloco-core/
│   ├── SKILL.md              # decision rules & API overview, kept short
│   └── references/           # deep-dive docs, loaded by the agent on demand
│       ├── config.md
│       ├── template-apis.md
│       ├── scopes-and-loaders.md
│       └── testing-and-ssr.md
├── transloco-plugins/
│   ├── SKILL.md               # one-row-per-plugin/command index
│   └── references/            # one file per plugin
│       ├── locale.md
│       ├── messageformat.md
│       ├── persist-lang.md
│       ├── persist-translations.md
│       ├── preload-langs.md
│       ├── validator.md
│       ├── optimize.md
│       └── scoped-libs.md
├── transloco-migration/
│   └── SKILL.md                # single file: ngx-translate, Angular i18n, v8→v9
└── transloco-keys-manager/
    └── SKILL.md                # single file: CLI setup, global config, key commands
```

**Design principles:**

- `SKILL.md` stays short and rule-based ("prefer X over Y", "don't do X unless Y") so it's cheap for an agent to load every time the skill triggers.
- Deeper, less frequently needed detail lives in `references/*.md`, linked from `SKILL.md`, and loaded only when relevant.
- Skills hold decision rules, workflows and gotchas. They don't copy option or flag tables: agents run `npx transloco <command> --help` or follow a link to the docs.
- Tooling is described through the `transloco` CLI (`@jsverse/transloco-cli`). The packages it supersedes are only named to tell agents to replace them.
- `transloco-core` explicitly instructs agents to check the project's installed `@jsverse/transloco` / `@angular/core` versions before generating code, since the API differs across major versions (see the compatibility table in `transloco-core/SKILL.md`).

## Installing

```bash
# All skills
npx skills add https://github.com/jsverse/transloco

# A single skill
npx skills add jsverse/transloco --skill transloco-core
```

## Maintaining

The skills live on `master`, next to the source. The documentation lives on the `gitbook-docs` branch, so it can't change in the same PR.

When a PR changes something a skill describes:

1. Update the matching `SKILL.md` / `references/*.md` in the same PR. Version changes mostly affect the compatibility table in `transloco-core/SKILL.md` and the upgrade steps in `transloco-migration/SKILL.md`.
2. Check every statement against the source, not against the docs: public API in `libs/*/src`, CLI commands and flags in `libs/transloco-cli/src/program.ts`, upgrade steps in `libs/transloco/migrations` and `BREAKING_CHANGES.md`.
3. Link docs by their published URL (`https://jsverse.gitbook.io/transloco/...`), never by a path in the repository, which doesn't exist where the skill is installed.
4. Update the docs in a separate PR against `gitbook-docs`.

`skills/**/*.md` is excluded from Prettier, so format snippets by hand.

### Internal skills

`npx skills add` also discovers `.claude/skills/`, which holds the skills for working on this repository. Every skill there needs this in its frontmatter, or users would install it:

```yaml
metadata:
  internal: true
```

`npx skills add . --list` has to show only the skills in the table above.
