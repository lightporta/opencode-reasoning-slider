import { render } from "solid-js/web"
import { createSignal } from "solid-js"
import { ReasoningPanel } from "../src/panel"
import { variantIDs } from "../src/core"
import type { CatalogModel, Selection } from "../src/core"
import "../src/panel.css"
import "./preview.css"

// This mounts the production panel, not a separate visual mock. Only the host adapter is fake.
const models: CatalogModel[] = [
  { providerID: "openai", modelID: "reasoner", name: "OpenAI · Reasoner", variants: ["low", "medium", "high", "xhigh"] },
  { providerID: "anthropic", modelID: "adaptive", name: "Adaptive reasoning", variants: ["low", "medium", "high", "max"] },
  { providerID: "custom", modelID: "eight", name: "Custom · 8 档", variants: ["none", "minimal", "low", "medium", "high", "xhigh", "ultra", "max"] },
  { providerID: "custom", modelID: "plain", name: "Plain · 无档位", variants: [] },
  { providerID: "custom", modelID: "one", name: "Single · 单档", variants: ["high"] },
]
function Preview() {
  const [selection, select] = createSignal<Selection>({ providerID: "openai", modelID: "reasoner", variant: "high" })
  const [key, setKey] = createSignal("preview-a")
  const [dark, setDark] = createSignal(true)
  const [writes, setWrites] = createSignal(0)
  const [error, setError] = createSignal<string>()
  const [reject, setReject] = createSignal(false)
  return <main class="preview" classList={{ light: !dark() }}>
    <div class="preview-shell"><div class="preview-top"><span>◈ opencode <small>插件验证环境</small></span><button onClick={() => setDark(!dark())}>切换深浅主题</button></div>
      <div class="preview-copy"><span>REASONING, IN YOUR CONTROL</span><h1>让思考，恰到好处。</h1><p>OpenCode 原生 variants · 连续拖动 · 蓝紫能量轨道</p></div>
      <div class="preview-card"><ReasoningPanel adapter={{
        key, selection, models: () => models, loading: () => false, error, retry: () => setError(undefined),
        setModel(model) { if (reject()) return false; select(model); setWrites(writes() + 1); return true },
        setVariant(variant) {
          if (reject() || (variant !== undefined && !variantIDs(models.find((m) => m.modelID === selection().modelID)).includes(variant))) return false
          select({ ...selection(), variant }); setWrites(writes() + 1); return true
        },
      }}/></div>
      <div class="preview-controls"><button onClick={() => { setKey(key() === "preview-a" ? "preview-b" : "preview-a"); select({ providerID: "custom", modelID: "eight", variant: "low" }) }}>模拟切换会话</button><button onClick={() => select({ ...selection(), variant: "low" })}>模拟原生菜单改档</button><button onClick={() => setError("模型目录同步失败：测试错误")}>模拟目录错误</button><button aria-pressed={reject()} onClick={() => setReject(!reject())}>拒绝写入：{reject() ? "开" : "关"}</button></div>
      <output id="host-state">{JSON.stringify({ session: key(), ...selection(), writes: writes() })}</output>
    </div>
  </main>
}
render(() => <Preview/>, document.getElementById("root")!)
