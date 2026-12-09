import {
  createSystem,
  defaultConfig,
  defineConfig,
  defineRecipe,
  defineSlotRecipe,
  mergeConfigs,
  type SlotRecipeConfig,
  type SystemConfig,
} from "@chakra-ui/react"
import { getDropZoneBorder } from "./steps/UploadStep/utils/getDropZoneBorder"

// Every element the importer renders, including portalled dialogs, menus, tooltips and toasts, sits inside an
// element with this class, plus a class of its own per importer instance (see createRsiSystem).
export const rsiRootClassName = "rsi-root"

// CSS whitespace: space, tab, line feed, form feed and carriage return only (not U+00A0, which can be part of a name)
const ws = "[ \\t\\n\\f\\r]"
const trimCss = (text: string) => text.replace(new RegExp(`^${ws}+|${ws}+$`, "g"), "")

// Splits a selector list at its top-level commas, leaving escaped commas and those inside quotes, brackets and
// parentheses
const splitSelectorList = (selector: string) => {
  const parts: string[] = []
  let depth = 0
  let quote = ""
  let start = 0
  for (let index = 0; index < selector.length; index++) {
    const char = selector[index]
    if (char === "\\") index++
    else if (quote) {
      if (char === quote) quote = ""
    } else if (char === '"' || char === "'") quote = char
    else if (char === "(" || char === "[") depth++
    else if (char === ")" || char === "]") depth--
    else if (char === "," && depth === 0) {
      parts.push(selector.slice(start, index))
      start = index + 1
    }
  }
  parts.push(selector.slice(start))
  return parts.map(trimCss).filter(Boolean)
}

// Selector text outside parentheses and brackets, so combinator checks ignore :not(…), [attr~=…] and the like.
// Groups are removed innermost first until none are left, so :is(.a, :not(.b)) goes as a whole.
const outsideGroups = (part: string) => {
  let text = part.replace(/\\./g, "")
  for (let previous = ""; previous !== text;) {
    previous = text
    text = text.replace(/\[[^\]]*\]|\([^()]*\)/g, "")
  }
  return text
}
// A sibling combinator after the compound selector holding & (as in & ~ *, &:hover + .x) or leading the selector
// reaches the parent's siblings. One after a descendant, as in & .row + .row, stays inside the parent.
const siblingOfParent = new RegExp(`(^|&[^ \\t\\n\\f\\r>~+&]*)${ws}*[~+]`)
const reachesSiblings = (part: string) => siblingOfParent.test(outsideGroups(part))
// & with nothing but simple selectors after it, as in &:hover or .dark &, still selects the parent itself
const parentCompound = new RegExp(`&[^ \\t\\n\\f\\r>~+&]*$`)
const selectsParent = (part: string) => parentCompound.test(outsideGroups(part))

type StyleObject = Record<string, unknown>
const isStyleObject = (value: unknown): value is StyleObject =>
  typeof value === "object" && value !== null && !Array.isArray(value)

const mergeStyles = (target: StyleObject, source: StyleObject): StyleObject => {
  const merged = { ...target }
  for (const [key, value] of Object.entries(source)) {
    // An undefined value leaves the property unset, as it would be in Chakra, so it keeps an earlier rule's value
    if (value === undefined) continue
    const existing = merged[key]
    merged[key] = isStyleObject(existing) && isStyleObject(value) ? mergeStyles(existing, value) : value
  }
  return merged
}

// Adds a rule, merging its declarations into an earlier rule with the same selector rather than replacing it
const addRule = (rules: StyleObject, selector: string, value: unknown) => {
  const existing = rules[selector]
  if (value === undefined && existing !== undefined) return
  rules[selector] = isStyleObject(existing) && isStyleObject(value) ? mergeStyles(existing, value) : value
}

// At-rules whose blocks hold style rules; their selectors are scoped and the at-rule itself is kept
const groupingAtRule = /^@(media|supports|container|layer|scope|starting-style|document)\b/

// How Chakra and Stylis read a nested selector: Chakra keeps a key that holds & as written, and Stylis makes each
// part without & a descendant (".x, &:hover" is "& .x, &:hover"). Chakra attaches any other key to the parent
// element itself, so ":hover", ".open" and condition keys such as _hover or md become "&:hover", "&.open", "&_hover".
const resolveNesting = (selector: string, parts: string[]) =>
  selector.includes("&")
    ? parts.map((part) => (part.includes("&") ? part : `& ${part}`))
    : parts.map((part) => `&${part}`)

