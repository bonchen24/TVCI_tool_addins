# Repository agent skills: UI/UX and DOCX

This tooling is project scoped and does not change application behavior, authentication, DOCX templates, production build settings, or databases.

## Skill locations and use

Codex reads project skills from `.agents/skills/`; Antigravity project skills are mirrored under `.agent/skills/`.

| Skill | Use it for | Source |
|---|---|---|
| `impeccable` | UI design work, critique, accessibility, responsive behavior, and UI polish. Codex: `$impeccable`; Antigravity: `/impeccable`. | [pbakaus/impeccable, skill-v4.8.0](https://github.com/pbakaus/impeccable/tree/skill-v4.8.0) |
| `graphify` | Querying a graph that already exists, or building a local graph when explicitly requested. Codex: `$graphify`; CLI: `graphify query`. | [Graphify Labs](https://github.com/Graphify-Labs/graphify), PyPI package `graphifyy` |
| `doc` | Reading or reviewing DOCX when layout matters; use the bundled `scripts/render_docx.py` for visual checks. | [OpenAI skills, source commit `33a75a7`](https://github.com/openai/skills/tree/33a75a7b572867072dc0674bee8e63e06c19e67b/skills/.curated/doc) |
| `pdf` | Rendering PDF pages and checking layout. | [OpenAI skills](https://github.com/openai/skills/tree/main/skills/.curated/pdf) |
| `docx-fidelity` | Preserving canonical Word templates, OpenXML structures, and A4 visual parity in this repository. | Repository-specific skill |

The existing UI UX Pro Max skill remains in `.agent/skills/ui-ux-pro-max`. Archify was already untracked in the protected checkout; it was left there untouched and is not part of this branch commit.

## Install and update commands

Impeccable 4.8.0 supports these project-scope options; hooks are explicitly disabled:

```powershell
npx --yes --package impeccable@4.8.0 impeccable install --project --no-hooks --providers=codex,antigravity --yes
```

Graphify uses the official PyPI name `graphifyy` (double y). The `office` extra adds DOCX/XLSX readers:

```powershell
uv tool install --python 3.12 'graphifyy[office]==0.9.103'
graphify install --project --platform agents
```

The Graphify command above installs the generic project skill in `.agents/skills/graphify`. This repo mirrors that skill to `.agent/skills/graphify` for Antigravity without installing Graphify rules, workflows, or hooks. The committed `.gitignore` excludes `graphify-out/`.

OpenAI removed the `doc` skill from the current `openai/skills` tree on 2026-05-01. This repo retains the last public official version at commit `33a75a7b572867072dc0674bee8e63e06c19e67b`, including its license and DOCX renderer. The current `pdf` skill is included with its official license and assets.

## Graphify privacy and indexing

No repository graph was built for this task. The smoke query used a synthetic TypeScript file in a temporary folder, with `GRAPHIFY_BACKEND=none` and query logging disabled; the temporary files were removed afterward.

The local Graphify skill has an added repo-specific safety section: do not auto-index `.`, do not send source or documents to hosted Graphify, do not bypass `.gitignore`, and use `--code-only` plus an explicit scope when the user requests local code indexing. Never commit generated graph data.

For a deliberately selected small folder, keep the extraction local:

```powershell
$env:GRAPHIFY_BACKEND = 'none'
graphify extract <explicit-folder> --code-only
graphify query 'your question' --graph <explicit-folder>\graphify-out\graph.json
Remove-Item Env:GRAPHIFY_BACKEND
```

## Verification record

- `npx --yes --package impeccable@4.8.0 impeccable --version` printed `4.8.0`.
- The Impeccable installer itself could not fetch its signed GitHub release bundle in this environment (`no data received for 60 s`). The installed skill folders came from the matching official `skill-v4.8.0` tag at commit `414603bf14c7a344edb466bb1f85690c77ce8b7d`; no hook manifests were copied.
- `graphify --version` printed `graphify 0.9.103`; `graphify install --project --platform agents` installed the Codex skill and references.
- Synthetic Graphify smoke build: `1 code, 0 docs, 0 papers, 0 images`; local query of `renderA4Preview` returned 3 nodes and 3 edges.
- `scripts/verify-agent-skills.ps1` checks both skill roots, their entrypoints, and required local helpers.
- AGY helper ran the Impeccable help/version commands, then exited 1 after an API 404 from its model backend. Per the zero-retry rule, remaining work used Codex fallback.
