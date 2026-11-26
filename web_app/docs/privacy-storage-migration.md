# Storage & Legacy Drive Cleanup Migration

During database initialization (`initializeDatabase`), TVCI runs two idempotent privacy and storage maintenance steps:

1. **Legacy content table purge**: Checks for deprecated legacy document tables (`documents`, `document_versions`, `user_templates`, `audit_logs`). If present, drops them in foreign-key-safe order and performs vacuum / WAL truncation.
2. **Legacy Google Drive OAuth & connection cleanup (`cleanupLegacyGoogleDriveTables`)**:
   - Attempts best-effort AES-256-GCM decryption and token revocation (`oauth2.googleapis.com/revoke`) for any remaining rows in `drive_connections` when `DRIVE_TOKEN_ENCRYPTION_KEY` is still present in environment variables.
   - Never deletes, trashes, moves, or modifies any user files stored in Google Drive.
   - Safely drops `oauth_states` and `drive_connections` tables while preserving registered user accounts (`users`, `sessions`, `recovery_credentials`, `terms_acceptances`, `spellcheck_user_dictionary`).

The active schema adds app-managed personal memory tables:
- `user_resources` (partitioned strictly by `user_id` and `category` across `documents`, `templates`, `knowledge`, `references`)
- `user_memory_settings` (6-group profile, writing style, and opt-in AI preferences per `user_id`)

In multi-instance PostgreSQL deployments, `web_app/src/storage/postgres.ts` manages the matching `user_resources` and `user_memory_settings` tables automatically on first request.