// createRsiSystem anchors these conditions to the importer's root (see its conditions), so on the root itself they
// would need a second root around it. Under a rule for the root they become selectors on the root instead.
const rootConditions: Record<string, string> = {
  _light: "&",
  _dark: ".dark &",
  _rtl: "&[dir=rtl]",
  _ltr: "&[dir=ltr]",
}

// Moves conditional values such as color: { _rtl: "red" } in a rule for the root into rules from rootConditions
const splitRootConditionValues = (property: string, values: StyleObject, confined: StyleObject) => {
  const rest: StyleObject = {}
  for (const [condition, value] of Object.entries(values)) {
    if (condition in rootConditions && !isStyleObject(value))
      addRule(confined, rootConditions[condition], { [property]: value })
    else rest[condition] = value
  }
  if (Object.keys(rest).length > 0) addRule(confined, property, rest)
}

// Drops nested selectors that would reach the siblings of an element that is the importer's root, at any depth
const confineToRoot = (styles: StyleObject): StyleObject => {
  const confined: StyleObject = {}
  for (const [selector, value] of Object.entries(styles)) {
    if (!isStyleObject(value)) addRule(confined, selector, value)
    else if (selector in rootConditions) addRule(confined, rootConditions[selector], confineToRoot(value))
    else if (groupingAtRule.test(selector)) addRule(confined, selector, confineToRoot(value))
    else if (selector.startsWith("@")) addRule(confined, selector, value)
    else if (
      Object.values(value).every((inner) => !isStyleObject(inner)) &&
      Object.keys(value).some((key) => key in rootConditions)
    )
      splitRootConditionValues(selector, value, confined)
    else {
      const parts = splitSelectorList(selector)
      const resolved = resolveNesting(selector, parts)
      const kept = resolved.filter((part) => !reachesSiblings(part))
      // Branches that still select the root are checked again inside; the others select elements within it
      const rootParts = kept.filter(selectsParent)
      const innerParts = kept.filter((part) => !selectsParent(part))
      if (innerParts.length === 0 && rootParts.length === parts.length) {
        // Nothing to split or drop: keep the key as written, which a condition key such as _hover or md needs
        addRule(confined, selector, confineToRoot(value))
        continue
      }
      if (rootParts.length > 0) addRule(confined, rootParts.join(", "), confineToRoot(value))
      if (innerParts.length > 0) addRule(confined, innerParts.join(", "), value)
    }
  }
  return confined
}

// Scopes a global selector to the importer's root. html, body, :root and a bare & mean the root itself.
// Parts that would reach the root's siblings are dropped, so a theme cannot style the page around the importer.
const scopeSelectorParts = (scope: string, selector: string) =>
  splitSelectorList(selector)
    .filter((part) => !reachesSiblings(part))
    // At the top level, and directly inside an at-rule there, & stands for no parent
    .map((part) => part.replace(new RegExp(`^&${ws}*`), ""))
    .flatMap((part) => {
      if (part === "" || part === "html" || part === "body" || part === ":root") return [scope]
      if (part === "*") return [scope, `${scope} *`]
      return [`${scope} ${part}`]
    })

// Chakra's condition keys for breakpoints: md, mdOnly, mdDown and ranges such as smToLg. They become media queries.
const isBreakpointCondition = (key: string, breakpoints: string[]) => {
  const capitalize = (name: string) => name.charAt(0).toUpperCase() + name.slice(1)
  return breakpoints.some(
    (name) =>
      key === name ||
      key === `${name}Only` ||
      key === `${name}Down` ||
      breakpoints.some((max) => key === `${name}To${capitalize(max)}`),
  )
}

