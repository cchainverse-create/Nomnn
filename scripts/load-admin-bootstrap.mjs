import ts from 'typescript'
import { readFile } from 'node:fs/promises'

const source = await readFile(new URL('../lib/admin-bootstrap.ts', import.meta.url), 'utf8')
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText
const moduleUrl = `data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`
export default await import(moduleUrl)
