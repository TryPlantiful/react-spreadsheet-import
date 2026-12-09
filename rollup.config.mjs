export default {
  input: ".build/index.js",
  external: (id) => !id.startsWith(".") && !id.startsWith("/"),
  output: [
    // "compat" keeps Rollup 2's interop: default imports of transpiled CommonJS (e.g. react-data-grid) resolve to `.default`
    { dir: "dist-commonjs", format: "cjs", preserveModules: true, interop: "compat" },
    { dir: "dist", format: "es", preserveModules: true },
  ],
}
