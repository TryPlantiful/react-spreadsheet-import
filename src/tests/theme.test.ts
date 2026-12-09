import { createRsiSystem, type CustomTheme } from "../theme"

// Chakra returns selectors before serialization, with & standing for the (empty) parent of top-level rules
const selectorsOf = (css: Record<string, unknown>) =>
  Object.keys(css).map((selector) => selector.replace(/&/g, "").trim())
const rule = (css: Record<string, unknown>, selector: string) =>
  Object.entries(css).find(([key]) => key.replace(/&/g, "").trim() === selector)?.[1]

describe("createRsiSystem", () => {
  test("Emits light and dark token values only under the importer's root", () => {
    const system = createRsiSystem("rsi-root-a")
    const selectors = selectorsOf(system.getTokenCss())
    expect(selectors.length).toBeGreaterThan(1)
    selectors.forEach((selector) => expect(selector).toContain(".rsi-root-a"))
  })

  test("Gives each importer instance its own token scope", () => {
    const teal = createRsiSystem("rsi-root-a", { theme: { tokens: { colors: { rsi: { 500: { value: "teal" } } } } } })
    const crimson = createRsiSystem("rsi-root-b", {
      theme: { tokens: { colors: { rsi: { 500: { value: "crimson" } } } } },
    })
    expect(rule(teal.getTokenCss(), ".rsi-root-a")).toMatchObject({ "--chakra-colors-rsi-500": "teal" })
    expect(rule(crimson.getTokenCss(), ".rsi-root-b")).toMatchObject({ "--chakra-colors-rsi-500": "crimson" })
  })

  test("Keeps scoping settings and scopes global styles from customTheme", () => {
    const customTheme = {
      preflight: true,
      cssVarsRoot: ":root",
      globalCss: { body: { outline: "1px solid red" }, ".rdg": { fontStyle: "italic" } },
    } as CustomTheme
    const system = createRsiSystem("rsi-root-a", customTheme)
    selectorsOf(system.getTokenCss()).forEach((selector) => expect(selector).toContain(".rsi-root-a"))
    const globalSelectors = [...selectorsOf(system.getGlobalCss()), ...selectorsOf(system.getPreflightCss())]
    globalSelectors
      .filter((selector) => !selector.startsWith("@keyframes"))
      .forEach((selector) => expect(selector).toContain(".rsi-root-a"))
    expect(rule(system.getGlobalCss(), ":where(.rsi-root-a)")).toMatchObject({ outline: "1px solid red" })
    expect(rule(system.getGlobalCss(), ":where(.rsi-root-a) .rdg")).toMatchObject({ fontStyle: "italic" })
  })

  test("Splits selector lists only at top-level commas", () => {
    const system = createRsiSystem("rsi-root-a", { globalCss: { ":is(.x, .y), .z": { fontStyle: "italic" } } })
    expect(rule(system.getGlobalCss(), ":where(.rsi-root-a) :is(.x, .y), :where(.rsi-root-a) .z")).toMatchObject({
      fontStyle: "italic",
    })
  })

  test("Keeps at-rules and scopes the selectors inside them", () => {
    const system = createRsiSystem("rsi-root-a", {
      globalCss: { "@media (min-width: 600px)": { "& .rdg": { fontStyle: "italic" } } },
    })
    const media = rule(system.getGlobalCss(), "@media (min-width: 600px)") as Record<string, unknown>
    expect(rule(media, ":where(.rsi-root-a) .rdg")).toMatchObject({ fontStyle: "italic" })
  })

  test("Merges global styles whose selectors both mean the importer's root", () => {
    const system = createRsiSystem("rsi-root-a", { globalCss: { body: { outline: "1px solid red" } } })
    const root = rule(system.getGlobalCss(), ":where(.rsi-root-a)") as Record<string, unknown>
    expect(root).toMatchObject({ outline: "1px solid red" })
    expect(Object.keys(root).length).toBeGreaterThan(1)
  })

  test("Drops selectors that would reach the importer root's siblings", () => {
    const system = createRsiSystem("rsi-root-a", {
      globalCss: {
        "& ~ *, .kept": { display: "none" },
        "+ div": { display: "none" },
        body: {
          "& ~ *": { display: "none" },
          "&:hover": { "& + *": { display: "none" } },
          "& .inside ~ .sibling": { color: "blue" },
        },
      },
    })
    const css = system.getGlobalCss()
    const nestedSelectors = (styles: Record<string, unknown>): string[] =>
      Object.entries(styles).flatMap(([key, value]) =>
        typeof value === "object" && value !== null ? [key, ...nestedSelectors(value as Record<string, unknown>)] : [],
      )
    nestedSelectors(css).forEach((selector) => expect(selector).not.toMatch(/(^|&|\))\s*[~+]/))
    expect(rule(css, ":where(.rsi-root-a) .kept")).toMatchObject({ display: "none" })
    expect(rule(css, ":where(.rsi-root-a)")).toMatchObject({ "& .inside ~ .sibling": { color: "blue" } })
  })

  test("Ignores slots in overrides of existing slot recipes", () => {
    const system = createRsiSystem("rsi-root-a", {
      theme: { slotRecipes: { rsiModal: { slots: ["header"], base: { header: { bg: "yellow" } } } } },
    })
    const rsiModal = system.getSlotRecipe("rsiModal")
    expect(rsiModal.slots).toContain("content")
    expect(rsiModal.base?.header).toMatchObject({ bg: "yellow" })
  })
})
