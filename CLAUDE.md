# Claude Code Guidelines — TVCI Word Add-in

Please refer to [AGENTS.md](./AGENTS.md) for full project rules, verification commands, and Superpowers engineering discipline.

## Mandatory Documentation Governance

Before creating, modifying, moving or deleting project documentation, read and follow [docs/DOCUMENTATION_RULES.md](docs/DOCUMENTATION_RULES.md).

Do not create unnecessary Markdown files in the project root.

Reuse existing documentation whenever possible.

Keep [docs/README.md](docs/README.md) synchronized.

These requirements apply to all agents and subagents.

---

## Quick Verification Checklist:
1. `npm run typecheck`
2. `npm test`
3. `npm run build`
4. `npm run validate-manifest`
