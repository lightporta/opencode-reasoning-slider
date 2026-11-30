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

/**
 * Measure all matching pills first, then write changed styles in a second pass so
 * multi-pane docks never interleave layout reads with DOM style mutations.
 */
export function placePills(root: ParentNode = document): void {
  const pills = root.querySelectorAll<HTMLElement>(PILL_SELECTOR)
  if (pills.length === 0) return
  const updates: { pill: HTMLElement; left: string; top: string }[] = []
  for (const pill of pills) {
    const dock = pill.closest<HTMLElement>(DOCK_SELECTOR)
    const lane = pill.closest<HTMLElement>(LANE_SELECTOR)
    if (!dock || !lane) continue
    const pillRect = pill.getBoundingClientRect()
    if (pillRect.height <= 0) continue
    const chip = dock.querySelector<HTMLElement>(NATIVE_MODEL_SELECTOR)?.getBoundingClientRect()
    if (!chip || chip.width <= 0 || chip.height <= 0) continue
    const seat = seatBox(chip, pillRect.height)
    const laneRect = lane.getBoundingClientRect()
    if (!Number.isFinite(seat.left) || !Number.isFinite(seat.top)) continue
    const left = `${Math.round(seat.left - laneRect.left)}px`
    const top = `${Math.round(seat.top - laneRect.top)}px`
    if (pill.style.position === "absolute" && pill.style.left === left && pill.style.top === top) continue
    updates.push({ pill, left, top })
  }
  for (const { pill, left, top } of updates) {
    pill.style.position = "absolute"
    pill.style.left = left
    pill.style.top = top
    pill.style.zIndex = "2"
  }
}

/**
 * Event-driven docking: ResizeObserver + scoped MutationObserver coalesce seat
 * updates into a single animation frame only when composer geometry or dock DOM
 * actually changes — zero wakeups when idle or while messages stream outside the dock.
 */
export function mountPillDocking(): () => void {
  if (typeof document === "undefined" || typeof requestAnimationFrame !== "function") return () => {}
  let frame = 0
  const trackedDocks = new Set<HTMLElement>()
  const observedResize = new Set<Element>()

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(flush)
  }

  const resizeObserver = typeof ResizeObserver === "function"
    ? new ResizeObserver(schedule)
    : undefined

  const watchResize = (el: Element | null | undefined) => {
    if (!el || !resizeObserver || observedResize.has(el)) return
    observedResize.add(el)
    resizeObserver.observe(el)
  }

  const dockObserver = typeof MutationObserver === "function"
    ? new MutationObserver((mutations) => {
        for (const m of mutations) {
          if (m.type === "attributes" && m.attributeName === "style" &&
              (m.target as Element).hasAttribute?.("data-composer-pill")) continue
          schedule()
          return
        }
      })
    : undefined

  const syncTargets = () => {
    for (const el of observedResize) {
      if (!el.isConnected) {
        resizeObserver?.unobserve(el)
        observedResize.delete(el)
      }
    }
    for (const dock of trackedDocks) {
      if (!dock.isConnected) trackedDocks.delete(dock)
    }
    for (const dock of document.querySelectorAll<HTMLElement>(DOCK_SELECTOR)) {
      if (!trackedDocks.has(dock)) {
        trackedDocks.add(dock)
        dockObserver?.observe(dock, { subtree: true, childList: true, attributes: true, characterData: true })
      }
      watchResize(dock)
      watchResize(dock.querySelector(LANE_SELECTOR))
      watchResize(dock.querySelector(CONTROLS_SELECTOR))
      watchResize(dock.querySelector(NATIVE_MODEL_SELECTOR))
      for (const pill of dock.querySelectorAll(PILL_SELECTOR)) watchResize(pill)
    }
  }

  function flush() {
    frame = 0
    try {
      syncTargets()
      placePills()
    } catch { /* a frame callback must never throw */ }
  }

  const hasDockNode = (nodes: NodeList): boolean => {
    for (const node of nodes) {
      if (node.nodeType !== 1) continue
      const el = node as Element
      if (el.matches(DOCK_SELECTOR) || el.querySelector(DOCK_SELECTOR)) return true
    }
    return false
  }

  const rootObserver = typeof MutationObserver === "function" && document.documentElement
    ? new MutationObserver((mutations) => {
        for (const m of mutations) {
          if (hasDockNode(m.addedNodes) || hasDockNode(m.removedNodes)) {
            schedule()
            return
          }
        }
      })
    : undefined

  if (document.documentElement) rootObserver?.observe(document.documentElement, { childList: true, subtree: true })
  if (typeof window !== "undefined") window.addEventListener("resize", schedule, { passive: true })
  schedule()

  return () => {
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    rootObserver?.disconnect()
    dockObserver?.disconnect()
    resizeObserver?.disconnect()
    observedResize.clear()
    trackedDocks.clear()
    if (typeof window !== "undefined") window.removeEventListener("resize", schedule)
  }
}