// Chakra leaves & empty inside a top-level condition such as md or _dark, so a selector there is a top-level selector
// under the condition: md: { ".rdg": … } styles every .rdg while md matches. Scoped, & is the importer's root, so
// such selectors are scoped as top-level ones are: html, body and :root become the root and the rest elements within
// it. Nested breakpoints, at-rules, conditions that are at-rules (such as _motionReduce) and root conditions leave &
// as it is, so their contents are scoped alike. Other
// conditions such as _hover attach to their parent and are kept as written, as are style properties with conditional
// values. As in Chakra, a property name holding anything but conditions is a selector: p: { fontStyle } styles p.
// Keys with & are selectors on the root, and what they hold is nested under them as written.
type StyleKeys = {
  // Breakpoints and other conditions that Chakra turns into an at-rule, such as _motionReduce or _print
  isAtRule: (key: string) => boolean
  isCondition: (key: string) => boolean
  isProperty: (key: string) => boolean
}
const scopeConditionBlock = (styles: StyleObject, keys: StyleKeys): StyleObject => {
  const block: StyleObject = {}
  for (const [key, value] of Object.entries(styles)) {
    if (!isStyleObject(value)) addRule(block, key, value)
    else if (groupingAtRule.test(key) || keys.isAtRule(key) || key in rootConditions)
      addRule(block, key, scopeConditionBlock(value, keys))
    else if (keys.isCondition(key)) addRule(block, key, value)
    else if (keys.isProperty(key) && Object.keys(value).every(keys.isCondition)) addRule(block, key, value)
    else if (key.startsWith("@")) addRule(block, key, value)
    else {
      const parts = scopeSelectorParts("&", key)
      const innerParts = parts.filter((part) => part !== "&")
      if (parts.includes("&")) Object.entries(value).forEach(([property, style]) => addRule(block, property, style))
      if (innerParts.length > 0) addRule(block, innerParts.join(", "), value)
    }
  }
  return block
}

const scopeGlobalCss = (globalCss: StyleObject | undefined, scope: string, keys: StyleKeys): StyleObject => {
  const scoped: StyleObject = {}
  for (const [selector, styles] of Object.entries(globalCss ?? {})) {
    if (!isStyleObject(styles)) addRule(scoped, selector, styles)
    else if (groupingAtRule.test(selector)) addRule(scoped, selector, scopeGlobalCss(styles, scope, keys))
    // At the top level, & in a condition such as md or _dark stands for no parent; scoped, it is the importer's root
    else if (selector in rootConditions || keys.isAtRule(selector))
      addRule(scoped, scope, confineToRoot({ [selector]: scopeConditionBlock(styles, keys) }))
    else if (selector.startsWith("@")) addRule(scoped, selector, styles)
    else {
      const parts = scopeSelectorParts(scope, selector)
      // Nested selectors under the root itself must not reach its siblings either; those under elements within it
      // can. Selectors such as html and body both become the root, so addRule merges their declarations.
      const innerParts = parts.filter((part) => part !== scope)
      if (parts.includes(scope)) addRule(scoped, scope, confineToRoot(styles))
      if (innerParts.length > 0) addRule(scoped, innerParts.join(", "), styles)
    }
  }
  return scoped
}

// Chakra's default config, without its global styles: createRsiSystem scopes those to the importer's root
const { globalCss: chakraGlobalCss = {}, ...chakraBaseConfig } = defaultConfig

// Chakra UI 2's palette, so the importer keeps the colors it had before the move to Chakra UI 3
const chakra2Palettes = {
  gray: ["#F7FAFC", "#EDF2F7", "#E2E8F0", "#CBD5E0", "#A0AEC0", "#718096", "#4A5568", "#2D3748", "#1A202C", "#171923"],
  red: ["#FFF5F5", "#FED7D7", "#FEB2B2", "#FC8181", "#F56565", "#E53E3E", "#C53030", "#9B2C2C", "#822727", "#63171B"],
  orange: [
    "#FFFAF0",
    "#FEEBC8",
    "#FBD38D",
    "#F6AD55",
    "#ED8936",
    "#DD6B20",
    "#C05621",
    "#9C4221",
    "#7B341E",
    "#652B19",
  ],
  yellow: [
    "#FFFFF0",
    "#FEFCBF",
    "#FAF089",
    "#F6E05E",
    "#ECC94B",
    "#D69E2E",
    "#B7791F",
    "#975A16",
    "#744210",
    "#5F370E",
  ],
  green: ["#F0FFF4", "#C6F6D5", "#9AE6B4", "#68D391", "#48BB78", "#38A169", "#2F855A", "#276749", "#22543D", "#1C4532"],
  blue: ["#EBF8FF", "#BEE3F8", "#90CDF4", "#63B3ED", "#4299E1", "#3182CE", "#2B6CB0", "#2C5282", "#2A4365", "#1A365D"],
  rsi: ["#E6E6FF", "#C4C6FF", "#A2A5FC", "#8888FC", "#7069FA", "#5D55FA", "#4D3DF7", "#3525E6", "#1D0EBE", "#0C008C"],
}
const shades = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]
const paletteTokens = Object.fromEntries(
  Object.entries(chakra2Palettes).map(([name, values]) => [
    name,
    Object.fromEntries(values.map((value, index) => [shades[index], { value }])),
  ]),
)

