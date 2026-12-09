import { createRsiSystem, type CustomTheme } from "../theme"

// Chakra returns selectors before serialization, with & standing for the (empty) parent of top-level rules
const selectorsOf = (css: Record<string, unknown>) =>
  Object.keys(css).map((selector) => selector.replace(/&/g, "").trim())
const rule = (css: Record<string, unknown>, selector: string) =>
  Object.entries(css).find(([key]) => key.replace(/&/g, "").trim() === selector)?.[1]
// The branches of a selector list, split at commas outside parentheses and brackets
const branchesOf = (selector: string) => selector.split(/,(?![^()[\]]*[)\]])/).map((branch) => branch.trim())
// Every branch of every selector must stay under the instance's root, so a :root or .dark fallback fails, and must
// not step from the root to its siblings, as .rsi-root-a + .dark would
const expectAllBranchesScoped = (selectors: string[], root: string) => {
  const rootThenSibling = new RegExp(`${root.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^\\s>~+]*\\s*[~+]`)
  selectors.flatMap(branchesOf).forEach((branch) => {
    expect(branch).toContain(root)
    expect(branch).not.toMatch(rootThenSibling)
  })
}

describe("createRsiSystem", () => {
  test("Emits conditional token values only under the importer's root", () => {
    const system = createRsiSystem("rsi-root-a", {
      theme: { semanticTokens: { colors: { fg: { muted: { value: { base: "gray", _rtl: "magenta" } } } } } },
    })
    const selectors = selectorsOf(system.getTokenCss())
    expect(selectors.length).toBeGreaterThan(1)
    expectAllBranchesScoped(selectors, ".rsi-root-a")
    expect(rule(system.getTokenCss(), ".rsi-root-a[dir=rtl]")).toMatchObject({ "--chakra-colors-fg-muted": "magenta" })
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
    expectAllBranchesScoped(selectorsOf(system.getTokenCss()), ".rsi-root-a")
    const globalSelectors = [...selectorsOf(system.getGlobalCss()), ...selectorsOf(system.getPreflightCss())]
    expectAllBranchesScoped(
      globalSelectors.filter((selector) => !selector.startsWith("@keyframes")),
      ".rsi-root-a",
    )
    expect(rule(system.getGlobalCss(), ":where(.rsi-root-a)")).toMatchObject({ outline: "1px solid red" })
    expect(rule(system.getGlobalCss(), ":where(.rsi-root-a) .rdg")).toMatchObject({ fontStyle: "italic" })
    // The reset itself is still emitted, under the importer's root
    const preflight = Object.entries(system.getPreflightCss())
      .filter(([selector]) => selector.trim() === ":where(.rsi-root-a)")
      .map(([, styles]) => styles)
    expect(preflight).toContainEqual(
      expect.objectContaining({ "*, *::before, *::after, *::backdrop": expect.any(Object) }),
    )
  })

  test("Splits selector lists only at top-level commas", () => {
    const system = createRsiSystem("rsi-root-a", { globalCss: { ":is(.x, .y), .z": { fontStyle: "italic" } } })
    expect(rule(system.getGlobalCss(), ":where(.rsi-root-a) :is(.x, .y), :where(.rsi-root-a) .z")).toMatchObject({
      fontStyle: "italic",
    })
  })

  test("Keeps escaped commas and non-CSS whitespace in selectors", () => {
    const system = createRsiSystem("rsi-root-a", {
      globalCss: { ".amount\\,due": { fontStyle: "italic" }, "\u00a0.tag": { color: "red" } },
    })
    expect(rule(system.getGlobalCss(), ":where(.rsi-root-a) .amount\\,due")).toMatchObject({ fontStyle: "italic" })
    expect(rule(system.getGlobalCss(), ":where(.rsi-root-a) \u00a0.tag")).toMatchObject({ color: "red" })
  })

  test("Scopes the rules inside @scope blocks", () => {
    const system = createRsiSystem("rsi-root-a", {
      globalCss: { "@scope (.host)": { "& .target": { display: "none" } } },
    })
    const block = rule(system.getGlobalCss(), "@scope (.host)") as Record<string, unknown>
    expect(rule(block, ":where(.rsi-root-a) .target")).toMatchObject({ display: "none" })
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
          "&:hover + .host-banner": { display: "none" },
          _hover: { "& + .host-banner": { display: "none" }, "& .row + .row": { color: "teal" } },
          md: { "& ~ *": { display: "none" } },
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
    // Condition keys such as _hover and md select the root itself, so their nested rules are confined too
    expect(JSON.stringify(rule(css, ":where(.rsi-root-a)"))).toContain('"& .row + .row":{"color":"teal"}')
  })

  test("Keeps safe nested rules when filtering a selector list", () => {
    const system = createRsiSystem("rsi-root-a", {
      globalCss: {
        body: {
          "& ~ *, &:hover": { color: "red" },
          "&:hover": { outline: "1px solid red" },
          "&:focus-within, & .row": { "& + .row": { color: "green" } },
        },
      },
    })
    const root = rule(system.getGlobalCss(), ":where(.rsi-root-a)") as Record<string, Record<string, unknown>>
    expect(root["&:hover"]).toEqual({ color: "red", outline: "1px solid red" })
    expect(root["& .row"]).toEqual({ "& + .row": { color: "green" } })
    expect(root["&:focus-within"]?.["& + .row"]).toBeUndefined()
  })

  test("Emits a dark token value exactly under the importer's root", () => {
    const system = createRsiSystem("rsi-root-a", {
      theme: { semanticTokens: { colors: { fg: { muted: { value: { base: "gray", _dark: "silver" } } } } } },
    })
    expect(rule(system.getTokenCss(), ".dark .rsi-root-a")).toMatchObject({ "--chakra-colors-fg-muted": "silver" })
  })

  test("Drops sibling rules under selector keys that Chakra prefixes with &", () => {
    // Chakra's types reject bare pseudo-class and class keys, but it nests them as &:hover and &.open
    const system = createRsiSystem("rsi-root-a", {
      globalCss: {
        body: { ":hover": { "& + .banner": { display: "none" } }, ".open": { "& ~ .banner": { display: "none" } } },
      } as never,
    })
    expect(JSON.stringify(system.getGlobalCss())).not.toContain(".banner")
  })

  test("Keeps nested sibling rules for list branches inside the root", () => {
    const system = createRsiSystem("rsi-root-a", {
      globalCss: { "body, .rdg": { "& + .rdg": { marginTop: "1px" } } },
    })
    expect(rule(system.getGlobalCss(), ":where(.rsi-root-a) .rdg")).toMatchObject({ "& + .rdg": { marginTop: "1px" } })
    expect(JSON.stringify(rule(system.getGlobalCss(), ":where(.rsi-root-a)"))).not.toContain("+ .rdg")
  })

  test("Applies color-mode and direction conditions to the importer's root itself", () => {
    const system = createRsiSystem("rsi-root-a", {
      globalCss: {
        body: { _rtl: { textAlign: "right" }, _dark: { outline: "1px solid white" }, color: { _rtl: "red" } },
      },
    })
    const root = rule(system.getGlobalCss(), ":where(.rsi-root-a)") as Record<string, unknown>
    expect(root["&[dir=rtl]"]).toEqual({ textAlign: "right", color: "red" })
    expect(root[".dark &"]).toEqual({ outline: "1px solid white" })
  })

  test("Lets a later root rule win over an earlier one", () => {
    const system = createRsiSystem("rsi-root-a", {
      globalCss: { body: { color: "red" }, "*, .marker": { color: "blue" }, ":root": { color: "green" } },
    })
    // Equal specificity, so the last rule whose selector list includes the root wins
    const colors = Object.entries(system.getGlobalCss())
      .filter(([selector]) => branchesOf(selector.replace(/&/g, "")).includes(":where(.rsi-root-a)"))
      .map(([, styles]) => (styles as Record<string, unknown>).color)
      .filter(Boolean)
    expect(colors[colors.length - 1]).toBe("green")
  })

  test("Applies top-level breakpoint and color-mode conditions to the importer's root", () => {
    const system = createRsiSystem("rsi-root-a", {
      theme: { breakpoints: { tablet: "40em" } },
      globalCss: {
        md: { "& .rdg": { fontStyle: "italic" } },
        tabletDown: { fontSize: "14px", "& ~ *": { display: "none" } },
        _dark: { "& .rdg": { color: "white" } },
      },
    })
    const root = rule(system.getGlobalCss(), ":where(.rsi-root-a)") as Record<string, unknown>
    // Chakra resolves breakpoint keys to media queries, md at 48rem and tabletDown just below 40em
    expect(root).toMatchObject({
      "@media screen and (min-width: 48rem)": { "& .rdg": { fontStyle: "italic" } },
      "@media screen and (max-width: 39.9975rem)": { fontSize: "14px" },
      ".dark &": { "& .rdg": { color: "var(--chakra-colors-white)" } },
    })
    expect(JSON.stringify(root)).not.toContain("~")
  })

  test("Scopes selectors inside a top-level condition as top-level selectors", () => {
    const system = createRsiSystem("rsi-root-a", {
      theme: { breakpoints: { tablet: "40em" } },
      // Chakra's types want & in nested selectors, but it styles every .rdg here, as at the top level
      globalCss: {
        md: { ".rdg": { fontStyle: "italic" }, body: { fontSize: "14px" }, "* + .x": { color: "red" } },
        tabletDown: { ":hover": { color: "teal" }, "& ~ .x": { color: "red" } },
        _dark: { ".rdg": { color: "white" }, color: { _rtl: "black" } },
        // p is also Chakra's padding shorthand: holding a property it is a selector, holding conditions it is padding
        lg: { p: { fontStyle: "italic" }, m: { base: "1px", xl: "2px" } },
        // Under an explicit selector, :hover is the hovered grid itself, and a state condition attaches as written
        xl: { "& .grid": { ":hover": { outline: "1px solid red" } }, _hover: { color: "blue" } },
      } as never,
    })
    const root = rule(system.getGlobalCss(), ":where(.rsi-root-a)") as Record<string, unknown>
    expect(root).toMatchObject({
      "@media screen and (min-width: 48rem)": {
        "& .rdg": { fontStyle: "italic" },
        fontSize: "14px",
        "& * + .x": { color: "red" },
      },
      "@media screen and (max-width: 39.9975rem)": { "& :hover": { color: "teal" } },
      ".dark &": { "& .rdg": { color: "var(--chakra-colors-white)" } },
      "@media screen and (min-width: 64rem)": {
        "& p": { fontStyle: "italic" },
        margin: "1px",
        "@media screen and (min-width: 80rem)": { margin: "2px" },
      },
      "@media screen and (min-width: 80rem)": {
        "& .grid": { "&:hover": { outline: "1px solid red" } },
      },
    })
    // The bare selectors are not attached to the root, as &.rdg or &:hover would be
    const tablet = root["@media screen and (max-width: 39.9975rem)"] as Record<string, unknown>
    expect(Object.keys(tablet)).not.toContain("&:hover")
    expect(JSON.stringify(root)).not.toMatch(/"&(\.rdg|body|p)"/)
    expect(JSON.stringify(root)).not.toContain("~")
  })

  test("Scopes the selectors inside conditions that are at-rules", () => {
    const system = createRsiSystem("rsi-root-a", {
      globalCss: {
        _motionReduce: { "& .rdg": { animation: "none" } },
        md: { _print: { ".grid": { display: "none" } } },
      } as never,
    })
    const root = rule(system.getGlobalCss(), ":where(.rsi-root-a)") as Record<string, unknown>
    expect(root).toMatchObject({
      "@media (prefers-reduced-motion: reduce)": { "& .rdg": { animation: "none" } },
      "@media screen and (min-width: 48rem)": { "@media print": { "& .grid": { display: "none" } } },
    })
    // Not a selector, as :where(.rsi-root-a) _motionReduce would be, nor attached to the root, as &.grid would be
    expect(JSON.stringify(system.getGlobalCss())).not.toMatch(/_motionReduce|_print|"&?\.(rdg|grid)"/)
  })

  test("Checks nested selectors under a root selector with nested functional groups", () => {
    const system = createRsiSystem("rsi-root-a", {
      globalCss: {
        body: {
          "&:is(.open, :not(.inactive))": { "& + .banner": { display: "none" }, "& .row + .row": { color: "red" } },
        },
      },
    })
    const root = rule(system.getGlobalCss(), ":where(.rsi-root-a)") as Record<string, unknown>
    expect(root["&:is(.open, :not(.inactive))"]).toEqual({ "& .row + .row": { color: "red" } })
  })

  test("Keeps an earlier value when a later rule for the root sets the property to undefined", () => {
    const system = createRsiSystem("rsi-root-a", {
      globalCss: { body: { outline: "1px solid red" }, ":root": { outline: undefined, color: "blue" } },
    })
    expect(rule(system.getGlobalCss(), ":where(.rsi-root-a)")).toMatchObject({
      outline: "1px solid red",
      color: "blue",
    })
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
