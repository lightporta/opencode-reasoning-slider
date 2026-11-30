import { render } from "solid-js/web"
import { createMemo, createSignal } from "solid-js"
import { ReasoningPanel } from "../src/panel"
import { isChineseLocale, sameModel, variantIDs } from "../src/core"
import { translatePreview } from "./i18n"
import type { CatalogModel, Selection } from "../src/core"
import "../src/panel.css"
import "./preview.css"

// This mounts the production panel, not a separate visual mock. Only the host adapter is fake.
// Model catalog data comes from the host; here names are localized like the rest of the UI.
const baseModels: (Omit<CatalogModel, "name"> & { nameKey: string })[] = [
  { providerID: "openai", modelID: "reasoner", nameKey: "brs.preview.model.reasoner", variants: ["low", "medium", "high", "xhigh"] },
  { providerID: "anthropic", modelID: "adaptive", nameKey: "brs.preview.model.adaptive", variants: ["low", "medium", "high", "max"] },
  { providerID: "custom", modelID: "eight", nameKey: "brs.preview.model.eight", variants: ["none", "minimal", "low", "medium", "high", "xhigh", "ultra", "max"] },
  { providerID: "custom", modelID: "plain", nameKey: "brs.preview.model.plain", variants: [] },
  { providerID: "custom", modelID: "one", nameKey: "brs.preview.model.one", variants: ["high"] },
]
function Preview() {
  const [selection, select] = createSignal<Selection>({ providerID: "openai", modelID: "reasoner", variant: "high" })
  const [key, setKey] = createSignal("preview-a")
  const [dark, setDark] = createSignal(true)
  const [locale, setLocale] = createSignal("en")
  const [writes, setWrites] = createSignal(0)
  const [error, setError] = createSignal<string>()
  const [reject, setReject] = createSignal(false)
  const t = (name: string, params?: Record<string, string | number | boolean>) => translatePreview(locale(), name, params)
  const models = createMemo(() => baseModels.map(({ nameKey, ...model }) => ({ ...model, name: t(nameKey) })))
  return <main class="preview" classList={{ light: !dark() }}>
    <div class="preview-shell"><div class="preview-top">
      <span>◈ opencode <small>{t("brs.preview.harness")}</small></span>
      <div class="preview-top-actions">
        <button aria-label={t("brs.preview.language")} onClick={() => setLocale(isChineseLocale(locale()) ? "en" : "zh-CN")}>{isChineseLocale(locale()) ? "English" : "中文"}</button>
        <button onClick={() => setDark(!dark())}>{t("brs.preview.theme")}</button>
      </div>
    </div>
      <div class="preview-copy"><span>REASONING, IN YOUR CONTROL</span><h1>{t("brs.preview.headline")}</h1><p>{t("brs.preview.subtitle")}</p></div>
      <div class="preview-card"><ReasoningPanel adapter={{
        key, selection, models, loading: () => false, error, locale, retry: () => setError(undefined),
        setModel(model) { if (reject()) return false; select(model); setWrites(writes() + 1); return true },
        setVariant(variant) {
          if (reject() || (variant !== undefined && !variantIDs(models().find((m) => sameModel(m, selection()))).includes(variant))) return false
          select({ ...selection(), variant }); setWrites(writes() + 1); return true
        },
      }}/></div>
      <div class="preview-controls"><button onClick={() => { setKey(key() === "preview-a" ? "preview-b" : "preview-a"); select({ providerID: "custom", modelID: "eight", variant: "low" }) }}>{t("brs.preview.sessionSwitch")}</button><button onClick={() => select({ ...selection(), variant: "low" })}>{t("brs.preview.nativeChange")}</button><button onClick={() => setError(t("brs.error.sync", { message: t("brs.preview.testError") }))}>{t("brs.preview.catalogError")}</button><button aria-pressed={reject()} onClick={() => setReject(!reject())}>{t("brs.preview.rejectWrites", { state: reject() ? t("brs.preview.on") : t("brs.preview.off") })}</button></div>
      <output id="host-state">{JSON.stringify({ session: key(), ...selection(), writes: writes() })}</output>
    </div>
  </main>
}
render(() => <Preview/>, document.getElementById("root")!)