// Chakra UI 3 uses the 600 shade for solid fills; Chakra UI 2 used 500
const solidPalette = (name: string) => ({
  solid: { value: `{colors.${name}.500}` },
  contrast: { value: "white" },
  fg: { value: `{colors.${name}.600}` },
  subtle: { value: `{colors.${name}.50}` },
  muted: { value: `{colors.${name}.100}` },
  emphasized: { value: `{colors.${name}.200}` },
  focusRing: { value: `{colors.${name}.500}` },
  border: { value: `{colors.${name}.500}` },
})

const fontStack = `-apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol"`

// Partial override of one of Chakra's slot recipes. It must not list slots: arrays merge by index, so a shorter
// slots array would overwrite the recipe's own slot names.
const overrideSlotRecipe = (recipe: Omit<SlotRecipeConfig, "slots">) => recipe as SlotRecipeConfig

// react-data-grid styles. Like all global styles, createRsiSystem scopes them to the importer's root.
const dataGridCss = {
  ".rdg": {
    contain: "size layout style paint",
    borderRadius: "lg",
    border: "none",
    borderTop: "1px solid var(--rdg-border-color)",
    blockSize: "100%",
    flex: "1",
    fontVariantNumeric: "normal",
    "--rdg-row-height": "35px",
    "--rdg-color": "colors.textColor",
    "--rdg-background-color": "colors.background",
    "--rdg-header-background-color": "colors.background",
    "--rdg-row-hover-background-color": "colors.background",
    "--rdg-selection-color": "colors.blue.400",
    "--rdg-row-selected-background-color": "colors.rsi.50",
    "--rdg-row-selected-hover-background-color": "colors.rsi.100",
    "--rdg-error-cell-background-color": "colors.red.50",
    "--rdg-warning-cell-background-color": "colors.orange.50",
    "--rdg-info-cell-background-color": "colors.blue.50",
    "--rdg-border-color": "colors.border",
    "--rdg-frozen-cell-box-shadow": "none",
    "--rdg-font-size": "fontSizes.sm",
  },
  ".rdg-header-row .rdg-cell": {
    color: "textColor",
    fontSize: "xs",
    lineHeight: "2.5rem",
    fontWeight: "bold",
    letterSpacing: "wider",
    textTransform: "uppercase",
    "&:first-of-type": { borderTopLeftRadius: "lg" },
    "&:last-child": { borderTopRightRadius: "lg" },
  },
  // the grid renders helper elements after its rows, so match the row that no other row follows
  ".rdg-row:not(:has(~ .rdg-row)) .rdg-cell:first-of-type": { borderBottomLeftRadius: "lg" },
  ".rdg-row:not(:has(~ .rdg-row)) .rdg-cell:last-child": { borderBottomRightRadius: "lg" },
  ".rdg[dir='rtl'] .rdg-row:not(:has(~ .rdg-row)) .rdg-cell:first-of-type": {
    borderBottomRightRadius: "lg",
    borderBottomLeftRadius: "none",
  },
  ".rdg[dir='rtl'] .rdg-row:not(:has(~ .rdg-row)) .rdg-cell:last-child": {
    borderBottomLeftRadius: "lg",
    borderBottomRightRadius: "none",
  },
  ".rdg-cell": {
    contain: "size layout style paint",
    lineHeight: "var(--rdg-row-height)",
    borderRight: "none",
    borderInlineEnd: "none",
    borderBottom: "1px solid var(--rdg-border-color)",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    "&[aria-selected='true']": { boxShadow: "inset 0 0 0 1px var(--rdg-selection-color)" },
    "&:first-of-type": { boxShadow: "none", borderInlineStart: "1px solid var(--rdg-border-color)" },
    "&:last-child": { borderInlineEnd: "1px solid var(--rdg-border-color)" },
  },
  ".rdg-cell-error": { backgroundColor: "var(--rdg-error-cell-background-color)" },
  ".rdg-cell-warning": { backgroundColor: "var(--rdg-warning-cell-background-color)" },
  ".rdg-cell-info": { backgroundColor: "var(--rdg-info-cell-background-color)" },
  ".rdg-static": { cursor: "pointer" },
  ".rdg-static .rdg-header-row": { display: "none" },
  ".rdg-static .rdg-cell": { "--rdg-selection-color": "none" },
  ".rdg-example .rdg-cell": { "--rdg-selection-color": "none", borderBottom: "none" },
  ".rdg-radio": { display: "flex", alignItems: "center" },
  ".rdg-checkbox": { "--rdg-selection-color": "none", display: "flex", alignItems: "center" },
}

