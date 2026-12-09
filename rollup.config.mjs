import { readFileSync } from "node:fs"
import { createRequire } from "node:module"

const INLINE_CSS_PREFIX = "\0inline-css:"

// Turns stylesheet imports (such as react-data-grid's styles) into modules that inject a <style> tag,
// so consumers get the styles without importing CSS or configuring a CSS loader.
const inlineCss = () => ({
  name: "inline-css",
  resolveId(source, importer) {
    if (!source.endsWith(".css")) return null
    const path = createRequire(importer ?? import.meta.url).resolve(source)
    return `${INLINE_CSS_PREFIX}${source.replace(/[^\w.-]+/g, "-")}:${path}`
  },
  load(id) {
    if (!id.startsWith(INLINE_CSS_PREFIX)) return null
    const [name, path] = id.slice(INLINE_CSS_PREFIX.length).split(/:(.*)/s)
    const css = readFileSync(path, "utf8")
    return `const css = ${JSON.stringify(css)}
if (typeof document !== "undefined" && !document.querySelector('style[data-rsi-css="${name}"]')) {
  const style = document.createElement("style")
  style.setAttribute("data-rsi-css", "${name}")
  style.textContent = css
  document.head.prepend(style)
}
`
  },
})

export default {
  input: ".build/index.js",
  external: (id) => !id.startsWith(".") && !id.startsWith("/") && !id.endsWith(".css"),
  plugins: [inlineCss()],
  output: [
    // "compat" keeps Rollup 2's interop: default imports of transpiled CommonJS (e.g. react-data-grid) resolve to `.default`
    { dir: "dist-commonjs", format: "cjs", preserveModules: true, interop: "compat" },
    { dir: "dist", format: "es", preserveModules: true },
  ],
}
