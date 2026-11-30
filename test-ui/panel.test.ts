import { test } from "node:test"
import assert from "node:assert/strict"
import { chromium } from "playwright-core"

test("production panel: drag, keyboard, model search, defaults, stale writes, errors and themes", async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true })
  const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, reducedMotion: "reduce" })
  const errors: string[] = []
  page.on("pageerror", (cause) => errors.push(cause.message))
  const state = async () => JSON.parse(await page.locator("#host-state").innerText())
  const slider = page.getByRole("slider", { name: "Reasoning level" })
  const input = async (position: number) => slider.evaluate((element, value) => {
    const input = element as HTMLInputElement
    input.value = String(value)
    input.dispatchEvent(new Event("input", { bubbles: true }))
  }, position)
  const release = () => slider.dispatchEvent("pointerup")
  const searchModel = async (name: string) => {
    await page.getByRole("searchbox", { name: "Search models" }).fill(name)
    await page.locator(".brs-option").click()
  }
  try {
    await page.goto("http://127.0.0.1:4173/preview/")
    await slider.waitFor()
    await slider.press("End")
    assert.equal((await state()).variant, "xhigh")
    await slider.press("Home")
    assert.equal((await state()).variant, "low")
    const before = (await state()).writes
    // One browser task: no timing-sensitive window between input and release.
    await slider.evaluate((element) => {
      const input = element as HTMLInputElement
      for (const value of [.2, .5, 1]) { input.value = String(value); input.dispatchEvent(new Event("input", { bubbles: true })) }
      const before = JSON.parse(document.querySelector("#host-state")!.textContent!).writes
      input.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }))
      const after = JSON.parse(document.querySelector("#host-state")!.textContent!).writes
      if (after !== before + 1) throw new Error("release must write final variant once")
    })
    assert.equal((await state()).writes, before + 1)
    assert.equal((await state()).variant, "xhigh")
    await page.getByRole("button", { name: "Reset to default ↺" }).click()
    assert.equal((await state()).variant, undefined)
    assert.equal(await slider.getAttribute("aria-valuetext"), "Default")
    await slider.press("ArrowRight")
    assert.equal((await state()).variant, "medium")
    await input(1)
    await page.waitForFunction(() => JSON.parse(document.querySelector("#host-state")!.textContent!).variant === "xhigh")
    assert.equal(await slider.inputValue(), "1")

    await page.locator(".brs-model").click()
    await searchModel("eight")
    assert.equal((await state()).modelID, "eight")
    assert.equal((await state()).variant, "high")
    assert.equal(await page.getByRole("searchbox").count(), 1)
    await slider.evaluate((element) => {
      const input = element as HTMLInputElement
      input.value = "1"; input.dispatchEvent(new Event("input", { bubbles: true }))
      ;([...document.querySelectorAll("button")].find((b) => b.textContent === "Simulate native level change")!).click()
      input.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }))
    })
    assert.equal((await state()).variant, "low")
    await slider.evaluate((element) => {
      const input = element as HTMLInputElement
      input.value = "1"; input.dispatchEvent(new Event("input", { bubbles: true }))
      ;([...document.querySelectorAll("button")].find((b) => b.textContent === "Simulate session switch")!).click()
      input.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }))
    })
    assert.equal((await state()).session, "preview-b")
    assert.equal((await state()).variant, "low")

    await searchModel("plain")
    assert.equal((await state()).modelID, "plain")
    assert.equal(await slider.count(), 0)
    await searchModel("Single")
    assert.equal(await slider.isDisabled(), true)
    assert.equal((await state()).variant, "high")
    await page.getByRole("searchbox").fill("does not exist")
    assert.equal(await page.getByText("No matching models.").count(), 1)
    await page.getByRole("button", { name: "Simulate catalog error" }).click()
    assert.match(await page.getByRole("alert").innerText(), /test error/)
    await page.getByRole("button", { name: "Retry", exact: true }).click()
    assert.equal(await page.getByRole("alert").count(), 0)

    await searchModel("reasoner")
    await page.getByRole("button", { name: "Reject writes: Off" }).click()
    await slider.press("Home")
    assert.match(await page.getByRole("alert").innerText(), /Failed to switch/)
    assert.equal((await state()).variant, "high")
    await page.getByRole("button", { name: "Reject writes: On" }).click()
    await page.getByRole("button", { name: "Retry", exact: true }).click()
    assert.equal(await page.getByRole("alert").count(), 0)
    await slider.press("End")
    assert.equal(await page.getByRole("alert").count(), 0)

    await page.screenshot({ path: "test-ui/dark.png", fullPage: true })
    await page.getByRole("button", { name: "Toggle theme" }).click()
    assert.equal(await page.locator(".preview.light").count(), 1)
    await page.screenshot({ path: "test-ui/light.png", fullPage: true })
    await page.setViewportSize({ width: 360, height: 800 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    assert.equal(await page.locator(".brs-stars i").first().evaluate((element) => getComputedStyle(element).animationName), "none")

    // Language follows the host interface locale: the preview exposes the same signal.
    await page.locator(".preview-top-actions button").first().click()
    assert.equal(await page.getByText("推理控制").count(), 1)
    assert.equal(await page.getByRole("slider", { name: "推理等级" }).getAttribute("aria-valuetext"), "超高")
    assert.equal(await page.getByRole("button", { name: "恢复默认 ↺" }).count(), 1)
    assert.equal(await page.getByText("原生模型档位 · 仅影响后续请求").count(), 1)
    if (await page.locator(".brs-search").count() === 0) await page.locator(".brs-model").click()
    assert.equal(await page.getByRole("searchbox", { name: "搜索模型" }).getAttribute("placeholder"), "搜索模型或服务商…")
    await page.getByRole("button", { name: "模拟目录错误" }).click()
    assert.match(await page.getByRole("alert").innerText(), /测试错误/)
    await page.getByRole("button", { name: "重试", exact: true }).click()
    await page.screenshot({ path: "test-ui/zh.png", fullPage: true })
    await page.locator(".brs-model").click()
    await page.locator(".preview-top-actions button").first().click()
    assert.equal(await page.getByText("Reasoning Control").count(), 1)
    assert.equal(await page.getByRole("slider", { name: "Reasoning level" }).getAttribute("aria-valuetext"), "Extra High")
    assert.deepEqual(errors, [])
  } finally { await browser.close() }
})