const heading = { color: "textColor", fontSize: "3xl", lineHeight: "1.2" }

// The importer's theme. Its global styles are written unscoped, with html standing for the importer's root.
export const defaultTheme = defineConfig({
  globalCss: {
    html: { color: "fg", lineHeight: "1.5", colorPalette: "gray" },
    ...dataGridCss,
  },
  theme: {
    tokens: {
      colors: {
        ...paletteTokens,
        textColor: { value: "#2D3748" },
        subtitleColor: { value: "#718096" },
        inactiveColor: { value: "#A0AEC0" },
        background: { value: "white" },
        backgroundAlpha: { value: "rgba(255,255,255,0)" },
        secondaryBackground: { value: "#EDF2F7" },
        highlight: { value: "#E2E8F0" },
      },
      fonts: {
        heading: { value: fontStack },
        body: { value: fontStack },
      },
    },
    semanticTokens: {
      colors: {
        fg: { DEFAULT: { value: "{colors.gray.800}" } },
        border: { DEFAULT: { value: "#E2E8F0" } },
        rsi: solidPalette("rsi"),
        blue: solidPalette("blue"),
        red: solidPalette("red"),
        orange: solidPalette("orange"),
        green: solidPalette("green"),
      },
    },
    keyframes: {
      "rsi-match-in": {
        from: { opacity: 0, scale: "0.5" },
        to: { opacity: 1, scale: "1" },
      },
    },
    recipes: {
      button: defineRecipe({
        base: {
          colorPalette: "rsi",
          fontWeight: "semibold",
          borderRadius: "md",
          borderWidth: "0",
          _icon: { width: "1em", height: "1em" },
        },
        variants: {
          size: {
            xs: {
              h: "6",
              minW: "6",
              px: "2",
              fontSize: "xs",
              lineHeight: "1.2",
              _icon: { width: "1em", height: "1em" },
            },
            sm: {
              h: "8",
              minW: "8",
              px: "3",
              fontSize: "sm",
              lineHeight: "1.2",
              _icon: { width: "1em", height: "1em" },
            },
            md: {
              h: "10",
              minW: "10",
              px: "4",
              fontSize: "md",
              lineHeight: "1.2",
              _icon: { width: "1em", height: "1em" },
            },
            lg: {
              h: "12",
              minW: "12",
              px: "6",
              fontSize: "lg",
              lineHeight: "1.2",
              _icon: { width: "1em", height: "1em" },
            },
          },
          variant: {
            solid: {
              bg: "colorPalette.500",
              color: "white",
              _hover: { bg: "colorPalette.600" },
              _active: { bg: "colorPalette.700" },
            },
            outline: {
              borderWidth: "1px",
              borderColor: "currentColor",
              color: "colorPalette.600",
              _hover: { bg: "colorPalette.50" },
              _active: { bg: "colorPalette.100" },
            },
            subtle: {
              bg: "colorPalette.100",
              _hover: { bg: "colorPalette.200" },
              _active: { bg: "colorPalette.300" },
            },
          },
        },
      }),
      heading: defineRecipe({
        base: { fontWeight: "bold" },
      }),
      // The select controls use the input recipe
      input: defineRecipe({
        variants: {
          size: {
            sm: { px: "3", "--input-height": "sizes.8" },
            md: { textStyle: "md", px: "4" },
          },
        },
      }),
      rsiMatchIcon: defineRecipe({
        className: "rsi-match-icon",
        base: {
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "50%",
          borderWidth: "2px",
          bg: "background",
          borderColor: "yellow.500",
          color: "background",
          transitionDuration: "fastest",
          "&[data-highlighted]": {
            bg: "green.500",
            borderColor: "green.500",
          },
          "& > *": {
            animation: "rsi-match-in 0.1s",
          },
        },
      }),
    },
    slotRecipes: {
      dialog: overrideSlotRecipe({
        base: {
          backdrop: { bg: "blackAlpha.600" },
          content: {
            borderRadius: "lg",
            bg: "background",
            color: "textColor",
            fontSize: "lg",
            lineHeight: "1.5",
          },
          header: { display: "block", px: "6", pt: "4", pb: "4", fontSize: "xl", fontWeight: "semibold" },
          title: { fontSize: "inherit", fontWeight: "inherit", lineHeight: "inherit" },
          body: { px: "6", pt: "2", pb: "2" },
          footer: { px: "6", pt: "4", pb: "4", gap: "0" },
        },
        variants: {
          size: {
            md: { content: { maxW: "md" } },
          },
          placement: {
            top: { content: { "--dialog-base-margin": "spacing.16" } },
          },
        },
      }),
      steps: overrideSlotRecipe({
        base: {
          root: { pb: "4", colorPalette: "blue" },
          item: { flex: "1 1 auto", gap: "3" },
          trigger: { cursor: "pointer" },
          title: { color: "textColor", fontWeight: "medium", fontSize: "md", lineHeight: "1.5rem" },
          indicator: { borderWidth: "2px", fontWeight: "semibold", fontSize: "md" },
        },
        variants: {
          variant: {
            solid: {
              indicator: {
                _incomplete: { bg: "background", borderColor: "background", color: "textColor" },
                _current: { bg: "background", borderColor: "colorPalette.500", color: "textColor" },
                _complete: { bg: "colorPalette.500", borderColor: "colorPalette.500", color: "white" },
              },
            },
          },
          size: {
            md: { list: { "--steps-size": "sizes.10", "--steps-icon-size": "18px" }, title: { textStyle: "md" } },
          },
        },
      }),
      checkbox: overrideSlotRecipe({
        base: {
          root: { colorPalette: "blue" },
        },
        variants: {
          size: {
            md: { control: { boxSize: "4", p: "1px", borderRadius: "0.125rem", borderWidth: "2px" } },
          },
          variant: {
            solid: { control: { borderColor: "border" } },
          },
        },
      }),
      radioGroup: overrideSlotRecipe({
        base: {
          root: { colorPalette: "blue" },
          itemText: { fontSize: "md" },
        },
        variants: {
          size: {
            md: { itemControl: { boxSize: "4", borderWidth: "2px", "& .dot": { scale: "0.5" } } },
          },
          variant: {
            solid: { itemControl: { borderWidth: "2px", borderColor: "border" } },
          },
        },
      }),
      switch: overrideSlotRecipe({
        base: {
          root: { colorPalette: "blue" },
          label: { fontSize: "lg", fontWeight: "normal", lineHeight: "1.5" },
        },
        variants: {
          size: {
            md: { root: { "--switch-width": "2.125rem", "--switch-height": "1.25rem" } },
          },
          variant: {
            solid: {
              control: { bg: "gray.300" },
              thumb: { boxShadow: "none" },
            },
          },
        },
      }),
      tooltip: overrideSlotRecipe({
        base: {
          content: {
            "--tooltip-bg": "colors.gray.700",
            color: "whiteAlpha.900",
            px: "2",
            py: "0.5",
            borderRadius: "sm",
            fontWeight: "medium",
            fontSize: "sm",
            lineHeight: "1.5",
          },
        },
      }),
      toast: overrideSlotRecipe({
        base: {
          root: {
            // The toast group has no width, so size the toast by its content
            width: "max-content",
            minW: "300px",
            maxW: "560px",
            gap: "3",
            ps: "3",
            pe: "8",
            py: "3",
            borderRadius: "md",
            boxShadow: "lg",
            color: "fg",
            borderInlineStartWidth: "4px",
            borderInlineStartColor: "blue.500",
            bg: "blue.100",
            "&[data-type=warning]": { bg: "orange.100", color: "fg", borderInlineStartColor: "orange.500" },
            "&[data-type=success]": { bg: "green.100", color: "fg", borderInlineStartColor: "green.500" },
            "&[data-type=error]": { bg: "red.100", color: "fg", borderInlineStartColor: "red.500" },
          },
          title: { fontWeight: "bold", fontSize: "md", lineHeight: "1.5rem", marginEnd: "0" },
          description: { fontSize: "md", lineHeight: "1.5rem", opacity: "1", display: "block" },
          indicator: {
            boxSize: "5",
            mt: "0.5",
            color: "blue.500",
            "[data-type=warning] &": { color: "orange.500" },
            "[data-type=success] &": { color: "green.500" },
            "[data-type=error] &": { color: "red.500" },
          },
          closeTrigger: { top: "2", insetEnd: "2", color: "inherit", _icon: { boxSize: "2.5" } },
        },
      }),
      accordion: overrideSlotRecipe({
        base: {
          itemIndicator: { color: "inherit" },
        },
      }),
      select: overrideSlotRecipe({
        base: {
          content: { borderWidth: "1px", borderColor: "border", borderRadius: "md" },
          item: { borderRadius: "0", _highlighted: { bg: "highlight" } },
        },
        variants: {
          size: {
            sm: {
              root: { "--select-trigger-height": "sizes.8" },
              content: { px: "0", py: "2", textStyle: "sm" },
              item: { py: "0.375rem", px: "0.75rem" },
            },
            md: {
              content: { px: "0", py: "2", textStyle: "md" },
              item: { py: "0.375rem", px: "0.75rem" },
            },
          },
        },
      }),
      rsiModal: defineSlotRecipe({
        className: "rsi-modal",
        slots: ["content", "header", "body", "footer", "closeButton", "backButton", "continueButton"],
        base: {
          content: {
            outline: "unset",
            minH: "calc(100dvh - 4rem)",
            maxW: "calc(100dvw - 4rem)",
            my: "2rem",
            borderRadius: "3xl",
            overflow: "hidden",
          },
          header: { bg: "secondaryBackground", px: "2rem", pt: "1.5rem", pb: "1.5rem" },
          body: {
            bg: "background",
            display: "flex",
            px: "2rem",
            pt: "2rem",
            pb: "2rem",
            flexDirection: "column",
            flex: 1,
            overflow: "auto",
            height: "100%",
          },
          footer: {
            bg: "secondaryBackground",
            pt: "1.5rem",
            pb: "1.5rem",
            px: "2rem",
            justifyContent: "center",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gridTemplateRows: "1fr",
            gap: "1rem",
          },
          closeButton: {
            position: "fixed",
            insetInlineEnd: "14px",
            top: "20px",
            translate: "50% -50%",
            color: "white",
            zIndex: "toast",
            fontSize: "md",
          },
          backButton: {
            gridColumn: "1",
            gridRow: "1",
            justifySelf: "start",
            h: "auto",
            px: "0",
            lineHeight: "normal",
            color: "colorPalette.500",
            _hover: { textDecoration: "underline" },
            _active: { color: "colorPalette.700" },
          },
          continueButton: {
            gridColumn: "1 / 3",
            gridRow: "1",
            justifySelf: "center",
          },
        },
      }),
      rsiUploadStep: defineSlotRecipe({
        className: "rsi-upload-step",
        slots: ["heading", "title", "subtitle", "tableWrapper", "dropzone", "dropzoneText", "dropzoneButton"],
        base: {
          heading: { ...heading, mb: "2rem" },
          title: { fontSize: "2xl", lineHeight: "2rem", fontWeight: "semibold", color: "textColor" },
          subtitle: { fontSize: "md", lineHeight: "1.5rem", color: "subtitleColor", mb: "1rem" },
          tableWrapper: { mb: "0.5rem", position: "relative", h: "72px" },
          dropzone: {
            "--dropzone-border-color": "colors.rsi.500",
            ...getDropZoneBorder("var(--dropzone-border-color)"),
          },
          dropzoneText: { lineHeight: "1.75rem", fontWeight: "semibold", color: "textColor" },
          dropzoneButton: { mt: "1rem" },
        },
      }),
      rsiSelectSheetStep: defineSlotRecipe({
        className: "rsi-select-sheet-step",
        slots: ["heading", "radio", "radioLabel"],
        base: {
          heading: { ...heading, mb: "8" },
          radio: {},
          radioLabel: { color: "textColor" },
        },
      }),
      rsiSelectHeaderStep: defineSlotRecipe({
        className: "rsi-select-header-step",
        slots: ["heading"],
        base: {
          heading: { ...heading, mb: "8" },
        },
      }),
      rsiMatchColumnsStep: defineSlotRecipe({
        className: "rsi-match-columns-step",
        slots: [
          "heading",
          "title",
          "userTableHeader",
          "userTableCell",
          "ignoreButton",
          "selectColumnText",
          "accordionLabel",
          "selectLabel",
        ],
        base: {
          heading: { ...heading, mb: "8" },
          title: { color: "textColor", fontSize: "2xl", lineHeight: "2rem", fontWeight: "semibold", mb: "4" },
          userTableHeader: {
            fontSize: "xs",
            lineHeight: "1rem",
            fontWeight: "bold",
            letterSpacing: "wider",
            color: "textColor",
            overflow: "hidden",
            whiteSpace: "nowrap",
            textOverflow: "ellipsis",
            "&[data-ignored]": { color: "inactiveColor" },
          },
          userTableCell: {
            fontSize: "sm",
            lineHeight: "1.25rem",
            fontWeight: "medium",
            color: "textColor",
            px: "6",
            py: "4",
            overflow: "hidden",
            whiteSpace: "nowrap",
            textOverflow: "ellipsis",
            "&[data-ignored]": { color: "inactiveColor" },
          },
          ignoreButton: { color: "textColor" },
          selectColumnText: {
            fontSize: "sm",
            lineHeight: "1.25rem",
            fontWeight: "normal",
            color: "inactiveColor",
            px: "4",
          },
          accordionLabel: { color: "blue.600", fontSize: "sm", lineHeight: "1.25rem", pl: "1" },
          selectLabel: {
            pt: "0.375rem",
            pb: "2",
            fontSize: "md",
            lineHeight: "1.5rem",
            fontWeight: "medium",
            color: "textColor",
          },
        },
      }),
      rsiValidationStep: defineSlotRecipe({
        className: "rsi-validation-step",
        slots: ["heading"],
        base: {
          heading,
        },
      }),
    },
  },
})

