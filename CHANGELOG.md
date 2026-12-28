# Changelog

## 1.3.1 — 2026-12-28

- Updated the declared DSH compatibility to `^0.4.0-rc.1`; plugin behavior and settings format are unchanged from 1.3.0.  
- Added installation/update instructions in `INSTALL.md`.

## 1.3.0 — 2026-12-24

- Renamed the visible plugin to **Workspace colors** (DSH sentence-case naming); locale metadata, settings heading, documentation, and package metadata now use the same name.
- Replaced HEX labels in the workspace color submenu and palette settings with localized, editable color names: Розовый / Pink, Персиковый / Peach, Жёлтый / Yellow, Зелёный / Green, Бирюзовый / Teal, Голубой / Blue, Фиолетовый / Violet, Песочный / Sand. The submenu now visibly shows these names beside swatches (the old clip rule was removed). New colors get a localized custom name; auto-generated fallback names are not stored, so they re-localize when the interface language changes. HEX is kept only as the internal value of the native color picker.
- Added a **Fill style** setting with two choices:
  - **Adaptive to theme (default)** restores the 1.2 look: a 24% `color-mix` tint in the light theme, 14% in the dark theme, with theme-coloured text and selected-session bar/outline.
  - **Exact colors** uses the exact opaque palette fill with no fill-theme mixing or dark-theme overrides; text, icons, and the selected-session marker use the higher-contrast of black/white (WCAG ratio at least 4.5:1).
- Both modes round only the outer corners of each rendered workspace group using DSH's native `--dsw-radius-md` token. Structural `:has()` selectors follow the actual visible row order: archived/hidden sessions are ignored, pinned reordering is respected, a collapsed group rounds all header corners, and a flat session list without headers gets no group rounding. Intermediate rows stay flush with no gaps.
- Settings schema version 4 adds `fillMode` (`adaptive` | `static`, default `adaptive`). Version 2 and 3 palette entries/names/assignments migrate without being reset; version 1 migrations still start from the current eight-color palette.
- Kept save errors localized (no raw `save-failed` token in the UI) and expanded automated coverage to 28 tests.
- Added MIT license, GitHub metadata, and changelog.
