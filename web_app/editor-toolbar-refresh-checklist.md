# Editor toolbar refresh checklist

- [x] Add toolbar interaction, accessibility, command, default-value, spell-check, and responsive-layout tests; confirm the new tests fail before the UI change.
- [x] Update `src/components/editor/EditorToolbar.tsx` with labelled groups, live Tiptap state, 36px controls, focus rings, and a keyboard-focusable horizontal scroller while preserving commands and defaults.
- [x] Add scoped scrollbar styling; leave Header, A4 canvas, export, Drive, audit, and editor schema unchanged.
- [x] Run focused toolbar tests: 5 passed.
- [x] Run `pnpm --dir web_app typecheck`: exit 0.
- [x] Run `pnpm --dir web_app build`: exit 0; existing warnings remain in Header and StatusBar.
- [x] Run `pnpm --dir web_app lint`: exit 0; 3 existing warnings remain in Header and StatusBar.
- [x] Run the full test suite: 477 passed, 4 failed in unrelated Header, Sidebar, and StatusBar expectations.
- [x] Preserve the pre-existing `tsconfig.tsbuildinfo` contents across typecheck/build verification.

## Task 9: Horizontal overflow discoverability

- [x] Add failing tests for hidden controls without overflow, visible accessible controls with overflow, exact start/end disabled states, and arrow click scrolling.
- [x] Add overflow measurement with `ResizeObserver`, scroll updates, and a window-resize fallback; keep the toolbar width constrained and preserve editor selection.
- [x] Run focused toolbar tests (7 passed), the full test suite (530 passed), typecheck, lint (0 errors; 3 existing warnings), production build, and manifest validation; restore the original `tsconfig.tsbuildinfo` contents after verification.
