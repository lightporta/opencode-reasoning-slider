import { For, Show, createEffect, createMemo, createSelector, createSignal, onCleanup } from "solid-js"
import { deferredVariant, filterModels, indexAt, levelColor, levelLabel, middleVariant, modelKey, pillTitle, providerCounts, sameModel, sameStrings, variantIDs } from "./core"
import { translate } from "./i18n"
import type { CatalogModel, Selection } from "./core"
import type { Params } from "./i18n"

export interface PanelAdapter {
  key(): string
  selection(): Selection | undefined
  models(): readonly CatalogModel[]
  loading(): boolean
  error(): string | undefined
  /** The host's interface language (BCP 47). Drives every visible string. */
  locale(): string
  retry(): void
  setVariant(variant: string | undefined): boolean
  setModel(model: Selection): boolean
}

export function ReasoningPanel(props: { adapter: PanelAdapter }) {
  const api = props.adapter
  const t = (key: string, params?: Params) => translate(api.locale(), key, params)
  const [provider, setProvider] = createSignal<string>()
  const [query, setQuery] = createSignal("")
  const [browsing, setBrowsing] = createSignal(false)
  const [draft, setDraft] = createSignal<number>()
  const [failure, setFailure] = createSignal("")
  const selected = () => api.selection()
  const isSelectedKey = createSelector(() => modelKey(selected()))
  const currentModel = createMemo(() => {
    const chosen = selected()
    return chosen ? api.models().find((m) => sameModel(m, chosen)) : undefined
  })
  const variants = createMemo(() => variantIDs(currentModel()), [], { equals: sameStrings })
  const currentIndex = () => variants().indexOf(selected()?.variant ?? "")
  const position = () => draft() ?? (currentIndex() < 0 || variants().length < 2 ? 0 : currentIndex() / (variants().length - 1))
  const activeID = () => draft() === undefined ? selected()?.variant : variants()[indexAt(position(), variants().length)]
  const providers = createMemo(() => browsing() ? providerCounts(api.models()) : [])
  const matches = createMemo(() => browsing() && Boolean(provider() || query()) ? filterModels(api.models(), query(), provider()) : [])
  const writer = deferredVariant({
    key: () => JSON.stringify([api.key(), modelKey(selected())]),
    current: () => selected()?.variant,
    settled: () => setDraft(undefined),
    apply(variant) {
      const ok = api.setVariant(variant)
      setFailure(ok ? "" : t("brs.error.level"))
      setDraft(undefined)
      return ok
    },
  })

  createEffect(() => {
    api.key()
    modelKey(selected())
    selected()?.variant
    variants()
    writer.cancel()
    setDraft(undefined)
    setFailure("")
  })
  onCleanup(writer.cancel)

  // Frame-driven visuals: the thumb still follows the native input value, while the
  // fill/energy glide toward it on requestAnimationFrame with delta-time smoothing.
  // Painting custom properties (which only drive composited transform/opacity) keeps
  // the drag at display refresh rate and avoids a forced layout per input event.
  const reducedMotion = typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : undefined
  let effort: HTMLDivElement | undefined
  let frame = 0
  let lastTime = 0
  let visual = position()
  const initialScale = visual
  const initialColor = levelColor(visual)
  const paint = (now: number) => {
    const target = position()
    const gap = target - visual
    const dt = lastTime > 0 ? Math.min(64, Math.max(0, now - lastTime)) : 16.67
    lastTime = now
    const alpha = 1 - Math.pow(1 - 0.32, dt / 16.67)
    visual = reducedMotion?.matches || Math.abs(gap) < 0.0005 ? target : visual + gap * alpha
    const el = effort
    if (el) {
      el.style.setProperty("--brs-scale", String(visual))
      el.style.setProperty("--brs-color", levelColor(visual))
      el.style.setProperty("--brs-energy", String(visual))
    }
    if (Math.abs(target - visual) > 0.0005) {
      frame = requestAnimationFrame(paint)
    } else {
      frame = 0
      lastTime = 0
    }
  }
  createEffect(() => {
    const target = position()
    if (target === visual && !frame) return
    if (!frame && typeof requestAnimationFrame === "function") frame = requestAnimationFrame(paint)
  })
  onCleanup(() => { if (frame) cancelAnimationFrame(frame) })

  const move = (value: number) => {
    const variant = variants()[indexAt(value, variants().length)]
    if (variant === undefined) return
    setDraft(value)
    writer.queue(variant)
  }
  const flush = () => { writer.flush(); setDraft(undefined) }
  const reset = () => {
    writer.cancel(); setDraft(undefined)
    setFailure(api.setVariant(undefined) ? "" : t("brs.error.current"))
  }
  const choose = (model: CatalogModel) => {
    if (sameModel(model, selected())) return
    writer.cancel(); setDraft(undefined)
    const ok = api.setModel({ providerID: model.providerID, modelID: model.modelID, variant: middleVariant(model) })
    // An empty variant list must explicitly reset a previously remembered model variant.
    if (ok && variantIDs(model).length === 0) api.setVariant(undefined)
    setFailure(ok ? "" : t("brs.error.model"))
  }

  return <section class="brs-panel" aria-label={pillTitle(api.locale())} onKeyDown={(event) => {
    if (event.key !== "Escape" || !browsing()) return
    event.preventDefault(); event.stopPropagation()
    if (provider()) { setProvider(undefined); setQuery("") } else setBrowsing(false)
  }}>
    <header class="brs-heading"><span class="brs-mark">◈</span><span>{t("brs.heading")}</span><span class="brs-kicker">OPENCODE</span></header>
    <button type="button" class="brs-model" onClick={() => setBrowsing(!browsing())} aria-expanded={browsing()}>
      <span class="brs-model-text"><strong>{currentModel()?.name ?? selected()?.modelID ?? t("brs.model.none")}</strong><small>{selected()?.providerID ?? t("brs.model.waiting")}</small></span>
      <span class="brs-chevron" aria-hidden="true">{browsing() ? "⌃" : "⌄"}</span>
    </button>

    <div class="brs-effort" ref={effort} style={`--brs-scale:${initialScale};--brs-color:${initialColor};--brs-energy:${initialScale}`}>
      <div class="brs-row"><span>{t("brs.level.title")}</span><strong class="brs-value" aria-live="polite">{variants().length ? levelLabel(activeID(), api.locale()) : t("brs.level.none")}</strong></div>
      <Show when={variants().length > 0} fallback={<p class="brs-note">{t("brs.level.note")}</p>}>
        <div class="brs-slider" classList={{ "brs-is-default": activeID() === undefined }}>
          <div class="brs-rail"><div class="brs-fill"/><div class="brs-stars" aria-hidden="true"><i/><i/><i/><i/><i/><i/></div></div>
          <input type="range" min="0" max="1" step="0.001" value={position()} disabled={variants().length < 2}
            aria-label={t("brs.level.title")} aria-valuetext={levelLabel(activeID(), api.locale())}
            onInput={(e) => move(e.currentTarget.valueAsNumber)}
            onPointerUp={flush} onPointerCancel={() => { writer.cancel(); setDraft(undefined) }} onBlur={flush}
            onKeyDown={(event) => {
              const direction = event.key === "ArrowRight" || event.key === "ArrowUp" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowDown" ? -1 : 0
              if (!direction && event.key !== "Home" && event.key !== "End") return
              event.preventDefault()
              const index = event.key === "Home" ? 0 : event.key === "End" ? variants().length - 1 : Math.max(0, Math.min(variants().length - 1, indexAt(position(), variants().length) + direction))
              move(variants().length < 2 ? 0 : index / (variants().length - 1)); flush()
            }}/>
        </div>
        <div class="brs-levels"><For each={variants()}>{(id, index) => <button type="button" classList={{ "brs-active": activeID() === id }} title={id}
          onClick={() => { move(variants().length < 2 ? 0 : index() / (variants().length - 1)); flush() }}>{levelLabel(id, api.locale())}</button>}</For></div>
        <div class="brs-footnote"><span>{activeID() === undefined ? t("brs.level.defaultNote") : t("brs.level.variant", { id: activeID()! })}</span><button type="button" onClick={reset}>{t("brs.reset")}</button></div>
      </Show>
    </div>

    <Show when={failure() || api.error()}><div class="brs-error" role="alert">{failure() || api.error()} <button type="button" onClick={() => { setFailure(""); api.retry() }}>{t("brs.retry")}</button></div></Show>
    <Show when={api.loading()}><p class="brs-note" role="status">{t("brs.loading")}</p></Show>
    <Show when={browsing()}>
      <div class="brs-browser">
        <div class="brs-browser-heading"><button type="button" aria-label={t("brs.browser.back")} onClick={() => { setProvider(undefined); setQuery("") }} disabled={!provider()}>←</button><span>{provider() ?? t("brs.provider.select")}</span><span class="brs-count">{provider() ? matches().length : providers().length}</span></div>
        <input class="brs-search" type="search" aria-label={t("brs.search.label")} placeholder={t("brs.search.placeholder")} value={query()} onInput={(e) => setQuery(e.currentTarget.value)}/>
        <div class="brs-model-list">
          <Show when={provider() || query()} fallback={<For each={providers()}>{(item) => <button type="button" class="brs-option" onClick={() => setProvider(item.id)}><span>{item.id}</span><small>{t("brs.models.count", { count: item.count })}　›</small></button>}</For>}>
            <For each={matches()}>{(model) => {
              const key = modelKey(model)
              return <button type="button" class="brs-option" aria-pressed={isSelectedKey(key)} onClick={() => choose(model)}>
                <span><strong>{model.name ?? model.modelID}</strong><small>{model.providerID} · {t("brs.levels.count", { count: variantIDs(model).length })}</small></span><span class="brs-check">{isSelectedKey(key) ? "✓" : ""}</span>
              </button>
            }}</For>
            <Show when={!matches().length}><p class="brs-note">{t("brs.noMatches")}</p></Show>
          </Show>
          <Show when={!api.loading() && !api.models().length}><p class="brs-note">{t("brs.noModels")}</p></Show>
        </div>
      </div>
    </Show>
    <footer class="brs-footer"><span class="brs-dot"/> {t("brs.footer")}</footer>
  </section>
}
