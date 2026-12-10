import { expect, test } from "@playwright/test"

test("scrolls through more options than the menu can show", async ({ page }) => {
  await page.goto("/iframe.html?id=match-columns-steps--many-fields&viewMode=story")

  await page.getByLabel("first_name").click()
  const options = page.getByRole("option")
  await expect(options).toHaveCount(30)
  // Options keep their height rather than shrinking to fit the menu, which hid their text
  const box = await options.first().boundingBox()
  expect(box?.height).toBeGreaterThan(30)

  await page.getByRole("option", { name: "Field 30" }).scrollIntoViewIfNeeded()
  await page.getByRole("option", { name: "Field 30" }).click()
  await expect(page.getByText("Field 30", { exact: true })).toBeVisible()
})

test("opens the menu of a select that is partly scrolled out of view", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 560 })
  await page.goto("/iframe.html?id=match-columns-steps--basic&viewMode=story")

  const body = page.locator(".chakra-dialog__body")
  const control = page.getByLabel("id")
  await expect(control).toBeVisible()
  // Leave only the top of the select showing above the bottom of the dialog body
  const bodyBox = await body.boundingBox()
  const controlBox = await control.boundingBox()
  await body.evaluate(
    (element, delta) => (element.scrollTop += delta),
    controlBox!.y - (bodyBox!.y + bodyBox!.height) + 4,
  )
  await expect.poll(async () => (await control.boundingBox())!.y).toBeGreaterThan(bodyBox!.y + bodyBox!.height - 20)

  // Click where the select shows, without Playwright scrolling it into view first; focusing it scrolls it into view
  const visibleBottom = bodyBox!.y + bodyBox!.height
  await page.mouse.click((await control.boundingBox())!.x + 20, visibleBottom - 3)
  await expect(page.getByRole("option")).toHaveCount(5)
})
