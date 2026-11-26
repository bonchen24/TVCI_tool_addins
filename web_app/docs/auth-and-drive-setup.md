# TVCI Accounts, Guest Mode, and App-Managed Memory Setup

> Historical note: this filename is preserved for documentation link stability (`docs/README.md`). Google Drive storage and Google OAuth were completely removed in favor of immediate zero-login Guest mode and app-managed storage.

This guide describes the current `web_app` behavior. The root [`design.md`](../../design.md) remains the privacy and architecture source of truth.

## Clean-clone and production deployment

From a clean clone, install the locked dependencies for local development and prepare a private environment file:

```sh
cd web_app
corepack pnpm install --frozen-lockfile
cp .env.example .env
```

Edit `.env` locally or populate it from your deployment secret store. The root `.gitignore` excludes `web_app/.env*` while retaining `.env.example`; do not remove that protection or commit the populated file.

Key environment variables:
- `SUPERADMIN_USERNAME` and `SUPERADMIN_INITIAL_PASSWORD`: supply both on initial bootstrap so the app creates the superadmin account (with a password hash and `mustChangePassword = true`). Unset or remove **both** after bootstrap completes.
- `STORAGE_PROVIDER`: defaults to `postgres` when `DATABASE_URL` is configured, or `sqlite` for local single-node usage.
- `DATABASE_URL`: PostgreSQL connection string for registered account persistence and cross-device sync (optional in local SQLite dev).
- `DATABASE_PATH` / `DATABASE_DIR`: optional override for the local SQLite database file (defaults to `web_app/data/tvci.db`).

No Google OAuth or Google Drive credentials (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `DRIVE_TOKEN_ENCRYPTION_KEY`) are required or used.

In production, Docker Compose builds from the checked-in lockfile and starts the service from `web_app/`:

```sh
docker compose build
docker compose up -d
```

For local development, copy `.env.example` to `.env.local` and run `corepack pnpm run dev` from `web_app/` (port `1350` by default).

## Two Usage Modes

1. **Guest Mode (Zero-Login on `/`)**:
   - Any visitor on `/` enters the workspace immediately without signing in or connecting any third-party cloud storage.
   - Guests can browse official templates, draft with AI (subject to server anti-abuse rate limits), edit on the A4 canvas, save local drafts and settings in browser storage (`localStorage` + IndexedDB recovery), import `.docx`, export `.docx`/PDF, and clear all local browser data with one action.
   - Browser-local data may be lost when browser storage is cleared and is not synced across devices.

2. **Registered Account Mode (`/register`, `/login`, `/account`)**:
   - TVCI accounts use `username` + `password` (`scrypt` hash) with single-use recovery codes and explicit terms acceptance (`2026-10-02-v1`).
   - Signed-in users receive app-managed cross-device storage across 6 personal memory groups (`Hồ sơ cá nhân`, `Phong cách viết`, `Thư viện văn bản cá nhân`, `Tri thức cá nhân`, `Lịch sử soạn thảo`, `Thiết lập cá nhân`) via PostgreSQL (primary) or SQLite (local fallback), strictly isolated per `user_id`.
   - Supported personal library APIs: `/api/memory/settings`, `/api/memory/resources/[category]`, `/api/memory/resources/[category]/[id]`, and `/api/memory/backup` (`tvci-personal-memory-backup-v1` JSON export/restore).
   - Reference and knowledge files can be uploaded directly from `.docx`, `.pdf`, `.txt`, `.md`, or `.json`.
   - Word Add-in (`SettingsPanel`) exports and imports the same `tvci-personal-memory-backup-v1` JSON schema locally without requiring Drive or login.

## Privacy, AI Context, and Persistence

- **No silent learning**: Knowledge, References, and Templates are saved only upon explicit user action—never automatically extracted from editor text or AI prompts.
- **Opt-in & bounded AI context**: Profile/Knowledge usage is opt-in and capped; checked References are queued in browser memory, cleared after successful AI generation or new document reset, and AI works normally even with all personal memory disabled.
- **No stored API keys**: AI provider API keys remain in React session memory only and are never written to `localStorage`, cookies, or server databases.
- **Account deletion**: A normal user can delete their account after verifying current password, checking confirmation, and re-entering username. Deletion removes all local/PostgreSQL account data, resources, settings, and dictionary terms atomically.
