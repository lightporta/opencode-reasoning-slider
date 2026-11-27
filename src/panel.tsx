import { For, Show, createEffect, createMemo, createSignal, onCleanup } from "solid-js"
import { deferredVariant, filterModels, indexAt, levelColor, levelLabel, middleVariant, modelKey, variantIDs } from "./core"
import type { CatalogModel, Selection } from "./core"

export interface PanelAdapter {
  key(): string
  selection(): Selection | undefined
  models(): readonly CatalogModel[]
  loading(): boolean
  error(): string | undefined
  retry(): void
  setVariant(variant: string | undefined): boolean
  setModel(model: Selection): boolean
}

export function ReasoningPanel(props: { adapter: PanelAdapter }) {
  const api = props.adapter
  const [provider, setProvider] = createSignal<string>()
  const [query, setQuery] = createSignal("")
  const [browsing, setBrowsing] = createSignal(false)
  const [draft, setDraft] = createSignal<number>()
  const [failure, setFailure] = createSignal("")
  const selected = () => api.selection()
  const currentModel = createMemo(() => api.models().find((m) => modelKey(m) === modelKey(selected())))
  const variants = createMemo(() => variantIDs(currentModel()))
  const currentIndex = () => variants().indexOf(selected()?.variant ?? "")
  const position = () => draft() ?? (currentIndex() < 0 || variants().length < 2 ? 0 : currentIndex() / (variants().length - 1))
  const activeID = () => draft() === undefined ? selected()?.variant : variants()[indexAt(position(), variants().length)]
  const providers = createMemo(() => [...new Set(filterModels(api.models(), "").map((m) => m.providerID))])
  const matches = createMemo(() => filterModels(api.models(), query(), provider()))
  const writer = deferredVariant({
    key: () => JSON.stringify([api.key(), modelKey(selected())]),
    current: () => selected()?.variant,
    settled: () => setDraft(undefined),
    apply(variant) {
      const ok = api.setVariant(variant)
      setFailure(ok ? "" : "切换失败：该档位已不可用，请刷新模型目录。")
      setDraft(undefined)
      return ok
    },
  })

  createEffect(() => {
    api.key(); modelKey(selected()); selected()?.variant; variants().join("\n")
    writer.cancel()
    setDraft(undefined)
    setFailure("")
  })
  onCleanup(writer.cancel)

  const move = (value: number) => {
    const variant = variants()[indexAt(value, variants().length)]
    if (variant === undefined) return
    setDraft(value)
    writer.queue(variant)
  }
  const flush = () => { writer.flush(); setDraft(undefined) }
  const reset = () => {
    writer.cancel(); setDraft(undefined)
    setFailure(api.setVariant(undefined) ? "" : "当前模型不可用。")
  }
  const choose = (model: CatalogModel) => {
    if (modelKey(model) === modelKey(selected())) return
    writer.cancel(); setDraft(undefined)
    const ok = api.setModel({ providerID: model.providerID, modelID: model.modelID, variant: middleVariant(model) })
    // An empty variant list must explicitly reset a previously remembered model variant.
    if (ok && variantIDs(model).length === 0) api.setVariant(undefined)
    setFailure(ok ? "" : "切换失败：模型目录尚未就绪，或服务商未连接。")
  }

  return <section class="brs-panel" aria-label="模型与推理等级" onKeyDown={(event) => {
    if (event.key !== "Escape" || !browsing()) return
    event.preventDefault(); event.stopPropagation()
    if (provider()) { setProvider(undefined); setQuery("") } else setBrowsing(false)
  }}>
    <header class="brs-heading"><span class="brs-mark">◈</span><span>推理控制</span><span class="brs-kicker">OPENCODE</span></header>
    <button class="brs-model" onClick={() => setBrowsing(!browsing())} aria-expanded={browsing()}>
      <span class="brs-model-text"><strong>{currentModel()?.name ?? selected()?.modelID ?? "未选择模型"}</strong><small>{selected()?.providerID ?? "等待会话"}</small></span>
      <span class="brs-chevron" aria-hidden="true">{browsing() ? "⌃" : "⌄"}</span>
    </button>

    <div class="brs-effort" style={{ "--brs-color": levelColor(position()), "--brs-position": `${position() * 100}%`, "--brs-energy": String(position()) }}>
      <div class="brs-row"><span>推理等级</span><strong class="brs-value" aria-live="polite">{variants().length ? levelLabel(activeID()) : "无可调档位"}</strong></div>
      <Show when={variants().length > 0} fallback={<p class="brs-note">此模型未提供可调 variants，保持模型默认行为。</p>}>
        <div class="brs-slider" classList={{ "brs-is-default": activeID() === undefined }}>
          <div class="brs-rail"><div class="brs-fill"/><div class="brs-stars" aria-hidden="true"><i/><i/><i/><i/><i/><i/></div></div>
          <input type="range" min="0" max="1" step="0.001" value={position()} disabled={variants().length < 2}
            aria-label="推理等级" aria-valuetext={levelLabel(activeID())}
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
        <div class="brs-levels"><For each={variants()}>{(id, index) => <button classList={{ "brs-active": activeID() === id }} title={id}
          onClick={() => { move(variants().length < 2 ? 0 : index() / (variants().length - 1)); flush() }}>{levelLabel(id)}</button>}</For></div>
        <div class="brs-footnote"><span>{activeID() === undefined ? "跟随模型默认 · 不等于最低档" : `variant: ${activeID()}`}</span><button onClick={reset}>恢复默认 ↺</button></div>
      </Show>
    </div>

    <Show when={failure() || api.error()}><div class="brs-error" role="alert">{failure() || api.error()} <button onClick={() => api.retry()}>重试</button></div></Show>
    <Show when={api.loading()}><p class="brs-note" role="status">正在同步模型目录…</p></Show>
    <Show when={browsing()}>
      <div class="brs-browser">
        <div class="brs-browser-heading"><button onClick={() => { setProvider(undefined); setQuery("") }} disabled={!provider()}>←</button><span>{provider() ?? "选择服务商"}</span><span class="brs-count">{provider() ? matches().length : providers().length}</span></div>
        <input class="brs-search" type="search" aria-label="搜索模型" placeholder="搜索模型或服务商…" value={query()} onInput={(e) => setQuery(e.currentTarget.value)}/>
        <div class="brs-model-list">
          <Show when={provider() || query()} fallback={<For each={providers()}>{(id) => <button class="brs-option" onClick={() => setProvider(id)}><span>{id}</span><small>{filterModels(api.models(), "", id).length} 个模型　›</small></button>}</For>}>
            <For each={matches()}>{(model) => <button class="brs-option" aria-pressed={modelKey(model) === modelKey(selected())} onClick={() => choose(model)}>
              <span><strong>{model.name ?? model.modelID}</strong><small>{model.providerID} · {variantIDs(model).length} 档</small></span><span class="brs-check">{modelKey(model) === modelKey(selected()) ? "✓" : ""}</span>
            </button>}</For>
            <Show when={!matches().length}><p class="brs-note">没有匹配的模型。</p></Show>
          </Show>
          <Show when={!api.loading() && !api.models().length}><p class="brs-note">宿主未返回可用模型，请先连接服务商。</p></Show>
        </div>
      </div>
    </Show>
    <footer class="brs-footer"><span class="brs-dot"/> 原生模型档位 · 仅影响后续请求</footer>
  </section>
}
