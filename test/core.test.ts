import { test } from "node:test"
import assert from "node:assert/strict"
import { deferredVariant, filterModels, indexAt, levelColor, levelLabel, middleVariant, modelKey, variantIDs } from "../src/core.ts"

test("uses real variants, preserves provider order and removes disabled/duplicates", () => {
  assert.deepEqual(variantIDs({ providerID: "a", modelID: "b", variants: ["high", { id: "low" }, "high", { id: "max", disabled: true }, ""] }), ["high", "low"])
  assert.deepEqual(variantIDs(), [])
})
for (const count of [0, 1, 2, 4, 6, 8, 15]) {
  test(`middle selection and all stops work with ${count} variants`, () => {
    const ids = Array.from({ length: count }, (_, n) => `v${n}`)
    const model = { providerID: "p", modelID: "m", variants: ids }
    assert.equal(middleVariant(model), ids[Math.floor(count / 2)])
    ids.forEach((_, i) => assert.equal(indexAt(count <= 1 ? 0 : i / (count - 1), count), i))
    assert.equal(indexAt(-10, count), 0)
    assert.equal(indexAt(10, count), Math.max(count - 1, 0))
    assert.equal(indexAt(NaN, count), 0)
  })
}
test("default is distinct from off and unfamiliar IDs survive", () => {
  assert.equal(levelLabel(), "默认")
  assert.equal(levelLabel("none"), "关闭")
  assert.equal(levelLabel("custom-budget"), "custom-budget")
  assert.notEqual(levelColor(0), levelColor(1))
  assert.equal(levelColor(-1), levelColor(0))
})
test("model identity cannot collide on separators", () => {
  assert.notEqual(modelKey({ providerID: "a/b", modelID: "c" }), modelKey({ providerID: "a", modelID: "b/c" }))
})
test("search filters disabled/non-chat models and matches provider, ID and name", () => {
  const models = [
    { providerID: "openai", modelID: "gpt", name: "GPT Reasoner" },
    { providerID: "other", modelID: "gpt", enabled: false },
    { providerID: "openai", modelID: "embedding", type: "embedding" },
    { providerID: "custom", modelID: "special" },
  ]
  assert.deepEqual(filterModels(models, "OPENAI reason"), [models[0]])
  assert.deepEqual(filterModels(models, "", "custom"), [models[3]])
  assert.deepEqual(filterModels(models, "not found"), [])
})

function harness() {
  let key = "session-a/model-a"
  let variant: string | undefined = "low"
  let ok = true
  const calls: string[] = []
  const timers = new Map<number, () => void>()
  let id = 0
  let settled = 0
  const writer = deferredVariant({ key: () => key, current: () => variant,
    apply: (value) => { calls.push(value); if (ok) variant = value; return ok },
    settled: () => { settled++ },
    timer: { set(callback) { timers.set(++id, callback); return id }, clear(handle) { timers.delete(handle as number) } },
  })
  return { writer, calls, timers, key: (value: string) => { key = value }, variant: (value?: string) => { variant = value }, fail: () => { ok = false }, settled: () => settled,
    tick: () => { [...timers.values()].forEach((fn) => fn()) } }
}
test("continuous drag debounces and release writes the final level only once", () => {
  const h = harness()
  for (const v of ["medium", "high", "max"]) h.writer.queue(v)
  assert.equal(h.timers.size, 1)
  assert.deepEqual(h.calls, [])
  assert.equal(h.writer.flush(), true)
  h.tick()
  assert.deepEqual(h.calls, ["max"])
  assert.equal(h.timers.size, 0)
})
test("pause commits, same variant does not write and still settles", () => {
  const h = harness()
  h.writer.queue("low"); h.tick()
  assert.deepEqual(h.calls, [])
  assert.equal(h.settled(), 1)
  h.writer.queue("max"); h.tick()
  assert.deepEqual(h.calls, ["max"])
})
test("session/model switch cannot receive a stale drag", () => {
  const h = harness()
  h.writer.queue("max"); h.key("session-b/model-a"); h.tick()
  assert.deepEqual(h.calls, [])
})
test("external/native variant changes win over pending writes", () => {
  const h = harness()
  h.writer.queue("max"); h.variant("medium"); h.tick()
  assert.deepEqual(h.calls, [])
})
test("cancel/unmount cancels every pending timer", () => {
  const h = harness()
  h.writer.queue("high"); h.writer.cancel(); h.tick()
  assert.deepEqual(h.calls, [])
  assert.equal(h.timers.size, 0)
})
test("rejected host writes return false without retry loops", () => {
  const h = harness()
  h.fail(); h.writer.queue("max")
  assert.equal(h.writer.flush(), false)
  assert.deepEqual(h.calls, ["max"])
  assert.equal(h.timers.size, 0)
})
test("takeover stylesheet matches the pill's accessible name", async () => {
  const { readFile } = await import("node:fs/promises")
  const css = await readFile(new URL("../src/panel.css", import.meta.url), "utf8")
  const { PILL_TITLE } = await import("../src/core.ts")
  // The hide rule must stay scoped to docks where our own pill is present,
  // and must keep targeting the host's stable data-action hook.
  assert.ok(css.includes(`[data-composer-pill][aria-label="${PILL_TITLE}"]`))
  assert.ok(css.includes(`[data-action="composer-model"]`))
  assert.ok(css.includes(`[data-component="session-composer-dock"]:has(`))
})
test("dock math replaces the native chip's seat and centres the pill there", async () => {
  const { seatBox } = await import("../src/dock.ts")
  // The seat keeps the chip's own box: no layout jump when it is swapped in place.
  assert.deepEqual(seatBox({ left: 100, top: 200, width: 80, height: 28 }, 28), { left: 100, top: 200 })
  assert.deepEqual(seatBox({ left: 100, top: 200, width: 80, height: 44 }, 28), { left: 100, top: 208 })
})
