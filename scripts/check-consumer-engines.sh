#!/usr/bin/env bash
set -euo pipefail

# Installs the packed package into a fresh consumer with strict engine checks, as admin does (engineStrict: true).
# Run it on the oldest Node version consumers use: engines.node must not lock them out.

package_path="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
package_manager="$(node -p 'require("./package.json").packageManager')"
consumer="$(mktemp -d)"
trap 'rm -rf "$consumer"' EXIT
cd "$consumer"

node --input-type=module - "$package_path" "$package_manager" <<'JS'
import { writeFileSync } from "node:fs"

const [packagePath, packageManager] = process.argv.slice(2)
writeFileSync("package.json", JSON.stringify({
  private: true,
  packageManager,
  dependencies: {
    react: "19.3.1",
    "react-dom": "19.3.1",
    "react-spreadsheet-import": `file:${packagePath}`,
  },
}))
JS

echo "Installing on Node $(node --version) with strict engine checks"
pnpm install --ignore-scripts --config.engine-strict=true
