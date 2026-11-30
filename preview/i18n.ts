import { isChineseLocale } from "../src/core.ts"
import { translate as translateBase } from "../src/i18n.ts"
import type { Params } from "../src/i18n.ts"

/** Preview-only harness copy, kept out of src/ so production builds never ship it. */
export const previewEn: Record<string, string> = {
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

export const previewZh: Record<string, string> = {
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

export function translatePreview(locale: string, key: string, params?: Params): string {
  const template = (isChineseLocale(locale) ? previewZh[key] : undefined) ?? previewEn[key]
  if (!template) return translateBase(locale, key, params)
  return params ? template.replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(params[name] ?? "")) : template
}
