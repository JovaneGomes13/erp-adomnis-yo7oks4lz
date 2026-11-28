/* Runner do self-test da série diária de saldos (daily-balances.selftest.ts).
 *
 * Usa a API de build do Vite (não o vite.config.ts protegido: configFile false)
 * para empacotar o self-test em modo SSR e executá-lo no Node. O módulo
 * daily-balances.ts não tem imports de runtime (só `import type`), então o
 * bundle SSR é puro — roda no Node sem DOM.
 *
 * A saída dos checks ("ok -" / "FALHOU -") é impressa como está; o runner
 * conta os "FALHOU" e encerra com código 1 se houver falha, para o pipeline
 * de QA reprovar o commit quando a suíte quebra.
 *
 * Uso: node scripts/selftest-daily-balances.mjs
 */
import { build } from 'vite'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = path.join(root, 'node_modules', '.selftest')
const outFile = 'daily-balances.selftest.mjs'

const origLog = console.log.bind(console)
const origError = console.error.bind(console)
let failures = 0
console.log = (...args) => {
  const line = args.join(' ')
  if (line.startsWith('FALHOU')) failures++
  origLog(line)
}
console.error = (...args) => {
  const line = args.join(' ')
  if (line.startsWith('FALHOU')) failures++
  origError(line)
}

try {
  await build({
    configFile: false,
    root,
    logLevel: 'error',
    build: {
      ssr: path.join(root, 'src/services/daily-balances.selftest.ts'),
      outDir,
      emptyOutDir: true,
      write: true,
      rollupOptions: {
        output: { format: 'es', entryFileNames: outFile },
      },
    },
  })

  await import(pathToFileURL(path.join(outDir, outFile)).href)
} catch (err) {
  failures++
  origError('FALHOU - runner: erro empacotando/executando o self-test:', err?.message ?? err)
} finally {
  console.log = origLog
  console.error = origError
}

if (failures > 0) {
  origError(`\nSELFTEST: ${failures} falha(s) — pipeline deve reprovar`)
  process.exit(1)
}
origLog('\nSELFTEST: todos os checks passaram')
