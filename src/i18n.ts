import type { Catalog } from "@opencode/plugin/gui"

/** One copy table per supported language, hosted by ctx.locale.locale() at runtime. */
export const en: Record<string, string> = {
  "brs.pill.title": "Model & Reasoning Level",
  "brs.command.title": "Reasoning Level",
  "brs.command.group": "Model",
  "brs.error.sync": "Failed to sync model catalog: {{message}}",
  "brs.heading": "Reasoning Control",
  "brs.model.none": "No model selected",
  "brs.model.waiting": "Waiting for a session",
  "brs.level.title": "Reasoning level",
  "brs.level.none": "No adjustable levels",
  "brs.level.note": "This model has no adjustable variants. Its default behavior is kept.",
  "brs.level.defaultNote": "Following model default · not the lowest level",
  "brs.reset": "Reset to default ↺",
  "brs.error.level": "Failed to switch: this level is no longer available. Refresh the model catalog.",
  "brs.error.current": "The current model is unavailable.",
  "brs.error.model": "Failed to switch: the model catalog is not ready, or the provider is not connected.",
  "brs.retry": "Retry",
  "brs.loading": "Syncing model catalog…",
  "brs.provider.select": "Select a provider",
  "brs.search.label": "Search models",
  "brs.search.placeholder": "Search models or providers…",
  "brs.models.count": "{{count}} models",
  "brs.levels.count": "{{count}} levels",
  "brs.noMatches": "No matching models.",
  "brs.noModels": "No models returned by the host. Connect a provider first.",
  "brs.footer": "Native model levels · affects future requests only",

  // Preview harness only (not part of the desktop plugin UI).
  "brs.preview.harness": "plugin test harness",
  "brs.preview.headline": "Reasoning, just right.",
  "brs.preview.subtitle": "Native OpenCode variants · smooth continuous drag · blue-violet energy track",
  "brs.preview.theme": "Toggle theme",
  "brs.preview.language": "Switch language",
  "brs.preview.sessionSwitch": "Simulate session switch",
  "brs.preview.nativeChange": "Simulate native level change",
  "brs.preview.catalogError": "Simulate catalog error",
  "brs.preview.rejectWrites": "Reject writes: {{state}}",
  "brs.preview.on": "On",
  "brs.preview.off": "Off",
  "brs.preview.testError": "test error",
  "brs.preview.model.reasoner": "OpenAI · Reasoner",
  "brs.preview.model.adaptive": "Adaptive reasoning",
  "brs.preview.model.eight": "Custom · 8 levels",
  "brs.preview.model.plain": "Plain · no levels",
  "brs.preview.model.one": "Single · one level",
}

export const zh: Record<string, string> = {
  "brs.pill.title": "模型与推理等级",
  "brs.command.title": "推理等级",
  "brs.command.group": "模型",
  "brs.error.sync": "模型目录同步失败：{{message}}",
  "brs.heading": "推理控制",
  "brs.model.none": "未选择模型",
  "brs.model.waiting": "等待会话",
  "brs.level.title": "推理等级",
  "brs.level.none": "无可调档位",
  "brs.level.note": "此模型未提供可调 variants，保持模型默认行为。",
  "brs.level.defaultNote": "跟随模型默认 · 不等于最低档",
  "brs.reset": "恢复默认 ↺",
  "brs.error.level": "切换失败：该档位已不可用，请刷新模型目录。",
  "brs.error.current": "当前模型不可用。",
  "brs.error.model": "切换失败：模型目录尚未就绪，或服务商未连接。",
  "brs.retry": "重试",
  "brs.loading": "正在同步模型目录…",
  "brs.provider.select": "选择服务商",
  "brs.search.label": "搜索模型",
  "brs.search.placeholder": "搜索模型或服务商…",
  "brs.models.count": "{{count}} 个模型",
  "brs.levels.count": "{{count}} 档",
  "brs.noMatches": "没有匹配的模型。",
  "brs.noModels": "宿主未返回可用模型，请先连接服务商。",
  "brs.footer": "原生模型档位 · 仅影响后续请求",

  // 仅预览环境使用（不进入桌面插件界面）。
  "brs.preview.harness": "插件验证环境",
  "brs.preview.headline": "让思考，恰到好处。",
  "brs.preview.subtitle": "OpenCode 原生 variants · 连续拖动 · 蓝紫能量轨道",
  "brs.preview.theme": "切换深浅主题",
  "brs.preview.language": "切换语言",
  "brs.preview.sessionSwitch": "模拟切换会话",
  "brs.preview.nativeChange": "模拟原生菜单改档",
  "brs.preview.catalogError": "模拟目录错误",
  "brs.preview.rejectWrites": "拒绝写入：{{state}}",
  "brs.preview.on": "开",
  "brs.preview.off": "关",
  "brs.preview.testError": "测试错误",
  "brs.preview.model.reasoner": "OpenAI · Reasoner",
  "brs.preview.model.adaptive": "自适应推理",
  "brs.preview.model.eight": "Custom · 8 档",
  "brs.preview.model.plain": "Plain · 无档位",
  "brs.preview.model.one": "Single · 单档",
}

/** BCP 47 tags the host may report; extra tags make ctx.t robust to region subtags. */
export const catalog: Catalog = {
  en, "en-US": en, "en-GB": en,
  zh, "zh-CN": zh, "zh-TW": zh, "zh-Hans": zh, "zh-Hant": zh,
}

export type Params = Record<string, string | number | boolean>

/** Local copy, resolved from the host's interface language signal. */
export function translate(locale: string, key: string, params?: Params): string {
  const template = (/^zh\b/i.test(locale) ? zh[key] : undefined) ?? en[key] ?? key
  return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(params?.[name] ?? ""))
}