type ThemeConfig = NonNullable<SystemConfig["theme"]>

// Theme overrides merged into defaultTheme. Global selectors are scoped to the importer's root. Slot recipes may
// leave out slots, as the recipes they override define them.
export type CustomTheme = {
  theme?: Omit<ThemeConfig, "slotRecipes"> & {
    slotRecipes?: Record<string, Omit<SlotRecipeConfig, "slots"> & { slots?: readonly string[] }>
  }
  globalCss?: SystemConfig["globalCss"]
}

const existingSlotRecipes = new Set([
  ...Object.keys(chakraBaseConfig.theme?.slotRecipes ?? {}),
  ...Object.keys(defaultTheme.theme?.slotRecipes ?? {}),
])

// Chakra merges slots arrays by index, so an override's slots could rename the slots of the recipe it overrides
const withoutSlotOverrides = (theme: CustomTheme["theme"]): ThemeConfig | undefined => {
  if (!theme?.slotRecipes) return theme as ThemeConfig | undefined
  const slotRecipes = Object.fromEntries(
    Object.entries(theme.slotRecipes).map(([key, { slots, ...recipe }]) => [
      key,
      existingSlotRecipes.has(key) ? recipe : { ...recipe, slots },
    ]),
  )
  return { ...theme, slotRecipes } as ThemeConfig
}

