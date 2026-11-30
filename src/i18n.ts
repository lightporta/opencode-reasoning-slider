import type { Catalog } from "@opencode/plugin/gui"
import { PILL_TITLE, PILL_TITLE_ZH, isChineseLocale } from "./core.ts"

/** One copy table per supported language, hosted by ctx.locale.locale() at runtime. */
export const en: Record<string, string> = {
  "brs.pill.title": PILL_TITLE,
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
  "brs.level.variant": "variant: {{id}}",
  "brs.reset": "Reset to default ↺",
  "brs.error.level": "Failed to switch: this level is no longer available. Refresh the model catalog.",
  "brs.error.current": "The current model is unavailable.",
  "brs.error.model": "Failed to switch: the model catalog is not ready, or the provider is not connected.",
  "brs.retry": "Retry",
  "brs.loading": "Syncing model catalog…",
  "brs.browser.back": "All providers",
  "brs.provider.select": "Select a provider",
  "brs.search.label": "Search models",
  "brs.search.placeholder": "Search models or providers…",
  "brs.models.count": "{{count}} models",
  "brs.levels.count": "{{count}} levels",
  "brs.noMatches": "No matching models.",
  "brs.noModels": "No models returned by the host. Connect a provider first.",
  "brs.footer": "Native model levels · affects future requests only",
}

export const zh: Record<string, string> = {
  "brs.pill.title": PILL_TITLE_ZH,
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
  "brs.level.variant": "档位标识：{{id}}",
  "brs.reset": "恢复默认 ↺",
  "brs.error.level": "切换失败：该档位已不可用，请刷新模型目录。",
  "brs.error.current": "当前模型不可用。",
  "brs.error.model": "切换失败：模型目录尚未就绪，或服务商未连接。",
  "brs.retry": "重试",
  "brs.loading": "正在同步模型目录…",
  "brs.browser.back": "返回服务商列表",
  "brs.provider.select": "选择服务商",
  "brs.search.label": "搜索模型",
  "brs.search.placeholder": "搜索模型或服务商…",
  "brs.models.count": "{{count}} 个模型",
  "brs.levels.count": "{{count}} 档",
  "brs.noMatches": "没有匹配的模型。",
  "brs.noModels": "宿主未返回可用模型，请先连接服务商。",
  "brs.footer": "原生模型档位 · 仅影响后续请求",
}

/** BCP 47 tags the host may report; extra tags make ctx.t robust to region subtags. */
export const catalog: Catalog = {
  en, "en-US": en, "en-GB": en,
  zh, "zh-CN": zh, "zh-TW": zh, "zh-Hans": zh, "zh-Hant": zh,
}

export type Params = Record<string, string | number | boolean>

/** Local copy, resolved from the host's interface language signal. */
export function translate(locale: string, key: string, params?: Params): string {
  const template = (isChineseLocale(locale) ? zh[key] : undefined) ?? en[key] ?? key
  return params ? template.replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(params[name] ?? "")) : template
}
