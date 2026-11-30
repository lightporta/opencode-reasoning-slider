/**
 * The pill's accessible name, one per supported interface language. panel.css and
 * dock.ts scope the native-model-button takeover to docks containing a pill with
 * either name; change all three together (test/core.test.ts guards the pair).
 */
export const PILL_TITLE = "Model & Reasoning Level"
export const PILL_TITLE_ZH = "模型与推理等级"
export const PILL_TITLES = [PILL_TITLE, PILL_TITLE_ZH] as const

export const isChineseLocale = (locale: string) => /^zh\b/i.test(locale)
export const pillTitle = (locale: string) => isChineseLocale(locale) ? PILL_TITLE_ZH : PILL_TITLE

export interface CatalogModel {
  providerID: string
  modelID: string
  name?: string
  enabled?: boolean
  type?: string
  variants?: readonly (string | { id: string; disabled?: boolean })[]
}

export interface Selection {
  providerID: string
  modelID: string
  variant?: string
}

const enLabels: Record<string, string> = {
  none: "Off", off: "Off", minimal: "Minimal", low: "Low", medium: "Medium",
  high: "High", xhigh: "Extra High", max: "Max", auto: "Auto",
}
const zhLabels: Record<string, string> = {
  none: "关闭", off: "关闭", minimal: "极低", low: "低", medium: "中",
  high: "高", xhigh: "超高", max: "最高", auto: "自动",
}

export const levelLabel = (id?: string, locale = "en") => {
  if (id === undefined) return isChineseLocale(locale) ? "默认" : "Default"
  const key = id.toLowerCase()
  return (isChineseLocale(locale) ? zhLabels[key] : enLabels[key]) ?? id
}

// Preserve the host's order: provider-defined variants are not always reasoning budgets.
export function variantIDs(model?: CatalogModel): string[] {
  return [...new Set((model?.variants ?? []).flatMap((v) =>
    typeof v === "string" ? [v] : v.disabled ? [] : [v.id],
  ).filter(Boolean))]
}

export function modelKey(model?: Selection): string {
  return model ? JSON.stringify([model.providerID, model.modelID]) : ""
}

export function sameModel(a?: Selection, b?: Selection): boolean {
  return !!a && !!b && a.providerID === b.providerID && a.modelID === b.modelID
}

export function sameStrings(a: readonly string[], b: readonly string[]): boolean {
  return a === b || (a.length === b.length && a.every((item, index) => item === b[index]))
}

const isChatModel = (model: CatalogModel): boolean =>
  model.enabled !== false && (!model.type || model.type === "chat")

export function providerCounts(models: readonly CatalogModel[]): { id: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const model of models) {
    if (!isChatModel(model)) continue
    counts.set(model.providerID, (counts.get(model.providerID) ?? 0) + 1)
  }
  return [...counts].map(([id, count]) => ({ id, count }))
}

export function filterModels(models: readonly CatalogModel[], query: string, provider?: string) {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  return models.filter((model) => {
    if (!isChatModel(model) || (provider && model.providerID !== provider)) return false
    if (words.length === 0) return true
    const haystack = `${model.providerID} ${model.modelID} ${model.name ?? ""}`.toLowerCase()
    return words.every((word) => haystack.includes(word))
  })
}

export function middleVariant(model: CatalogModel): string | undefined {
  const variants = variantIDs(model)
  return variants[Math.floor(variants.length / 2)]
}

export function indexAt(position: number, count: number): number {
  if (count <= 1 || !Number.isFinite(position)) return 0
  return Math.round(Math.max(0, Math.min(1, position)) * (count - 1))
}

export function levelColor(position: number): string {
  const t = Math.max(0, Math.min(1, Number.isFinite(position) ? position : 0))
  const r = Math.round(77 + t * 87)
  const g = Math.round(147 - t * 59)
  const b = Math.round(248 - t * 10)
  // Hex works in both browser CSS and OpenTUI (which does not accept CSS hsl()).
  return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)
}

/** Debounce writes, and never write a stale drag into another session/model/variant. */
export function deferredVariant(options: {
  key(): string
  current(): string | undefined
  apply(variant: string): boolean
  settled?(): void
  delay?: number
  timer?: { set(callback: () => void, delay: number): unknown; clear(handle: unknown): void }
}) {
  const clock = options.timer ?? {
    set: (callback: () => void, delay: number) => setTimeout(callback, delay),
    clear: (handle: unknown) => clearTimeout(handle as ReturnType<typeof setTimeout>),
  }
  let timer: unknown
  let pending: { key: string; original: string | undefined; variant: string } | undefined
  const cancel = () => {
    if (timer !== undefined) clock.clear(timer)
    timer = undefined
    pending = undefined
  }
  const flush = () => {
    const next = pending
    cancel()
    if (!next) return false
    try {
      if (next.key !== options.key() || next.original !== options.current()) return false
      return next.variant === options.current() || options.apply(next.variant)
    } finally { options.settled?.() }
  }
  return {
    cancel, flush,
    queue(variant: string) {
      cancel()
      pending = { key: options.key(), original: options.current(), variant }
      timer = clock.set(flush, options.delay ?? 260)
    },
  }
}
