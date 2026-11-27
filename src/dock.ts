import { PILL_TITLE, PILL_TITLE_ZH } from "./core.ts"

/**
 * The host's composer anatomy, as stable hooks (verified against OpenCode Desktop 2.3.0):
 * - `[data-component="session-composer-dock"]` wraps the lane and the composer of one screen.
 * - Plugin pills live in `[data-component="session-composer-lane"]` as `button[data-composer-pill]`.
 * - The native model chip is `[data-action="composer-model"]` inside the composer footer.
 * - The native variant chip is its next sibling (rendered only when the model has variants).
 */
export const PILL_SELECTOR = `[data-composer-pill][aria-label="${PILL_TITLE}"], [data-composer-pill][aria-label="${PILL_TITLE_ZH}"]`
export const DOCK_SELECTOR = '[data-component="session-composer-dock"]'
export const LANE_SELECTOR = '[data-component="session-composer-lane"]'
export const CONTROLS_SELECTOR = '[data-slot="composer-controls"]'
export const NATIVE_MODEL_SELECTOR = '[data-action="composer-model"]'

export interface Box {
  left: number
  top: number
  width: number
  height: number
}

/**
 * Where our pill sits: the seat of the native chip, vertically centred on it.
 * Without a chip (the host is still loading the catalog and renders no placeholder)
 * there is no seat to take, so the caller leaves the pill in the lane instead of
 * guessing at the controls row, which would cover the agent selector.
 */
export function seatBox(chip: Box, pillHeight: number): { left: number; top: number } {
  return { left: chip.left, top: chip.top + (chip.height - pillHeight) / 2 }
}
