# UI/UX Onboarding & Compact UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Provide a welcoming, intuitive onboarding flow (choose template / blank document / inspect docx), eliminate the 31-error cognitive overload on initial load, adapt the "Cá nhân" tab for guest users, and streamline typography & button sizing across Header, Toolbar, and Sidebar.

**Architecture:** 
- Add a reusable `DocumentOnboardingCard` component in `EditorWorkspace.tsx` visible when a new document is opened, giving 3 clear action paths.
- Adjust default sidebar behavior so it does not auto-open the audit panel with 31 warnings on first load.
- Detect guest users (`user.username === 'khach'`) to adapt the Personal Storage panel from Google Drive connect to Local Machine Storage (`Lưu trên máy`).
- Apply compact sizing (`h-8` buttons, `h-11` header, refined `Inter` typography).

**Tech Stack:** React 18, Next.js 15, Tailwind CSS, Lucide Icons, Vitest, Testing Library.

**Spec:** [docs/superpowers/specs/2026-11-09-ui-ux-onboarding-design.md](file:///e:/CODING/TVCI_word_addins/docs/superpowers/specs/2026-11-09-ui-ux-onboarding-design.md)

## Global Constraints
- Preserve all existing 1,125 passing tests without breaking Word Add-in or Next.js contracts.
- Header height reduced to 44px (`h-11`), buttons standardized to `h-8` with clear accessible labels.
- Minimum font floor is 11px/12px (`text-[11px]` or `text-xs`); no illegible micro-text.
- Zero regressions in DOCX import, export, or administrative template insertion.

## Review Focus
- Document onboarding card dismisses cleanly as soon as user types or selects a template.
- Guest user does not encounter Google Drive OAuth error prompts.
- Mobile viewport (360px - 390px) retains full accessibility and touch targets without overflow.
- Audit panel only runs when user chooses to inspect or requests safe-fix.
- All ESLint strict rules pass with 0 errors.

---

### Task 1: Compact UI & Typography (Header & Toolbar)

**Files:**
- Modify: `web_app/src/components/layout/Header.tsx`
- Modify: `web_app/src/components/editor/EditorToolbar.tsx`
- Test: `web_app/src/components/editor/EditorToolbar.test.tsx`

**Interfaces:**
- Consumes: Existing Header & Toolbar props.
- Produces: Compact Header (`h-11`), compact Action buttons (`h-8`), compact Toolbar (`h-9`), clean typography.

- [ ] **Step 1: Update unit tests for compact Header and Toolbar**
  Ensure tests assert accessible labels and verify the compact button structure.
- [ ] **Step 2: Run test to verify failure/baseline**
  Run: `pnpm --dir web_app test src/components/editor/EditorToolbar.test.tsx`
- [ ] **Step 3: Implement compact styling in Header.tsx and EditorToolbar.tsx**
  Reduce Header height from `h-14` to `h-11` (44px), standardize button heights to `h-8`, tighten padding, apply Inter typography.
- [ ] **Step 4: Verify tests pass**
  Run: `pnpm --dir web_app test src/components/editor/EditorToolbar.test.tsx`
- [ ] **Step 5: Commit**
  `git commit -m "feat(ui): compact header and editor toolbar with refined typography"`

---

### Task 2: Guest Mode Isolation (Local Storage vs Drive)

**Files:**
- Modify: `web_app/src/components/layout/Sidebar.tsx`
- Modify: `web_app/src/components/drive/PersonalStoragePanel.tsx`
- Test: `web_app/tests/drive/personal-storage-ui.test.tsx`

**Interfaces:**
- Consumes: `user?: { username: string; role: string }`
- Produces: Guest mode label "Lưu trên máy" instead of "Cá nhân", local storage management without Google Drive token requirements.

- [ ] **Step 1: Write unit test for guest mode PersonalStoragePanel**
  Verify that for guest user (`khach`), Google Drive connect CTA is replaced with local browser storage explanation and create-account prompt.
- [ ] **Step 2: Run test to verify failure**
  Run: `pnpm --dir web_app test tests/drive/personal-storage-ui.test.tsx`
- [ ] **Step 3: Implement guest mode branching in Sidebar.tsx & PersonalStoragePanel.tsx**
  Rename tab to "Lưu trên máy" for `khach`, show local file export and draft list, render friendly registration prompt for cloud sync.
- [ ] **Step 4: Verify tests pass**
  Run: `pnpm --dir web_app test tests/drive/personal-storage-ui.test.tsx`
- [ ] **Step 5: Commit**
  `git commit -m "feat(auth): adapt personal storage panel for guest users"`

---

### Task 3: Onboarding & Default State Optimization (Eliminate 31-error Overload)

**Files:**
- Create: `web_app/src/components/editor/DocumentOnboardingCard.tsx`
- Modify: `web_app/src/components/editor/EditorWorkspace.tsx`
- Test: `web_app/tests/unit/workspace-layout.test.tsx`

**Interfaces:**
- Consumes: `onSelectTemplateMode: () => void`, `onBlankDocumentMode: () => void`, `onInspectDocumentMode: () => void`
- Produces: Clean onboarding banner on empty/initial document canvas; default sidebar state starts collapsed or in templates view instead of force-opening 31 audit errors.

- [ ] **Step 1: Write test for onboarding presentation on initial empty document**
  Verify that onboarding card is visible when starting a new document and disappears upon user action.
- [ ] **Step 2: Run test to verify failure**
  Run: `pnpm --dir web_app test tests/unit/workspace-layout.test.tsx`
- [ ] **Step 3: Create DocumentOnboardingCard.tsx and integrate in EditorWorkspace.tsx**
  Implement 3 intuitive action cards: (1) Chọn mẫu văn bản chuẩn Nghị định 30, (2) Soạn thảo tự do, (3) Nạp file DOCX để kiểm tra. Adjust initial sidebar state so audit errors do not auto-expand.
- [ ] **Step 4: Verify tests pass**
  Run: `pnpm --dir web_app test tests/unit/workspace-layout.test.tsx`
- [ ] **Step 5: Commit**
  `git commit -m "feat(ux): add document onboarding card and eliminate initial audit error overload"`

---

### Task 4: Full Verification, Docker Production Build & Sideload Check

**Files:**
- Check all modified files.

- [ ] **Step 1: Run typecheck and lint**
  Run: `pnpm --dir web_app typecheck` and `pnpm --dir web_app lint`
- [ ] **Step 2: Run all unit & integration tests**
  Run: `pnpm --dir web_app test`
- [ ] **Step 3: Build Docker production container**
  Run: `docker compose -f web_app/docker-compose.yml up -d --build`
- [ ] **Step 4: Verify http://localhost:2350**
  Verify HTTP 200 and visual state.
- [ ] **Step 5: Final commit & report**
