import { Command, ComposerPill, Plugin, Style, createKeyed } from "@opencode/plugin/gui"
import { createSignal, onCleanup } from "solid-js"
import { levelLabel, modelKey, pillTitle } from "./core"
import { catalog, translate } from "./i18n"
import { DOCK_SELECTOR, LANE_SELECTOR, NATIVE_MODEL_SELECTOR, PILL_SELECTOR, seatBox } from "./dock"
import { ReasoningPanel } from "./panel"
import type { PanelAdapter } from "./panel"
import css from "./panel.css?inline"

export default Plugin.define({
  // The host's interface language picks the copy; the panel reads the same signal.
  i18n: catalog,
  setup(ctx) {
    ctx.add(Style, css)
    const [error, setError] = createSignal<string>()
    const [loading, setLoading] = createSignal(false)
    const locale = () => ctx.locale.locale()
    const session = () => ctx.sessions.current()
    const models = () => session()?.server.data.location.model.list(session()?.location) ?? []
    let generation = 0
    const refresh = async () => {
      const target = session()
      if (!target) return
      const ticket = ++generation
      setLoading(true); setError(undefined)
      try { await target.server.data.location.model.sync(target.location) }
      catch (cause) {
        if (ticket === generation) setError(translate(locale(), "brs.error.sync", {
          message: cause instanceof Error ? cause.message : String(cause),
        }))
      }
      finally { if (ticket === generation) setLoading(false) }
    }
    createKeyed(() => session()?.key, () => { void refresh() })
    onCleanup(() => { generation++ })

    const adapter: PanelAdapter = {
      key: () => session()?.key ?? "",
      selection: () => ctx.screen.current()?.composer.model(),
      models, loading, error, locale,
      retry: () => void refresh(),
      setVariant: (variant) => ctx.screen.current()?.composer.setVariant(variant) ?? false,
      setModel: (model) => ctx.screen.current()?.composer.setModel(model) ?? false,
    }
    // Native composer popover: the host owns anchoring, focus, Escape and outside-click dismissal.
    ctx.add(ComposerPill, {
      id: "effort",
      show(input) {
        const chosen = input.screen.composer.model()
        if (!chosen) return undefined
        const list = input.session.server.data.location.model.list(input.session.location) ?? []
        const model = list.find((item) => modelKey(item) === modelKey(chosen))
        return { label: `${model?.name ?? chosen.modelID} · ${levelLabel(chosen.variant, locale())}`, title: pillTitle(locale()) }
      },
      menu: () => <ReasoningPanel adapter={adapter}/>,
    })
    // The host renders plugin pills in the lane above the composer and offers no slot inside
    // it, so we dock our pill onto the native model chip's seat: measure, then place it there
    // (absolute, inside the lane). The native chip keeps its box (visibility, see panel.css),
    // so the footer layout never shifts. Re-running each frame keeps the seat correct through
    // window/panel resizes, model changes and the host re-rendering the pill.
    const placePills = () => {
      for (const pill of document.querySelectorAll<HTMLElement>(PILL_SELECTOR)) {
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
        pill.style.position = "absolute"
        pill.style.left = left
        pill.style.top = top
        pill.style.zIndex = "2"
      }
    }
    if (typeof document !== "undefined" && typeof requestAnimationFrame === "function") {
      let frame = requestAnimationFrame(function tick() {
        frame = requestAnimationFrame(tick)
        try { placePills() } catch { /* a frame must never throw */ }
      })
      onCleanup(() => cancelAnimationFrame(frame))
    }
    ctx.add(Command, () => ({
      id: "reasoning", title: translate(locale(), "brs.command.title"), group: translate(locale(), "brs.command.group"), section: "model" as const,
      slash: { name: "reasoning" }, enabled: !!ctx.screen.current()?.composer.model(),
      run() {
        ctx.dialogs.open(() => <ctx.ui.Dialog title={pillTitle(locale())}><div style={{ padding: "20px" }}><ReasoningPanel adapter={adapter}/></div></ctx.ui.Dialog>)
      },
    }))
  },
})
