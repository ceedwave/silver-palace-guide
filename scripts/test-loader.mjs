// node:test용 모듈 훅: `@/` 별칭과 확장자 없는 상대 import를 .ts로 해석
import { existsSync } from "node:fs"
import { fileURLToPath, pathToFileURL } from "node:url"
import path from "node:path"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

export async function resolve(specifier, context, next) {
  let target = null
  if (specifier.startsWith("@/")) target = path.join(root, "src", specifier.slice(2))
  else if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL) {
    target = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier)
  }
  if (target && !path.extname(target)) {
    for (const c of [`${target}.ts`, path.join(target, "index.ts")]) {
      if (existsSync(c)) return next(pathToFileURL(c).href, context)
    }
  }
  return next(specifier, context)
}