// Chakra's own system, built once and only when needed, to tell style properties apart from selectors
let baseSystem: ReturnType<typeof createSystem> | undefined
const getBaseSystem = () => (baseSystem ??= createSystem(chakraBaseConfig))

// Builds the Chakra system for one importer instance. Only the theme and global styles of customTheme are used: the
// scoping settings below always win, so the importer's variables, reset and styles stay inside the element with
// rootClassName and don't leak into the host app or into other importers.
export const createRsiSystem = (rootClassName: string, customTheme?: CustomTheme) => {
  const root = `.${rootClassName}`
  const scope = `:where(${root})`
  const merged = mergeConfigs({ globalCss: chakraGlobalCss }, defaultTheme, {
    theme: withoutSlotOverrides(customTheme?.theme),
    globalCss: customTheme?.globalCss,
  })
  const breakpoints = Object.keys({ ...chakraBaseConfig.theme?.breakpoints, ...merged.theme?.breakpoints })
  // Conditions and style properties as Chakra knows them; customTheme adds breakpoints but no other conditions
  const keys: StyleKeys = {
    isAtRule: (key) => {
      if (isBreakpointCondition(key, breakpoints)) return true
      // Only named conditions start with _, so other keys never need Chakra's system
      if (!key.startsWith("_")) return false
      const resolved: unknown = getBaseSystem().conditions.resolve(key)
      return typeof resolved === "string" && resolved.startsWith("@")
    },
    // Chakra also counts any key with & as a condition; here those are selectors
    isCondition: (key) =>
      key === "base" ||
      isBreakpointCondition(key, breakpoints) ||
      (!key.includes("&") && getBaseSystem().conditions.has(key)),
    isProperty: (key) => getBaseSystem().isValidProperty(key),
  }
  return createSystem(chakraBaseConfig, {
    theme: merged.theme,
    globalCss: scopeGlobalCss(merged.globalCss, scope, keys) as SystemConfig["globalCss"],
    cssVarsRoot: root,
    preflight: { scope, level: "parent" },
    // Cascade layers would put these styles below react-data-grid's unlayered styles and any unlayered host styles
    disableLayers: true,
    // Chakra emits conditional token values at these selectors with & left empty, by default :root, .dark and
    // [dir=rtl], which match the host page. Anchor them to the root; every root element carries the importer's dir.
    conditions: {
      light: `${root} &`,
      dark: `.dark ${root} &`,
      rtl: `${root}[dir=rtl] &`,
      ltr: `${root}[dir=ltr] &`,
    },
  })
}
