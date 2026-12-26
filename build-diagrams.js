import { build } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'

// The diagram renderer is large. It is its own same-origin file, requested by the architecture page only.
export async function buildDiagrams(output) {
  await build({
    configFile: false,
    logLevel: 'warn',
    define: { 'process.env.NODE_ENV': '"production"' },
    build: {
      outDir: output, emptyOutDir: false, copyPublicDir: false, chunkSizeWarningLimit: 5000,
      lib: { entry: 'diagrams-entry.js', formats: ['iife'], name: 'hpDiagramsBundle', fileName: () => 'diagrams.js' },
      rolldownOptions: { output: { codeSplitting: false } },
    },
  })
  const path = `${output}/diagrams.js`
  const notice = readFileSync('node_modules/mermaid/LICENSE', 'utf8').replaceAll('*/', '* /')
  writeFileSync(path, `/*! mermaid\n${notice}*/\n` + readFileSync(path, 'utf8'))
}
