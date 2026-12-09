import { expect, test } from "@playwright/test"

const story = "/iframe.html?id=validation-step--basic&viewMode=story"

test("columns fill the width of the validation table", async ({ page }) => {
  await page.goto(story)

  const grid = page.getByRole("grid")
  const lastHeaderCell = page.getByRole("columnheader", { name: "Is manager" })
  await expect(lastHeaderCell).toBeVisible()
  // let the modal finish its scale-in animation before measuring
  await expect
    .poll(async () => {
      const gridBox = await grid.boundingBox()
      const cellBox = await lastHeaderCell.boundingBox()
      return gridBox && cellBox ? Math.abs(gridBox.x + gridBox.width - (cellBox.x + cellBox.width)) : Infinity
    })
    .toBeLessThan(2)
})

test("edits a cell with a single click", async ({ page }) => {
  await page.goto(story)

  await page.getByRole("gridcell", { name: "Goodbye" }).first().click()
  const input = page.getByRole("gridcell").getByRole("textbox")
  await expect(input).toBeFocused()
  await page.keyboard.type("Farewell")
  await page.keyboard.press("Enter")

  await expect(input).toHaveCount(0)
  await expect(page.getByRole("gridcell", { name: "Farewell" })).toBeVisible()
})

test("chooses a select option with the mouse", async ({ page }) => {
  await page.goto(story)

  const teamCell = page.getByRole("gridcell", { name: "Team One" }).first()
  await teamCell.click()
  // The menu renders outside the cell, so the click on the option must still reach the editor
  await page.getByRole("option", { name: "Team Two" }).click()
  await expect(page.getByRole("option")).toHaveCount(0)

  // Leave the cell and check the value stayed
  await page.getByRole("gridcell", { name: "Goodbye" }).first().click()
  await page.keyboard.press("Escape")
  const firstRow = page
    .getByRole("row")
    .filter({ has: page.getByRole("gridcell") })
    .first()
  await expect(firstRow.getByRole("gridcell", { name: "Team Two" })).toBeVisible()
  await expect(firstRow.getByRole("gridcell", { name: "Team One" })).toHaveCount(0)
})

test("discards selected rows and filters rows with errors", async ({ page }) => {
  await page.goto(story)

  const dataRows = page.getByRole("row").filter({ has: page.getByRole("gridcell") })
  await expect(dataRows).toHaveCount(4)

  const firstRow = dataRows.first()
  // Chakra hides the <input> itself, and a forced click on it can land on the cell beneath in Firefox and WebKit,
  // so click the visible box as a user would
  await firstRow.locator(".chakra-checkbox__control").click()
  await expect(firstRow.getByRole("checkbox", { name: "Select" })).toBeChecked()
  await expect(firstRow).toHaveAttribute("aria-selected", "true")
  await page.getByRole("button", { name: "Discard selected rows" }).click()
  await expect(dataRows).toHaveCount(3)

  await page.locator(".chakra-switch__root", { hasText: "Show only rows with errors" }).click()
  await expect(dataRows).toHaveCount(1)
})
