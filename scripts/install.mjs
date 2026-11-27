import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises"
import { homedir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const target = join(homedir(), ".local/share/opencode/custom-plugins/better-reasoning-slider")
const source = JSON.parse(await readFile(join(root, "package.json"), "utf8"))
await mkdir(join(target, "dist"), { recursive: true })
await copyFile(join(root, "dist/gui-experimental.cjs"), join(target, "dist/gui-experimental.cjs"))
for (const file of ["README.md", "LICENSE"]) await copyFile(join(root, file), join(target, file))
await writeFile(join(target, "package.json"), JSON.stringify({
  name: source.name, version: source.version, type: "module", license: source.license,
  exports: { "./gui-experimental": "./dist/gui-experimental.cjs" },
}, null, 2) + "\n")
console.log(`Desktop plugin installed: ${target}`)
console.log("Add this path to global opencode.json plugins. No cli.json changes are needed.")
