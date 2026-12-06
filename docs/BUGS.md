# UI fixes and known issues

## September 2026 refinement

- Centered avatar initials by making avatars direct grid children.
- Aligned tablet breakpoints and adapted message rows to the available pane width.
- Preserved the message list during touch selection and exposed bulk actions.
- Standardized folder-menu padding, nesting and icon spacing for Copy/Move.
- Fixed label-menu row sizing, hover backgrounds and light/dark contrast.
- Corrected confirmation results and preserved drafts after failed or timed-out saves.
- Synchronized custom controls with hidden, disabled and multi-select form state.
- Kept nested dropdown interactions inside their active overlay.
- Repaired compose recipient targeting and contact photo upload form structure.
- Refined editor dialogs, spellcheck menus, narrow settings forms and plugin controls.
- Removed hidden markup from message subjects passed to the AI summary interface.
- Refined empty states, icons, header spacing and drawer shadows.

See the [UI audit](UI-AUDIT-2026-09-11.md) for coverage and recorded verification.

## Fixed since the first release

- The compose formatting button now switches a new plain-text message to the HTML editor;
  it used to do nothing until the message was already in HTML (#6). Switching back to plain
  text asks for confirmation in the skin's dialog instead of being cancelled silently.
- Roboto Flex, the skin's UI font, was never loaded: the font build kept no `@font-face`
  (the font package had renamed its blocks), so every page fell back to the system font. The
  build now fails when the faces are missing, and the editor and message frames load the font too.

## Open UI checks

- The reported small white mark below Inbox was not reproduced; it is not claimed fixed.
- Identity switching requires a second switchable identity to verify its dropdown.

When reporting a bug, include the Roundcube version, relevant plugins, browser, viewport,
appearance mode and reproduction steps. Use fictional or redacted screenshot content.
