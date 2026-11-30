# Better Reasoning Slider — OpenCode Desktop

A Codex-inspired reasoning-level slider reimplemented for **OpenCode Desktop 2.3.0**. It follows the interaction ideas of [Bai-2008/dsh-better-panel](https://github.com/Bai-2008/dsh-better-panel) with an independent, native OpenCode implementation: no DSH code, no host file modifications, and no DOM injection (it only repositions its own pill).

## Usage

Open an existing session. **The "provider/model" slot in the composer footer is now a "model · reasoning level" pill** (the native model chip and variant chip are hidden; the pill takes over that seat).

- Drag the blue-violet slider continuously; the level is written back on release or after a 260 ms pause.
- Click a level label, or focus the slider and use the arrow keys / Home / End.
- Click the model card to browse providers → models, with search. Switching models does not close the panel and selects the middle level by default (for even counts, the higher of the two).
- "Reset to default" hands control back to the model's default behavior — this is **not** the same as the lowest level or turning thinking off.
- Click outside to dismiss; Escape first leaves the provider/model browser, then returns to the host to close the overlay.
- You can also find it in the command palette as "Reasoning Level" / 「推理等级」, or run `/reasoning`.

## Language

The plugin ships **both English and Chinese copy** and follows the host's interface language signal (`ctx.locale.locale()`): the panel, pill, command and error messages switch together, including when the language changes while the app is running. `zh`, `zh-CN`, `zh-TW` and other `zh-*` tags select Chinese; everything else uses English. The pill's accessible name is localized too, and both forms are recognized by the native-model takeover. "Default" and the level names use the same locale.

## OpenCode integration

- Uses the native `ComposerPill.menu` extension; the host owns anchoring, focus and dismissal.
- **Takes over native model switching**: in sessions where the pill is present, the stylesheet makes the native "provider/model" button (`data-action="composer-model"`, both dialog and drawer forms) keep its box but stay invisible, and hides the following variant chip (the native reasoning level). `dock.ts` observes that seat via `ResizeObserver` and `MutationObserver` and absolutely positions the pill over it — the footer layout never shifts and idle frames do zero work. The takeover is anchored by `:has()` on this plugin's own pill (see `PILL_TITLE` in `core.ts`); draft/home/subagent sessions without a pill are unaffected. If a host update breaks the selector, the worst case is fail-open: the pill falls back above the composer and native controls reappear.
- Levels come from the current session server's `data.location.model`, shown in host order — no fixed four-level assumption.
- Switching uses `composer.setModel()` / `setVariant()`; the native menu stays in sync and settings are managed by the host.
- Changing session, model or level through the native menu during a drag cancels the pending delayed write.
- No variants → no fake slider; a single level cannot be dragged; errors are visible and retryable.
- Uses host theme tokens and respects system reduced-motion.
- **Desktop GUI only — no server/TUI entry point, no `cli.json` changes.**
- No runtime npm dependencies, no credential access, no prompt rewriting, no model requests.

The current GUI API offers no slot for replacing the native model selector (OpenCode has no `conversation.input.model` single slot like DSH). The takeover therefore has two steps: the stylesheet keeps the native chip's box invisible and hides the adjacent variant chip; at runtime `ResizeObserver` and a dock-scoped `MutationObserver` track its seat and position our pill into place on demand. If the selector breaks, the pill falls back above the composer and the native chip shows again (fail-open). Keyboard commands and the command palette still offer the native model picker as a fallback. Home, drafts without a session and subagent sessions have no usable Composer API, so no pill is shown and native buttons stay as they are. Levels affect subsequent requests only, never a generation already running.

Custom variants may encode speed or other modes: the plugin preserves the original IDs and host order rather than interpreting them as reasoning-token budgets.

## Local install locations

- Source: `~/Documents/Github-Projects/opencode-reasoning-slider/`
- Desktop runtime package: `~/.local/share/opencode/custom-plugins/better-reasoning-slider/`
- Registration: the `plugins` array in `~/.config/opencode/opencode.json`.

The installed package contains only the manifest and the prebuilt GUI bundle, kept separate from the development tree so dev dependencies, preview and test churn cannot trigger host reloads. `scripts/install.mjs` writes only into `~/.local/share/opencode/custom-plugins/better-reasoning-slider/` and leaves `~/.config/opencode/opencode.json` untouched.

## Development and updates

```sh
npm ci --ignore-scripts
npm test
npm run typecheck
npm run install:desktop
```

`install:desktop` builds and refreshes the runtime package without touching global config. On first installation, add the package's absolute path to the global config:

```json
{
  "plugins": ["/Users/your-name/.local/share/opencode/custom-plugins/better-reasoning-slider"]
}
```

Keep any existing array entries. OpenCode hot-reloads; if the UI does not refresh, use `/reload` — no CLI config change is needed.

## Verification

- `npm test`: 21 core tests covering 0/1/2/4/6/8/15 variants, debouncing, cancellation, external level changes, failed writes, bilingual copy/labels, and consistency between the takeover stylesheet and both localized pill `aria-label`s.
- `npm run typecheck`: validates against the `@opencode/plugin@2.2.7` SDK.
- `npm run build`: official GUI Vite preset, a single CommonJS bundle with Solid / SDK provided by the host.
- `npm run preview`: test host for the same production panel (not a separate UI).
- `npm run test:ui`: headless Chrome interaction tests against the preview, including dark/light/Chinese screenshots, narrow viewport, reduced motion and live language switching. Uses macOS Google Chrome by default; set `CHROME_PATH` for another executable. The preview has a language toggle so both copies can be checked without changing the app setting.
- After installation, confirm `features: { gui: true }`, `state.status: active`, and that the host bundle is byte-identical to the build output.

UI automation uses a mock Composer adapter and sends no paid model requests; it is not a per-provider remote reasoning-effect check.
`npm audit --omit=dev`: 0 vulnerabilities; transitive dev-SDK dependencies still report moderate audit notices and do not enter the runtime package.

## Uninstall

Remove only this plugin's path from the `plugins` array in the global `opencode.json`, keeping the other entries. No CLI settings change is needed.

## Credits

Visual and interaction inspiration: Codex, [dsh-better-panel](https://github.com/Bai-2008/dsh-better-panel) and its upstream [dsh-codex-effort-slider](https://github.com/Microqian2th/dsh-codex-effort-slider). The code is an independent implementation for the OpenCode V2 SDK.
